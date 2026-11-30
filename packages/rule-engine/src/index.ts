import {
  AlertSeverity,
  RuleDefinition,
  RuleEvaluationResult,
  SignalFeatures,
  TriggeredRuleDetail,
  VitalSignsPayload,
} from '@cardio-ews/shared-types';

export interface RuleEngineConfig {
  cooldownSeconds?: number;
  hysteresisPercent?: number; // e.g. 3% buffer around threshold to reset
  maxHistoryLength?: number;
}

interface SubjectState {
  history: Array<{ reading: VitalSignsPayload; signalFeatures?: SignalFeatures; timestamp: number }>;
  activeRuleIds: Set<string>;
  lastAlertSeverity: AlertSeverity;
  lastAlertTimestamp: number;
}

const SIGNAL_FEATURE_PARAMETERS = new Set(['rmssdMs', 'rrStdMs', 'rrMeanMs', 'heartRateBpm']);

export class CardioRuleEngine {
  private rules: RuleDefinition[] = [];
  private subjectStates: Map<string, SubjectState> = new Map();
  private cooldownMs: number;
  private hysteresisRatio: number;
  private maxHistoryLength: number;

  constructor(rules: RuleDefinition[], config?: RuleEngineConfig) {
    this.rules = rules.filter((r) => r.enabled);
    this.cooldownMs = (config?.cooldownSeconds ?? 15) * 1000;
    this.hysteresisRatio = (config?.hysteresisPercent ?? 3) / 100;
    this.maxHistoryLength = config?.maxHistoryLength ?? 30;
  }

  public getRules(): RuleDefinition[] {
    return [...this.rules];
  }

  public setRules(rules: RuleDefinition[]): void {
    this.rules = rules.filter((r) => r.enabled);
  }

  public resetSubject(subjectId: string): void {
    this.subjectStates.delete(subjectId);
  }

  public evaluate(
    subjectId: string,
    vitals: VitalSignsPayload,
    signalFeatures?: SignalFeatures,
    timestampMs: number = Date.now()
  ): RuleEvaluationResult {
    let state = this.subjectStates.get(subjectId);
    if (!state) {
      state = {
        history: [],
        activeRuleIds: new Set<string>(),
        lastAlertSeverity: 'NORMAL',
        lastAlertTimestamp: 0,
      };
      this.subjectStates.set(subjectId, state);
    }

    // Append to rolling history
    state.history.push({ reading: vitals, signalFeatures, timestamp: timestampMs });
    if (state.history.length > this.maxHistoryLength) {
      state.history.shift();
    }

    const triggeredRules: TriggeredRuleDetail[] = [];
    const observations: string[] = [];

    // 1. Connection status check (Highest priority hardware state)
    if (vitals.deviceStatus === 'OFFLINE') {
      const disconnectedRule = this.rules.find((r) => r.ruleId === 'RULE_DISCONNECTED');
      const ruleDetail: TriggeredRuleDetail = {
        ruleId: disconnectedRule?.ruleId ?? 'RULE_DISCONNECTED',
        version: disconnectedRule?.version ?? '1.0.0',
        name: disconnectedRule?.name ?? 'Device Disconnected',
        parameter: 'deviceStatus',
        observedValue: vitals.deviceStatus,
        threshold: 'OFFLINE',
        severity: 'DISCONNECTED',
        rationale: 'Koneksi telemetri perangkat terputus dari jaringan.',
      };
      const { shouldEmitAlert, cooldownSuppressed } = this.applyCooldown(
        state,
        'DISCONNECTED',
        timestampMs,
        observations
      );
      return {
        severity: 'DISCONNECTED',
        triggeredRules: [ruleDetail],
        observations: [
          'Perangkat medis virtual dalam status terputus (OFFLINE). Data telemetri tidak aktif.',
          ...observations,
        ],
        vitalsSnapshot: vitals,
        signalFeatures,
        shouldEmitAlert,
        cooldownSuppressed,
        evaluatedAt: new Date(timestampMs).toISOString(),
      };
    }

    // 2. Signal Quality Gating (Suppresses false physiological alarms when ECG quality is poor/lead-off)
    const isLeadOff = signalFeatures?.leadOff ?? false;
    const isQualityUnreliable =
      vitals.signalQuality === 'unreliable' ||
      vitals.signalQuality === 'poor' ||
      signalFeatures?.signalQuality === 'unreliable' ||
      isLeadOff;

    if (isQualityUnreliable) {
      const poorQualityRule = this.rules.find((r) => r.ruleId === 'RULE_DATA_UNRELIABLE');
      const ruleDetail: TriggeredRuleDetail = {
        ruleId: poorQualityRule?.ruleId ?? 'RULE_DATA_UNRELIABLE',
        version: poorQualityRule?.version ?? '1.0.0',
        name: poorQualityRule?.name ?? 'Poor ECG Signal Quality / Lead Off',
        parameter: 'signalQuality',
        observedValue: isLeadOff ? 'LEAD_OFF' : vitals.signalQuality,
        threshold: 'unreliable',
        severity: 'DATA_UNRELIABLE',
        rationale: isLeadOff
          ? 'Elektroda sadapan ECG terlepas (Lead-Off detected).'
          : 'Kualitas sinyal elektrokardiogram tercemar noise/artefak berat (Signal Quality Index rendah).',
      };
      const { shouldEmitAlert, cooldownSuppressed } = this.applyCooldown(
        state,
        'DATA_UNRELIABLE',
        timestampMs,
        observations
      );
      return {
        severity: 'DATA_UNRELIABLE',
        triggeredRules: [ruleDetail],
        observations: [
          'Kualitas sinyal elektrokardiogram tidak layak untuk analisis diagnostik. Alarm denyut jantung disupresi untuk menghindari alarm palsu.',
          ...observations,
        ],
        vitalsSnapshot: vitals,
        signalFeatures,
        shouldEmitAlert,
        cooldownSuppressed,
        evaluatedAt: new Date(timestampMs).toISOString(),
      };
    }

    const nextActiveRuleIds = new Set<string>();

    // 3. Evaluate Compound Rules First
    for (const rule of this.rules) {
      if (rule.operator === 'COMPOUND' && typeof rule.threshold === 'object') {
        const wasActive = state.activeRuleIds.has(rule.ruleId);
        const match = this.evaluateCompound(rule, vitals, wasActive);
        if (match) {
          if (wasActive || this.checkDuration(state.history, rule, timestampMs)) {
            nextActiveRuleIds.add(rule.ruleId);
            triggeredRules.push(match);
            observations.push(match.rationale);
          }
        }
      }
    }

    // 4. Evaluate Individual Vital Signs & ECG Extracted Signal Feature Rules
    for (const rule of this.rules) {
      if (rule.operator === 'COMPOUND') continue;
      if (rule.parameter === 'deviceStatus' || rule.parameter === 'signalQuality') continue;

      let observed: unknown;
      if (SIGNAL_FEATURE_PARAMETERS.has(rule.parameter)) {
        // Only evaluate ECG-derived features when a valid signal extraction is present
        if (!signalFeatures || !signalFeatures.valid) continue;
        observed = (signalFeatures as unknown as Record<string, unknown>)[rule.parameter];
      } else {
        observed = (vitals as unknown as Record<string, unknown>)[rule.parameter];
      }

      if (typeof observed !== 'number' || Number.isNaN(observed)) continue;

      const wasActive = state.activeRuleIds.has(rule.ruleId);
      const isViolated = this.evaluateThreshold(observed, rule.operator, rule.threshold, wasActive);
      if (isViolated) {
        if (wasActive || this.checkDuration(state.history, rule, timestampMs)) {
          nextActiveRuleIds.add(rule.ruleId);
          const rationale = this.generateRationale(rule, observed);
          triggeredRules.push({
            ruleId: rule.ruleId,
            version: rule.version,
            name: rule.name,
            parameter: rule.parameter,
            observedValue: observed,
            threshold: rule.threshold,
            severity: rule.severity,
            rationale,
          });
          observations.push(rationale);
        }
      }
    }

    state.activeRuleIds = nextActiveRuleIds;

    // 5. Determine Overall Severity
    let overallSeverity: AlertSeverity = 'NORMAL';
    if (triggeredRules.some((r) => r.severity === 'CRITICAL')) {
      overallSeverity = 'CRITICAL';
    } else if (triggeredRules.some((r) => r.severity === 'WARNING')) {
      overallSeverity = 'WARNING';
    }

    if (overallSeverity === 'NORMAL') {
      observations.push('Seluruh tanda vital dan parameter elektrokardiogram berada dalam rentang normal simulasi.');
    }

    // 6. Apply Cooldown Suppression & Severity Escalation
    const { shouldEmitAlert, cooldownSuppressed } = this.applyCooldown(
      state,
      overallSeverity,
      timestampMs,
      observations
    );

    return {
      severity: overallSeverity,
      triggeredRules,
      observations,
      vitalsSnapshot: vitals,
      signalFeatures,
      shouldEmitAlert,
      cooldownSuppressed,
      evaluatedAt: new Date(timestampMs).toISOString(),
    };
  }

  private applyCooldown(
    state: SubjectState,
    overallSeverity: AlertSeverity,
    timestampMs: number,
    observations: string[]
  ): { shouldEmitAlert: boolean; cooldownSuppressed: boolean } {
    if (overallSeverity === 'NORMAL') {
      state.lastAlertSeverity = 'NORMAL';
      return { shouldEmitAlert: false, cooldownSuppressed: false };
    }

    const isEscalation = this.isSeverityEscalation(state.lastAlertSeverity, overallSeverity);
    const hasPriorAlert = state.lastAlertTimestamp > 0 && state.lastAlertSeverity !== 'NORMAL';
    const withinCooldown = hasPriorAlert && timestampMs - state.lastAlertTimestamp < this.cooldownMs;

    if (withinCooldown && !isEscalation) {
      observations.push(
        `Peringatan tingkat ${overallSeverity} dalam masa jeda (cooldown ${Math.round(this.cooldownMs / 1000)}s) untuk mencegah flapping alarm.`
      );
      return { shouldEmitAlert: false, cooldownSuppressed: true };
    }

    state.lastAlertSeverity = overallSeverity;
    state.lastAlertTimestamp = timestampMs;
    return { shouldEmitAlert: true, cooldownSuppressed: false };
  }

  private evaluateThreshold(
    val: number,
    operator: string,
    threshold: number | [number, number] | string | Record<string, unknown>,
    wasActive: boolean = false
  ): boolean {
    if (typeof threshold === 'number') {
      // Hysteresis buffer: once a rule is active, require recovery past threshold by hysteresisRatio to clear
      const h = wasActive ? Math.abs(threshold) * this.hysteresisRatio : 0;
      switch (operator) {
        case 'GT':
          return val > threshold - h;
        case 'GTE':
          return val >= threshold - h;
        case 'LT':
          return val < threshold + h;
        case 'LTE':
          return val <= threshold + h;
        case 'EQ':
          return val === threshold;
        default:
          return false;
      }
    } else if (Array.isArray(threshold) && operator === 'BETWEEN') {
      return val >= threshold[0] && val <= threshold[1];
    }
    return false;
  }

  private evaluateCompound(
    rule: RuleDefinition,
    vitals: VitalSignsPayload,
    wasActive: boolean = false
  ): TriggeredRuleDetail | null {
    const h = wasActive ? this.hysteresisRatio : 0;
    if (rule.ruleId === 'RULE_COMPOUND_TACHY_DESAT') {
      const hrThreshold = 100 * (1 - h);
      const spo2Threshold = 92 * (1 + h);
      if (vitals.heartRate > hrThreshold && vitals.spO2 < spo2Threshold) {
        return {
          ruleId: rule.ruleId,
          version: rule.version,
          name: rule.name,
          parameter: rule.parameter,
          observedValue: { heartRate: vitals.heartRate, spO2: vitals.spO2 },
          threshold: rule.threshold,
          severity: rule.severity,
          rationale: `Kombinasi Takikardia (HR ${vitals.heartRate} bpm) dan Desaturasi Oksigen (SpO2 ${vitals.spO2}%) terdeteksi bersamaan.`,
        };
      }
    } else if (rule.ruleId === 'RULE_COMPOUND_HYPOTENSION_TACHYPNEA') {
      const sbpThreshold = 90 * (1 + h);
      const rrThreshold = 24 * (1 - h);
      if (vitals.systolicBp < sbpThreshold && vitals.respiratoryRate > rrThreshold) {
        return {
          ruleId: rule.ruleId,
          version: rule.version,
          name: rule.name,
          parameter: rule.parameter,
          observedValue: { systolicBp: vitals.systolicBp, respiratoryRate: vitals.respiratoryRate },
          threshold: rule.threshold,
          severity: rule.severity,
          rationale: `Kombinasi Hipotensi (SBP ${vitals.systolicBp} mmHg) dan Takipnea (RR ${vitals.respiratoryRate} rpm) terdeteksi bersamaan.`,
        };
      }
    }
    return null;
  }

  private checkDuration(
    history: Array<{ reading: VitalSignsPayload; signalFeatures?: SignalFeatures; timestamp: number }>,
    rule: RuleDefinition,
    currentTimestampMs: number
  ): boolean {
    if (rule.durationSeconds <= 0) return true;
    const requiredWindowMs = rule.durationSeconds * 1000;
    const relevantItems = history.filter((h) => currentTimestampMs - h.timestamp <= requiredWindowMs);

    // If history is too short (e.g. at start), allow firing if we have at least 1 reading violating it
    if (relevantItems.length < 2) return true;

    // Check if majority/all in the window violated the threshold
    let violations = 0;
    for (const item of relevantItems) {
      if (rule.operator === 'COMPOUND') {
        if (this.evaluateCompound(rule, item.reading, false)) violations++;
      } else if (SIGNAL_FEATURE_PARAMETERS.has(rule.parameter)) {
        const val = (item.signalFeatures as unknown as Record<string, unknown> | undefined)?.[rule.parameter];
        if (typeof val === 'number' && this.evaluateThreshold(val, rule.operator, rule.threshold, false)) {
          violations++;
        }
      } else {
        const val = (item.reading as unknown as Record<string, unknown>)[rule.parameter];
        if (typeof val === 'number' && this.evaluateThreshold(val, rule.operator, rule.threshold, false)) {
          violations++;
        }
      }
    }
    return violations / relevantItems.length >= 0.7; // At least 70% persistence
  }

  private isSeverityEscalation(prev: AlertSeverity, current: AlertSeverity): boolean {
    const rank: Record<AlertSeverity, number> = {
      NORMAL: 0,
      DATA_UNRELIABLE: 1,
      DISCONNECTED: 1,
      WARNING: 2,
      CRITICAL: 3,
    };
    return rank[current] > rank[prev];
  }

  private generateRationale(rule: RuleDefinition, val: number): string {
    const paramNames: Record<string, string> = {
      heartRate: 'Denyut Jantung',
      spO2: 'Saturasi Oksigen (SpO2)',
      systolicBp: 'Tekanan Darah Sistolik',
      diastolicBp: 'Tekanan Darah Diastolik',
      respiratoryRate: 'Frekuensi Pernapasan',
      bodyTemperature: 'Suhu Tubuh',
      rmssdMs: 'Variabilitas Interval R-R ECG (RMSSD)',
      rrStdMs: 'Simpangan Baku Interval R-R ECG (SDNN)',
      heartRateBpm: 'Denyut Jantung Ekstraksi ECG',
    };
    const pName = paramNames[rule.parameter] || rule.parameter;
    return `${pName} berada pada nilai ${val} (${rule.name}). Ambang batas aturan: ${rule.operator} ${JSON.stringify(rule.threshold)}.`;
  }
}
