import mqtt, { MqttClient } from 'mqtt';
import { Queue } from 'bullmq';
import * as dotenv from 'dotenv';
import {
  DeviceStatusEnvelopeSchema,
  EcgEnvelopeSchema,
  VitalEnvelopeSchema,
} from '@cardio-ews/validation';

dotenv.config();

const MQTT_HOST = process.env.MQTT_BROKER_HOST || 'localhost';
const MQTT_PORT = parseInt(process.env.MQTT_BROKER_PORT || '1883', 10);
const MQTT_USER = process.env.MQTT_USERNAME || 'cardio_simulator';
const MQTT_PASS = process.env.MQTT_PASSWORD || 'sim_mqtt_secret_2026';
const API_URL = process.env.API_URL || 'http://localhost:4000';
const INTERNAL_SERVICE_TOKEN = process.env.INTERNAL_SERVICE_TOKEN || '';
const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379', 10);

// Deduplication Cache (messageId set with max capacity)
const processedMessageIds: Set<string> = new Set();
function isDuplicate(messageId: string): boolean {
  if (processedMessageIds.has(messageId)) return true;
  processedMessageIds.add(messageId);
  if (processedMessageIds.size > 10000) {
    const first = processedMessageIds.values().next().value;
    if (first) processedMessageIds.delete(first);
  }
  return false;
}

// BullMQ Queue setup (with graceful fallback if Redis is offline)
let telemetryQueue: Queue | null = null;
try {
  telemetryQueue = new Queue('telemetry-processing', {
    connection: { host: REDIS_HOST, port: REDIS_PORT, maxRetriesPerRequest: null },
  });
  console.log('[Ingestion] BullMQ queue initialized.');
} catch (e) {
  console.log('[Ingestion] Note: Redis not reachable. Ingestion will dispatch directly to API pipeline.');
}

async function handleVitalsMessage(raw: string) {
  try {
    const json = JSON.parse(raw);
    const parsed = VitalEnvelopeSchema.safeParse(json);
    if (!parsed.success) {
      console.warn('[Ingestion] Invalid vitals payload rejected:', parsed.error.issues);
      return;
    }
    const env = parsed.data;
    if (isDuplicate(env.messageId)) {
      console.log(`[Ingestion] Duplicate message ${env.messageId} suppressed.`);
      return;
    }

    // Enqueue to BullMQ worker if available
    if (telemetryQueue) {
      await telemetryQueue.add('process-vitals', env, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: 100,
      }).catch(() => {});
    }

    // Direct Forward to Fastify API
    await fetch(`${API_URL}/internal/telemetry/vitals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(INTERNAL_SERVICE_TOKEN ? { 'X-Internal-Token': INTERNAL_SERVICE_TOKEN } : {}),
      },
      body: JSON.stringify({ envelope: env }),
    }).catch(() => {});
  } catch (err) {
    console.error('[Ingestion] Error processing vitals:', err);
  }
}

async function handleEcgMessage(raw: string) {
  try {
    const json = JSON.parse(raw);
    const parsed = EcgEnvelopeSchema.safeParse(json);
    if (!parsed.success) {
      console.warn('[Ingestion] Invalid ECG payload rejected:', parsed.error.issues);
      return;
    }
    const env = parsed.data;
    if (isDuplicate(env.messageId)) return;

    if (telemetryQueue) {
      await telemetryQueue.add('process-ecg', env, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: 100,
      }).catch(() => {});
    }

    await fetch(`${API_URL}/internal/telemetry/ecg`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(INTERNAL_SERVICE_TOKEN ? { 'X-Internal-Token': INTERNAL_SERVICE_TOKEN } : {}),
      },
      body: JSON.stringify({ envelope: env }),
    }).catch(() => {});
  } catch (err) {
    console.error('[Ingestion] Error processing ECG:', err);
  }
}

export function startIngestion() {
  console.log(`[Ingestion] Connecting to MQTT broker at ${MQTT_HOST}:${MQTT_PORT}...`);
  const client: MqttClient = mqtt.connect(`mqtt://${MQTT_HOST}:${MQTT_PORT}`, {
    username: MQTT_USER,
    password: MQTT_PASS,
    clientId: 'cardio_ingestion_service_' + Math.random().toString(16).substring(2, 8),
    reconnectPeriod: 3000,
  });

  client.on('connect', () => {
    console.log('[Ingestion] Connected to Mosquitto MQTT Broker.');
    client.subscribe('cardio/v1/devices/+/vitals', { qos: 1 });
    client.subscribe('cardio/v1/devices/+/ecg', { qos: 1 });
    client.subscribe('cardio/v1/devices/+/status', { qos: 1 });
    console.log('[Ingestion] Subscribed to cardio/v1/devices/+/... topics.');
  });

  client.on('message', async (topic, payload) => {
    const messageStr = payload.toString('utf-8');
    if (topic.endsWith('/vitals')) {
      await handleVitalsMessage(messageStr);
    } else if (topic.endsWith('/ecg')) {
      await handleEcgMessage(messageStr);
    }
  });

  client.on('error', (err) => {
    console.warn(`[Ingestion] MQTT Notice: ${err.message}`);
  });

  return client;
}

if (require.main === module) {
  startIngestion();
}
