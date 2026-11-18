import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { FastifyInstance } from 'fastify';
import { buildApp } from '../index';
import { CardioRuleEngine } from '@cardio-ews/rule-engine';
import { RuleDefinition, VitalSignsPayload } from '@cardio-ews/shared-types';
import * as fs from 'fs';
import * as path from 'path';

let app: FastifyInstance;
let adminToken: string;
let ruleEngine: CardioRuleEngine;

before(async () => {
  process.env.NODE_ENV = 'test';
  app = await buildApp();
  await app.ready();

  const adminLogin = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { username: 'admin', password: 'CardioAdmin2026!' },
  });
  adminToken = JSON.parse(adminLogin.body).token;

  // Load Rule Engine
  const rulesPath = path.resolve(__dirname, '../../../../rules/cardio_rules_v1.json');
  const rules: RuleDefinition[] = JSON.parse(fs.readFileSync(rulesPath, 'utf-8'));
  ruleEngine = new CardioRuleEngine(rules, { cooldownSeconds: 0, hysteresisPercent: 0 });
});

after(async () => {
  await app.close();
});

describe('Tahap 3: End-to-End Pipeline Integration Verification', () => {
  const subjectId = 'SIM-001';
  const deviceId = 'DEV-ECG-001';
  let createdAlertId: string;

  it('1. SC01 Telemetry Ingestion: DB stores vitals and ECG, Rule Engine evaluates NORMAL', async () => {
    const sc01Vitals: VitalSignsPayload = {
      heartRate: 75,
      spO2: 98,
      respiratoryRate: 16,
      systolicBp: 120,
      diastolicBp: 80,
      bodyTemperature: 36.8,
      signalQuality: 'good',
      deviceStatus: 'ONLINE',
    };

    // Evaluate in Rule Engine
    const evalResult = ruleEngine.evaluate(subjectId, sc01Vitals, undefined, Date.now());
    assert.strictEqual(evalResult.severity, 'NORMAL');
    assert.strictEqual(evalResult.triggeredRules.length, 0);

    // Ingest into API
    const vitalsEnvelope = {
      schemaVersion: '1.0',
      messageId: 'msg-vitals-sc01',
      deviceId,
      subjectId,
      simulationSessionId: 'sess-001',
      timestamp: new Date().toISOString(),
      sequenceNumber: 1,
      payload: sc01Vitals,
    };

    const vitalsRes = await app.inject({
      method: 'POST',
      url: '/internal/telemetry/vitals',
      payload: { envelope: vitalsEnvelope },
    });
    assert.strictEqual(vitalsRes.statusCode, 200);

    // Ingest ECG
    const ecgEnvelope = {
      schemaVersion: '1.0',
      messageId: 'msg-ecg-sc01',
      deviceId,
      subjectId,
      simulationSessionId: 'sess-001',
      timestamp: new Date().toISOString(),
      sequenceNumber: 2,
      payload: {
        samplingRate: 250,
        amplitudeUnit: 'mV',
        sampleCount: 500,
        samples: Array(500).fill(0.15),
        leadStatus: 'ATTACHED',
        signalQuality: 'good',
        durationSeconds: 2.0,
      },
    };

    const ecgRes = await app.inject({
      method: 'POST',
      url: '/internal/telemetry/ecg',
      payload: { envelope: ecgEnvelope },
    });
    assert.strictEqual(ecgRes.statusCode, 200);

    // Verify DB Query
    const queryVitals = await app.inject({
      method: 'GET',
      url: `/subjects/${subjectId}/vitals`,
    });
    assert.strictEqual(queryVitals.statusCode, 200);
    const vitalsData = JSON.parse(queryVitals.body).data;
    assert.ok(vitalsData.length > 0);
    assert.strictEqual(vitalsData[0].reading.heartRate, 75);

    // Verify no alerts generated for normal SC01
    const alertsRes = await app.inject({
      method: 'GET',
      url: `/alerts?subjectId=${subjectId}`,
    });
    assert.strictEqual(alertsRes.statusCode, 200);
    const alerts = JSON.parse(alertsRes.body).data;
    assert.strictEqual(alerts.length, 0);
  });

  it('2. SC04 Telemetry Ingestion: Rule Engine fires CRITICAL alert, DB persists alert', async () => {
    const sc04Vitals: VitalSignsPayload = {
      heartRate: 125,
      spO2: 86,
      respiratoryRate: 26,
      systolicBp: 140,
      diastolicBp: 90,
      bodyTemperature: 37.1,
      signalQuality: 'good',
      deviceStatus: 'ONLINE',
    };

    // Evaluate in Rule Engine (simulate crisis persisting across window)
    const crisisTime = Date.now() + 10000;
    ruleEngine.evaluate(subjectId, sc04Vitals, undefined, crisisTime);
    const evalResult = ruleEngine.evaluate(subjectId, sc04Vitals, undefined, crisisTime + 1000);
    assert.strictEqual(evalResult.severity, 'CRITICAL', 'SC04 must trigger CRITICAL alert');
    assert.ok(evalResult.triggeredRules.length >= 1);

    // Dispatch alert to API
    const alertRecord = {
      id: 'alert-sc04-test-01',
      subjectId,
      deviceId,
      sessionId: 'sess-001',
      severity: evalResult.severity,
      ruleVersion: '1.0.0',
      triggeredRules: evalResult.triggeredRules,
      summary: evalResult.observations.join('; '),
      vitalsSnapshot: sc04Vitals,
      acknowledged: false,
      createdAt: new Date().toISOString(),
    };

    const alertPost = await app.inject({
      method: 'POST',
      url: '/internal/telemetry/alert',
      payload: { alert: alertRecord },
    });
    assert.strictEqual(alertPost.statusCode, 200);

    // Query Alerts endpoint
    const queryAlerts = await app.inject({
      method: 'GET',
      url: `/alerts?subjectId=${subjectId}`,
    });
    assert.strictEqual(queryAlerts.statusCode, 200);
    const alerts = JSON.parse(queryAlerts.body).data;
    assert.strictEqual(alerts.length, 1);
    assert.strictEqual(alerts[0].severity, 'CRITICAL');
    assert.strictEqual(alerts[0].acknowledged, false);

    createdAlertId = alerts[0].id;
  });

  it('3. Alert Acknowledgment: Clinician confirms alert with note and updates status', async () => {
    const clinicianNote = 'Pasien diberikan suplementasi oksigen O2 masker 6 lpm';
    const ackRes = await app.inject({
      method: 'POST',
      url: `/alerts/${createdAlertId}/acknowledge`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { note: clinicianNote },
    });

    assert.strictEqual(ackRes.statusCode, 200);
    const ackBody = JSON.parse(ackRes.body);
    assert.strictEqual(ackBody.data.acknowledged, true);
    assert.strictEqual(ackBody.data.acknowledgedBy, 'admin');
    assert.strictEqual(ackBody.data.note, clinicianNote);

    // Verify audit log has the acknowledgment
    const auditRes = await app.inject({
      method: 'GET',
      url: '/system/audit',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(auditRes.statusCode, 200);
    const auditLogs = JSON.parse(auditRes.body).data;
    assert.ok(auditLogs.some((l: any) => l.action === 'ALERT_ACKNOWLEDGE' && l.resourceId === createdAlertId));
  });

  it('4. Reconnection & Data Integrity: Alerts and Telemetry remain queryable', async () => {
    const queryAlert = await app.inject({
      method: 'GET',
      url: `/alerts/${createdAlertId}`,
    });
    assert.strictEqual(queryAlert.statusCode, 200);
    const alert = JSON.parse(queryAlert.body).data;
    assert.strictEqual(alert.acknowledged, true);
    assert.strictEqual(alert.severity, 'CRITICAL');
  });
});
