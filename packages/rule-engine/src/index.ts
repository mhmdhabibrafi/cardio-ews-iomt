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
  history: Array<{ reading: VitalSignsPayload; timestamp: number }>;
  lastAlertSeverity: AlertSeverity;
  lastAlertTimestamp: number;
}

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
        lastAlertSeverity: 'NORMAL',
        lastAlertTimestamp: 0,
      };
      this.subjectStates.set(subjectId, state);
    }

    // Append to history
    state.history.push({ reading: vitals, timestamp: timestampMs });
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
      return {
        severity: 'DISCONNECTED',
        triggeredRules: [ruleDetail],
        observations: ['Perangkat medis virtual dalam status terputus (OFFLINE). Data telemetri tidak aktif.'],
        vitalsSnapshot: vitals,
        signalFeatures,
        evaluatedAt: new Date(timestampMs).toISOString(),
      };
    }

    // 2. Signal Quality Gating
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
      return {
        severity: 'DATA_UNRELIABLE',
        triggeredRules: [ruleDetail],
        observations: [
          'Kualitas sinyal elektrokardiogram tidak layak untuk analisis diagnostik. Alarm denyut jantung disupresi untuk menghindari alarm palsu.',
        ],
        vitalsSnapshot: vitals,
        signalFeatures,
        evaluatedAt: new Date(timestampMs).toISOString(),
      };
    }

    // 3. Evaluate Compound Rules First
    for (const rule of this.rules) {
      if (rule.operator === 'COMPOUND' && typeof rule.threshold === 'object') {
        const match = this.evaluateCompound(rule, vitals);
        if (match) {
          if (this.checkDuration(state.history, rule, timestampMs)) {
            triggeredRules.push(match);
            observations.push(match.rationale);
          }
        }
      }
    }

    // 4. Evaluate Individual Parameter Rules
    for (const rule of this.rules) {
      if (rule.operator === 'COMPOUND') continue;
      if (rule.parameter === 'deviceStatus' || rule.parameter === 'signalQuality') continue;

      const observed = (vitals as unknown as Record<string, unknown>)[rule.parameter];
      if (typeof observed !== 'number') continue;

      const isViolated = this.evaluateThreshold(observed, rule.operator, rule.threshold);
      if (isViolated) {
        if (this.checkDuration(state.history, rule, timestampMs)) {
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

    // 6. Check Hysteresis & Cooldown Suppression
    const isEscalation = this.isSeverityEscalation(state.lastAlertSeverity, overallSeverity);
    const withinCooldown = timestampMs - state.lastAlertTimestamp < this.cooldownMs;

    if (overallSeverity !== 'NORMAL' && withinCooldown && !isEscalation) {
      // Cooldown active and severity did not escalate
      // We still return the evaluated result, but mark observations that alert cooldown is in effect
      observations.push(`Peringatan tingkat ${overallSeverity} dalam masa jeda (cooldown) untuk mencegah flapping alarm.`);
    } else if (overallSeverity !== 'NORMAL') {
      state.lastAlertSeverity = overallSeverity;
      state.lastAlertTimestamp = timestampMs;
    } else {
      state.lastAlertSeverity = 'NORMAL';
    }

    return {
      severity: overallSeverity,
      triggeredRules,
      observations,
      vitalsSnapshot: vitals,
      signalFeatures,
      evaluatedAt: new Date(timestampMs).toISOString(),
    };
  }

  private evaluateThreshold(
    val: number,
    operator: string,
    threshold: number | [number, number] | string | Record<string, unknown>
  ): boolean {
    if (typeof threshold === 'number') {
      switch (operator) {
        case 'GT':
          return val > threshold;
        case 'GTE':
          return val >= threshold;
        case 'LT':
          return val < threshold;
        case 'LTE':
          return val <= threshold;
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

  private evaluateCompound(rule: RuleDefinition, vitals: VitalSignsPayload): TriggeredRuleDetail | null {
    if (rule.ruleId === 'RULE_COMPOUND_TACHY_DESAT') {
      if (vitals.heartRate > 100 && vitals.spO2 < 92) {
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
      if (vitals.systolicBp < 90 && vitals.respiratoryRate > 24) {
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
    history: Array<{ reading: VitalSignsPayload; timestamp: number }>,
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
        if (this.evaluateCompound(rule, item.reading)) violations++;
      } else {
        const val = (item.reading as unknown as Record<string, unknown>)[rule.parameter];
        if (typeof val === 'number' && this.evaluateThreshold(val, rule.operator, rule.threshold)) {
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
    };
    const pName = paramNames[rule.parameter] || rule.parameter;
    return `${pName} berada pada nilai ${val} (${rule.name}). Ambang batas aturan: ${rule.operator} ${JSON.stringify(rule.threshold)}.`;
  }
}
