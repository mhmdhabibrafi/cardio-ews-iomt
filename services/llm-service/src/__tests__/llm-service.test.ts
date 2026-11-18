import { describe, it } from 'node:test';
import assert from 'node:assert';
import { LocalLlmService } from '../index';
import { AlertRecord } from '@cardio-ews/shared-types';
import { LlmExplanationResponseSchema } from '@cardio-ews/validation';

const mockAlert: AlertRecord = {
  id: 'alert-uuid-1',
  subjectId: 'SIM-001',
  deviceId: 'DEV-ECG-001',
  sessionId: 'session-uuid-1',
  severity: 'CRITICAL',
  ruleVersion: '1.0.0',
  triggeredRules: [
    {
      ruleId: 'RULE_COMPOUND_TACHY_DESAT',
      version: '1.0.0',
      name: 'Tachycardia with Desaturation',
      parameter: 'compound_tachy_desat',
      observedValue: { heartRate: 125, spO2: 88 },
      threshold: {},
      severity: 'CRITICAL',
      rationale: 'Kombinasi Takikardia (HR 125 bpm) dan Desaturasi Oksigen (SpO2 88%) terdeteksi bersamaan.',
    },
  ],
  summary: 'Kombinasi Takikardia dan Desaturasi terdeteksi.',
  vitalsSnapshot: {
    heartRate: 125,
    spO2: 88,
    respiratoryRate: 24,
    systolicBp: 110,
    diastolicBp: 75,
    bodyTemperature: 37.0,
    signalQuality: 'good',
    deviceStatus: 'ONLINE',
  },
  acknowledged: false,
  createdAt: new Date().toISOString(),
};

describe('Local LLM Service Unit Tests', () => {
  it('should generate valid deterministic fallback explanation when LLM is disabled', async () => {
    const service = new LocalLlmService({ enabled: false });
    const { response, audit } = await service.explainAlert(mockAlert);

    // Validate with Zod
    const parsed = LlmExplanationResponseSchema.safeParse(response);
    assert.strictEqual(parsed.success, true);

    // Check severity invariance
    assert.strictEqual(response.severity, 'CRITICAL');
    assert.strictEqual(response.triggeredRules[0], 'RULE_COMPOUND_TACHY_DESAT');
    assert.ok(response.observations.length > 0);
    assert.ok(response.disclaimer.includes('BUKAN'));

    // Check audit record
    assert.strictEqual(audit.validationStatus, 'FALLBACK_GENERATED');
    assert.strictEqual(audit.modelName, 'deterministic-fallback');
    assert.strictEqual(audit.alertId, mockAlert.id);
  });
});
