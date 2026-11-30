import { Worker, Job } from 'bullmq';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { CardioRuleEngine } from '@cardio-ews/rule-engine';
import {
  AlertRecord,
  EcgSegmentPayload,
  MqttEnvelope,
  RuleDefinition,
  SignalFeatures,
  VitalSignsPayload,
} from '@cardio-ews/shared-types';

dotenv.config();

const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379', 10);
const API_URL = process.env.API_URL || 'http://localhost:4000';
const INTERNAL_SERVICE_TOKEN = process.env.INTERNAL_SERVICE_TOKEN || '';
const SIGNAL_SERVICE_URL = process.env.SIGNAL_SERVICE_URL || 'http://127.0.0.1:8001';

// Load Rules
const rulesPath = path.resolve(__dirname, '../../../rules/cardio_rules_v1.json');
let rules: RuleDefinition[] = [];
try {
  rules = JSON.parse(fs.readFileSync(rulesPath, 'utf-8'));
} catch (e) {
  console.warn('[Worker] Could not load cardio_rules_v1.json:', e);
}

const ruleEngine = new CardioRuleEngine(rules, { cooldownSeconds: 15, hysteresisPercent: 3 });

// Cache latest signal features per subject to correlate with vitals
const latestFeaturesPerSubject: Map<string, SignalFeatures> = new Map();

export async function processEcgSegment(envelope: MqttEnvelope<EcgSegmentPayload>): Promise<SignalFeatures | null> {
  try {
    const res = await fetch(`${SIGNAL_SERVICE_URL}/process-ecg`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        samples: envelope.payload.samples,
        samplingRate: envelope.payload.samplingRate,
      }),
    });

    if (!res.ok) {
      console.warn(`[Worker] Signal service responded with status ${res.status}`);
      return null;
    }

    const features: SignalFeatures = (await res.json()) as any;
    features.calculatedAt = new Date().toISOString();
    latestFeaturesPerSubject.set(envelope.subjectId, features);
    return features;
  } catch (err: any) {
    console.warn(`[Worker] Signal service unavailable (${err.message}). Using telemetry header SQI.`);
    return null;
  }
}

export async function processVitalsReading(envelope: MqttEnvelope<VitalSignsPayload>) {
  const subjectId = envelope.subjectId;
  const features = latestFeaturesPerSubject.get(subjectId);

  // Evaluate through Rule Engine
  const result = ruleEngine.evaluate(subjectId, envelope.payload, features, Date.now());

  if (result.severity !== 'NORMAL' && result.shouldEmitAlert !== false) {
    const alert: AlertRecord = {
      id: crypto.randomUUID(),
      subjectId: envelope.subjectId,
      deviceId: envelope.deviceId,
      sessionId: envelope.simulationSessionId,
      severity: result.severity,
      ruleVersion: '1.0.0',
      triggeredRules: result.triggeredRules,
      summary: result.observations.join(' '),
      vitalsSnapshot: envelope.payload,
      acknowledged: false,
      createdAt: new Date().toISOString(),
    };

    console.log(`[Worker] ALERT TRIGGERED [${alert.severity}] on ${alert.subjectId}: ${alert.summary}`);

    // Dispatch to Fastify API
    await fetch(`${API_URL}/internal/telemetry/alert`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(INTERNAL_SERVICE_TOKEN ? { 'X-Internal-Token': INTERNAL_SERVICE_TOKEN } : {}),
      },
      body: JSON.stringify({ alert }),
    }).catch(() => {});
  }
}

export function startWorker() {
  console.log('[Worker] Starting Cardio-EWS Processing Worker...');
  try {
    const worker = new Worker(
      'telemetry-processing',
      async (job: Job) => {
        if (job.name === 'process-ecg') {
          await processEcgSegment(job.data);
        } else if (job.name === 'process-vitals') {
          await processVitalsReading(job.data);
        }
      },
      {
        connection: { host: REDIS_HOST, port: REDIS_PORT, maxRetriesPerRequest: null },
        concurrency: 5,
      }
    );

    worker.on('completed', (job) => {
      // Completed job
    });

    worker.on('failed', (job, err) => {
      console.warn(`[Worker] Job ${job?.id} failed: ${err.message}`);
    });

    console.log('[Worker] Worker connected to BullMQ queue.');
    return worker;
  } catch (err) {
    console.log('[Worker] Note: BullMQ worker idle (Redis not reachable). Telemetries flow through API pipeline.');
    return null;
  }
}

if (require.main === module) {
  startWorker();
}
