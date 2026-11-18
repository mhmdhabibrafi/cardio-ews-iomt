import { z } from 'zod';

// ==========================================
// 1. Primitive & Enum Schemas
// ==========================================

export const DeviceConnectionStatusSchema = z.enum(['ONLINE', 'OFFLINE', 'DEGRADED']);
export const LeadStatusSchema = z.enum(['ATTACHED', 'DISCONNECTED']);
export const SignalQualityGradeSchema = z.enum(['good', 'fair', 'poor', 'unreliable']);
export const AlertSeveritySchema = z.enum(['NORMAL', 'WARNING', 'CRITICAL', 'DATA_UNRELIABLE', 'DISCONNECTED']);

export const ScenarioIdSchema = z.enum([
  'SC01_NORMAL',
  'SC02_TACHYCARDIA',
  'SC03_BRADYCARDIA',
  'SC04_TACHYCARDIA_DESATURATION',
  'SC05_IRREGULAR_RHYTHM',
  'SC06_HYPOTENSION_TACHYPNEA',
  'SC07_POOR_ECG_QUALITY',
  'SC08_NETWORK_DISTURBANCE',
  'SC09_PROGRESSIVE_DETERIORATION',
  'SC10_RECOVERY',
]);

// ==========================================
// 2. Telemetry Schemas
// ==========================================

export const VitalSignsPayloadSchema = z.object({
  heartRate: z.number().min(0).max(300),
  spO2: z.number().min(0).max(100),
  respiratoryRate: z.number().min(0).max(100),
  systolicBp: z.number().min(0).max(350),
  diastolicBp: z.number().min(0).max(250),
  bodyTemperature: z.number().min(20).max(48),
  signalQuality: SignalQualityGradeSchema,
  deviceStatus: DeviceConnectionStatusSchema,
});

export const EcgSegmentPayloadSchema = z.object({
  samplingRate: z.number().positive(),
  amplitudeUnit: z.literal('mV'),
  sampleCount: z.number().positive(),
  samples: z.array(z.number()),
  leadStatus: LeadStatusSchema,
  signalQuality: SignalQualityGradeSchema,
  durationSeconds: z.number().positive(),
});

export const DeviceStatusPayloadSchema = z.object({
  status: DeviceConnectionStatusSchema,
  leadStatus: LeadStatusSchema,
  batteryLevelPercent: z.number().min(0).max(100),
  uptimeSeconds: z.number().nonnegative(),
  firmwareVersion: z.string().min(1),
});

// Generic Envelope Factory
export function createMqttEnvelopeSchema<T extends z.ZodTypeAny>(payloadSchema: T) {
  return z.object({
    schemaVersion: z.literal('1.0'),
    messageId: z.string().uuid(),
    deviceId: z.string().min(1),
    subjectId: z.string().min(1),
    simulationSessionId: z.string().uuid(),
    timestamp: z.string().datetime(),
    sequenceNumber: z.number().nonnegative(),
    payload: payloadSchema,
  });
}

export const VitalEnvelopeSchema = createMqttEnvelopeSchema(VitalSignsPayloadSchema);
export const EcgEnvelopeSchema = createMqttEnvelopeSchema(EcgSegmentPayloadSchema);
export const DeviceStatusEnvelopeSchema = createMqttEnvelopeSchema(DeviceStatusPayloadSchema);

// ==========================================
// 3. Signal Features Schema
// ==========================================

export const SignalFeaturesSchema = z.object({
  samplingRate: z.number().positive(),
  rPeakIndices: z.array(z.number()),
  rrIntervalsMs: z.array(z.number()),
  heartRateBpm: z.number().nullable(),
  rrMeanMs: z.number().nullable(),
  rrStdMs: z.number().nullable(),
  rmssdMs: z.number().nullable(),
  signalQuality: SignalQualityGradeSchema,
  leadOff: z.boolean(),
  valid: z.boolean(),
  warnings: z.array(z.string()),
  calculatedAt: z.string().datetime(),
});

// ==========================================
// 4. Rule Engine Schemas
// ==========================================

export const RuleOperatorSchema = z.enum([
  'GT',
  'LT',
  'GTE',
  'LTE',
  'EQ',
  'BETWEEN',
  'TREND_UP',
  'TREND_DOWN',
  'COMPOUND',
]);

export const RuleDefinitionSchema = z.object({
  ruleId: z.string().min(1),
  version: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  enabled: z.boolean(),
  parameter: z.string().min(1),
  operator: RuleOperatorSchema,
  threshold: z.union([z.number(), z.string(), z.tuple([z.number(), z.number()]), z.record(z.unknown())]),
  durationSeconds: z.number().nonnegative(),
  severity: AlertSeveritySchema,
  reviewStatus: z.enum(['APPROVED', 'DRAFT', 'DEPRECATED']),
});

export const TriggeredRuleDetailSchema = z.object({
  ruleId: z.string(),
  version: z.string(),
  name: z.string(),
  parameter: z.string(),
  observedValue: z.union([z.number(), z.string(), z.record(z.unknown())]),
  threshold: z.unknown(),
  severity: AlertSeveritySchema,
  rationale: z.string(),
});

// ==========================================
// 5. LLM Explanation Schemas
// ==========================================

export const LlmObservationSchema = z.object({
  metric: z.string(),
  status: z.string(),
  detail: z.string(),
});

export const LlmExplanationResponseSchema = z.object({
  summary: z.string().min(1),
  severity: AlertSeveritySchema,
  observations: z.array(LlmObservationSchema),
  triggeredRules: z.array(z.string()),
  limitations: z.array(z.string()),
  disclaimer: z.string().min(1),
});

// ==========================================
// 6. Simulation Control & Experiment Schemas
// ==========================================

export const SimulationConfigSchema = z.object({
  speed: z.number().min(0.1).max(10).default(1.0),
  noiseLevel: z.number().min(0.0).max(1.0).default(0.0),
  networkDelayMs: z.number().min(0).max(5000).default(0),
  packetLossRate: z.number().min(0.0).max(1.0).default(0.0),
  duplicateRate: z.number().min(0.0).max(1.0).default(0.0),
  randomSeed: z.number().int().default(42),
});

export const SimulationControlCommandSchema = z.object({
  action: z.enum(['START', 'PAUSE', 'RESUME', 'STOP', 'RESET', 'SET_SCENARIO', 'SET_CONFIG']).default('START'),
  subjectId: z.string().min(1),
  deviceId: z.string().min(1),
  scenarioId: ScenarioIdSchema.optional(),
  config: SimulationConfigSchema.partial().optional(),
});

export const ExperimentCreateSchema = z.object({
  name: z.string().min(3),
  scenarioId: ScenarioIdSchema,
  subjectCount: z.number().int().min(1).max(50).default(1),
  durationSeconds: z.number().int().min(5).max(3600).default(60),
  randomSeed: z.number().int().default(42),
  withLlm: z.boolean().default(false),
});

// ==========================================
// 7. Auth Schemas
// ==========================================

export const LoginRequestSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(6),
});

export const AcknowledgeAlertSchema = z.object({
  note: z.string().max(500).optional(),
});
