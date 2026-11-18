import { describe, it } from 'node:test';
import assert from 'node:assert';
import { CardioRuleEngine } from '../index';
import { RuleDefinition, VitalSignsPayload } from '@cardio-ews/shared-types';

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
});
