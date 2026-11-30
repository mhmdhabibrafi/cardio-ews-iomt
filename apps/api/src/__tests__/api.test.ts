import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { FastifyInstance } from 'fastify';
import { buildApp } from '../index';

let app: FastifyInstance;
let adminToken: string;
let viewerToken: string;

before(async () => {
  process.env.NODE_ENV = 'test';
  app = await buildApp();
  await app.ready();

  // Obtain real tokens via login
  const adminLogin = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { username: 'admin', password: 'CardioAdmin2026!' },
  });
  adminToken = JSON.parse(adminLogin.body).token;

  const viewerLogin = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { username: 'viewer', password: 'Viewer2026!' },
  });
  viewerToken = JSON.parse(viewerLogin.body).token;
});

after(async () => {
  await app.close();
});

describe('Fastify Backend API Integration & RBAC Security Tests', () => {
  it('GET /system/health should return HEALTHY status (Public)', async () => {
    const res = await app.inject({ method: 'GET', url: '/system/health' });
    assert.strictEqual(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.strictEqual(body.status, 'HEALTHY');
    assert.ok(body.disclaimer.includes('BUKAN PERANGKAT MEDIS'));
  });

  it('GET /subjects should return list of virtual subjects (Public)', async () => {
    const res = await app.inject({ method: 'GET', url: '/subjects' });
    assert.strictEqual(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.some((s: any) => s.id === 'SIM-001'));
  });

  it('POST /auth/login should issue JWT for valid bcrypt credentials', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { username: 'admin', password: 'CardioAdmin2026!' },
    });
    assert.strictEqual(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.ok(body.token);
    assert.strictEqual(body.user.role, 'ADMIN');
  });

  it('POST /auth/login should reject invalid credentials with 401', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { username: 'admin', password: 'WrongPassword123!' },
    });
    assert.strictEqual(res.statusCode, 401);
  });

  it('POST /simulation/start should reject unauthenticated requests with 401', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/simulation/start',
      payload: { subjectId: 'SIM-001', deviceId: 'DEV-ECG-001' },
    });
    assert.strictEqual(res.statusCode, 401);
  });

  it('POST /simulation/start should reject VIEWER role with 403 Forbidden', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/simulation/start',
      headers: { authorization: `Bearer ${viewerToken}` },
      payload: { subjectId: 'SIM-001', deviceId: 'DEV-ECG-001' },
    });
    assert.strictEqual(res.statusCode, 403);
  });

  it('POST /simulation/start should allow ADMIN token and start session', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/simulation/start',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        subjectId: 'SIM-001',
        deviceId: 'DEV-ECG-001',
        scenarioId: 'SC01_NORMAL',
        config: { speed: 1.0, noiseLevel: 0.0 },
      },
    });
    assert.strictEqual(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.strictEqual(body.session.status, 'RUNNING');
  });

  it('GET /system/audit should reject VIEWER with 403 Forbidden', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/system/audit',
      headers: { authorization: `Bearer ${viewerToken}` },
    });
    assert.strictEqual(res.statusCode, 403);
  });

  it('GET /system/audit should allow ADMIN and return audit entries', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/system/audit',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.ok(Array.isArray(body.data));
  });

  it('POST /experiments should allow ADMIN and execute real controlled evaluation', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/experiments',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        name: 'Automated Test Run SC02',
        scenarioId: 'SC02_TACHYCARDIA',
        subjectCount: 1,
        durationSeconds: 30,
        randomSeed: 42,
        withLlm: false,
      },
    });
    assert.strictEqual(res.statusCode, 201);
    const body = JSON.parse(res.body);
    assert.strictEqual(body.data.status, 'COMPLETED');
    assert.ok(body.data.metrics);
    assert.strictEqual(body.data.metrics.totalMessagesExpected, 30);
    assert.ok(body.data.metrics.confusionMatrix.truePositive > 0);
    assert.ok(body.data.metrics.f1Score > 0.8);
  });

  it('POST /ai/explain should return deterministic Rule-Engine-aligned explanation and record LLM audit', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/ai/explain',
      payload: {
        subjectId: 'SIM-001',
        mode: 'deterministic',
        vitals: {
          heartRate: 130,
          spO2: 88,
          respiratoryRate: 28,
          systolicBp: 122,
          diastolicBp: 80,
          bodyTemperature: 37.2,
          signalQuality: 'good',
          deviceStatus: 'ONLINE',
        },
      },
    });
    assert.strictEqual(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.strictEqual(body.data.explanation.severity, 'CRITICAL');
    assert.ok(body.data.explanation.triggeredRules.includes('RULE_COMPOUND_TACHY_DESAT'));
    assert.strictEqual(body.data.audit.validationStatus, 'FALLBACK_GENERATED');
    assert.ok(body.data.audit.inputHash.length === 64);

    const auditsRes = await app.inject({ method: 'GET', url: '/ai/audits' });
    assert.strictEqual(auditsRes.statusCode, 200);
    const auditsBody = JSON.parse(auditsRes.body);
    assert.ok(auditsBody.data.length > 0);
  });

  it('GET /internal/simulation/desired-state should expose latest simulation control commands for Python simulator', async () => {
    const res = await app.inject({ method: 'GET', url: '/internal/simulation/desired-state' });
    assert.strictEqual(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.ok(typeof body.commandSeq === 'number');
    assert.ok(Array.isArray(body.devices));
    assert.ok(body.devices.some((d: any) => d.deviceId === 'DEV-ECG-001'));
  });
});
