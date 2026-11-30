import { describe, it } from 'node:test';
import assert from 'node:assert';
import { CardioRuleEngine } from '../index';
import { RuleDefinition, SignalFeatures, VitalSignsPayload } from '@cardio-ews/shared-types';

const mockRules: RuleDefinition[] = [
  {
    ruleId: 'RULE_DISCONNECTED',
    version: '1.0.0',
    name: 'Device Disconnected',
    description: 'Disconnected',
    enabled: true,
    parameter: 'deviceStatus',
    operator: 'EQ',
    threshold: 'OFFLINE',
    durationSeconds: 0,
    severity: 'DISCONNECTED',
    reviewStatus: 'APPROVED',
  },
  {
    ruleId: 'RULE_DATA_UNRELIABLE',
    version: '1.0.0',
    name: 'Poor Signal Quality',
    description: 'Unreliable',
    enabled: true,
    parameter: 'signalQuality',
    operator: 'EQ',
    threshold: 'unreliable',
    durationSeconds: 0,
    severity: 'DATA_UNRELIABLE',
    reviewStatus: 'APPROVED',
  },
  {
    ruleId: 'RULE_HR_HIGH',
    version: '1.0.0',
    name: 'Tachycardia',
    description: 'HR > 100',
    enabled: true,
    parameter: 'heartRate',
    operator: 'GT',
    threshold: 100,
    durationSeconds: 0,
    severity: 'WARNING',
    reviewStatus: 'APPROVED',
  },
  {
    ruleId: 'RULE_COMPOUND_TACHY_DESAT',
    version: '1.0.0',
    name: 'Tachycardia with Desaturation',
    description: 'HR > 100 and SpO2 < 92',
    enabled: true,
    parameter: 'compound_tachy_desat',
    operator: 'COMPOUND',
    threshold: {},
    durationSeconds: 0,
    severity: 'CRITICAL',
    reviewStatus: 'APPROVED',
  },
  {
    ruleId: 'RULE_ECG_ARRHYTHMIA_RMSSD',
    version: '1.0.0',
    name: 'Irregular Rhythm / High HRV Variability (RMSSD)',
    description: 'RMSSD > 80 ms',
    enabled: true,
    parameter: 'rmssdMs',
    operator: 'GT',
    threshold: 80,
    durationSeconds: 0,
    severity: 'WARNING',
    reviewStatus: 'APPROVED',
  },
];

const normalVitals: VitalSignsPayload = {
  heartRate: 75,
  spO2: 98,
  respiratoryRate: 16,
  systolicBp: 120,
  diastolicBp: 80,
  bodyTemperature: 36.8,
  signalQuality: 'good',
  deviceStatus: 'ONLINE',
};

describe('CardioRuleEngine Unit Tests', () => {
  it('should evaluate normal vitals as NORMAL', () => {
    const engine = new CardioRuleEngine(mockRules);
    const result = engine.evaluate('SIM-001', normalVitals);
    assert.strictEqual(result.severity, 'NORMAL');
    assert.strictEqual(result.triggeredRules.length, 0);
  });

  it('should evaluate HR > 100 as WARNING', () => {
    const engine = new CardioRuleEngine(mockRules);
    const tachyVitals: VitalSignsPayload = { ...normalVitals, heartRate: 115 };
    const result = engine.evaluate('SIM-001', tachyVitals);
    assert.strictEqual(result.severity, 'WARNING');
    assert.strictEqual(result.triggeredRules[0].ruleId, 'RULE_HR_HIGH');
  });

  it('should evaluate compound HR > 100 and SpO2 < 92 as CRITICAL', () => {
    const engine = new CardioRuleEngine(mockRules);
    const criticalVitals: VitalSignsPayload = { ...normalVitals, heartRate: 120, spO2: 89 };
    const result = engine.evaluate('SIM-001', criticalVitals);
    assert.strictEqual(result.severity, 'CRITICAL');
    assert.ok(result.triggeredRules.some((r) => r.ruleId === 'RULE_COMPOUND_TACHY_DESAT'));
  });

  it('should gate poor signal quality as DATA_UNRELIABLE and suppress false alarms', () => {
    const engine = new CardioRuleEngine(mockRules);
    // HR is 180 (which would be tachycardia), but signal quality is unreliable
    const noisyVitals: VitalSignsPayload = { ...normalVitals, heartRate: 180, signalQuality: 'unreliable' };
    const result = engine.evaluate('SIM-001', noisyVitals);
    assert.strictEqual(result.severity, 'DATA_UNRELIABLE');
    assert.strictEqual(result.triggeredRules[0].ruleId, 'RULE_DATA_UNRELIABLE');
  });

  it('should evaluate OFFLINE device as DISCONNECTED', () => {
    const engine = new CardioRuleEngine(mockRules);
    const offlineVitals: VitalSignsPayload = { ...normalVitals, deviceStatus: 'OFFLINE' };
    const result = engine.evaluate('SIM-001', offlineVitals);
    assert.strictEqual(result.severity, 'DISCONNECTED');
  });

  it('should detect SC05 irregular rhythm (arrhythmia) from ECG signalFeatures RMSSD', () => {
    const engine = new CardioRuleEngine(mockRules);
    const arrhythmiaFeatures: SignalFeatures = {
      samplingRate: 250,
      rPeakIndices: [100, 270, 510, 690, 960],
      rrIntervalsMs: [680, 960, 720, 1080],
      heartRateBpm: 72,
      rrMeanMs: 860,
      rrStdMs: 168.5,
      rmssdMs: 280.4,
      signalQuality: 'good',
      leadOff: false,
      valid: true,
      warnings: [],
      calculatedAt: new Date().toISOString(),
    };
    const result = engine.evaluate('SIM-001', normalVitals, arrhythmiaFeatures);
    assert.strictEqual(result.severity, 'WARNING');
    assert.ok(result.triggeredRules.some((r) => r.ruleId === 'RULE_ECG_ARRHYTHMIA_RMSSD'));
    assert.strictEqual(result.shouldEmitAlert, true);
  });

  it('should apply hysteresis buffer to prevent threshold boundary flapping', () => {
    const engine = new CardioRuleEngine(mockRules, { cooldownSeconds: 0, hysteresisPercent: 3 });
    const t0 = 100000;
    // Trigger HR > 100 at 105 bpm
    const r1 = engine.evaluate('SIM-001', { ...normalVitals, heartRate: 105 }, undefined, t0);
    assert.strictEqual(r1.severity, 'WARNING');

    // Drops to 99 bpm (within 3% hysteresis zone of 100 -> 97..100): stays WARNING
    const r2 = engine.evaluate('SIM-001', { ...normalVitals, heartRate: 99 }, undefined, t0 + 1000);
    assert.strictEqual(r2.severity, 'WARNING');

    // Drops to 96 bpm (below 97): clears to NORMAL
    const r3 = engine.evaluate('SIM-001', { ...normalVitals, heartRate: 96 }, undefined, t0 + 2000);
    assert.strictEqual(r3.severity, 'NORMAL');
  });

  it('should suppress duplicate alerts during cooldown but immediately emit on severity escalation', () => {
    const engine = new CardioRuleEngine(mockRules, { cooldownSeconds: 15, hysteresisPercent: 0 });
    const t0 = 200000;

    // First WARNING emits
    const r1 = engine.evaluate('SIM-001', { ...normalVitals, heartRate: 112 }, undefined, t0);
    assert.strictEqual(r1.severity, 'WARNING');
    assert.strictEqual(r1.shouldEmitAlert, true);
    assert.strictEqual(r1.cooldownSuppressed, false);

    // 5 seconds later, still WARNING -> cooldown suppresses emission
    const r2 = engine.evaluate('SIM-001', { ...normalVitals, heartRate: 115 }, undefined, t0 + 5000);
    assert.strictEqual(r2.severity, 'WARNING');
    assert.strictEqual(r2.shouldEmitAlert, false);
    assert.strictEqual(r2.cooldownSuppressed, true);

    // 7 seconds later, escalates to CRITICAL -> bypasses cooldown and emits immediately
    const r3 = engine.evaluate('SIM-001', { ...normalVitals, heartRate: 122, spO2: 88 }, undefined, t0 + 7000);
    assert.strictEqual(r3.severity, 'CRITICAL');
    assert.strictEqual(r3.shouldEmitAlert, true);
    assert.strictEqual(r3.cooldownSuppressed, false);
  });
});
