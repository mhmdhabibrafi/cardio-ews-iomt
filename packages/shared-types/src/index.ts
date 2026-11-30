/**
 * Cardio-EWS Shared Types
 * Master data contracts for IoMT Telemetry, Signal Features, Rule Engine, and AI Explanations.
 */

// ==========================================
// 1. Simulation & Device Identifiers
// ==========================================

export type SubjectId = string; // e.g. "SIM-001"
export type DeviceId = string;  // e.g. "DEV-ECG-001"
export type SessionId = string; // UUID v4

export type DeviceConnectionStatus = 'ONLINE' | 'OFFLINE' | 'DEGRADED';
export type LeadStatus = 'ATTACHED' | 'DISCONNECTED';
export type SignalQualityGrade = 'good' | 'fair' | 'poor' | 'unreliable';

export type AlertSeverity = 'NORMAL' | 'WARNING' | 'CRITICAL' | 'DATA_UNRELIABLE' | 'DISCONNECTED';

// ==========================================
// 2. Telemetry Contracts
// ==========================================

export interface MqttEnvelope<T> {
  schemaVersion: '1.0';
  messageId: string;       // UUID v4
  deviceId: DeviceId;
  subjectId: SubjectId;
  simulationSessionId: SessionId;
  timestamp: string;       // ISO 8601 UTC
  sequenceNumber: number;  // Monotonically increasing
  payload: T;
}

export interface VitalSignsPayload {
  heartRate: number;            // bpm
  spO2: number;                 // % (e.g. 98)
  respiratoryRate: number;      // breaths per min (rpm)
  systolicBp: number;           // mmHg
  diastolicBp: number;          // mmHg
  bodyTemperature: number;      // Celsius
  signalQuality: SignalQualityGrade;
  deviceStatus: DeviceConnectionStatus;
}

export interface EcgSegmentPayload {
  samplingRate: number;         // Hz, default 250
  amplitudeUnit: 'mV';
  sampleCount: number;          // e.g. 1250 for 5s at 250Hz
  samples: number[];            // Raw ECG waveform voltages in mV
  leadStatus: LeadStatus;
  signalQuality: SignalQualityGrade;
  durationSeconds: number;      // Segment duration, e.g. 5.0
}

export interface DeviceStatusPayload {
  status: DeviceConnectionStatus;
  leadStatus: LeadStatus;
  batteryLevelPercent: number;
  uptimeSeconds: number;
  firmwareVersion: string;
}

// ==========================================
// 3. Signal Processing Features
// ==========================================

export interface SignalFeatures {
  samplingRate: number;
  rPeakIndices: number[];
  rrIntervalsMs: number[];
  heartRateBpm: number | null;
  rrMeanMs: number | null;
  rrStdMs: number | null;
  rmssdMs: number | null;
  signalQuality: SignalQualityGrade;
  leadOff: boolean;
  valid: boolean;
  warnings: string[];
  calculatedAt: string;
}

// ==========================================
// 4. Rule Engine Contracts
// ==========================================

export type RuleOperator = 'GT' | 'LT' | 'GTE' | 'LTE' | 'EQ' | 'BETWEEN' | 'TREND_UP' | 'TREND_DOWN' | 'COMPOUND';

export interface RuleDefinition {
  ruleId: string;
  version: string;
  name: string;
  description: string;
  enabled: boolean;
  parameter: string; // e.g. "heartRate", "spO2", "compound_tachy_desat"
  operator: RuleOperator;
  threshold: number | [number, number] | string | Record<string, unknown>;
  durationSeconds: number; // Persistence required before firing
  severity: AlertSeverity;
  reviewStatus: 'APPROVED' | 'DRAFT' | 'DEPRECATED';
}

export interface TriggeredRuleDetail {
  ruleId: string;
  version: string;
  name: string;
  parameter: string;
  observedValue: number | string | Record<string, unknown>;
  threshold: unknown;
  severity: AlertSeverity;
  rationale: string;
}

export interface RuleEvaluationResult {
  severity: AlertSeverity;
  triggeredRules: TriggeredRuleDetail[];
  observations: string[];
  vitalsSnapshot: VitalSignsPayload;
  signalFeatures?: SignalFeatures;
  shouldEmitAlert?: boolean;
  cooldownSuppressed?: boolean;
  evaluatedAt: string;
}

// ==========================================
// 5. Alert Management
// ==========================================

export interface AlertRecord {
  id: string;
  subjectId: SubjectId;
  deviceId: DeviceId;
  sessionId: SessionId;
  severity: AlertSeverity;
  ruleVersion: string;
  triggeredRules: TriggeredRuleDetail[];
  summary: string;
  vitalsSnapshot: VitalSignsPayload;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  note?: string;
  createdAt: string;
}

// ==========================================
// 6. Local LLM Explanation Contracts
// ==========================================

export interface LlmObservation {
  metric: string;
  status: string;
  detail: string;
}

export interface LlmExplanationResponse {
  summary: string;
  severity: AlertSeverity; // MUST match Rule Engine severity strictly
  observations: LlmObservation[];
  triggeredRules: string[];
  limitations: string[];
  disclaimer: string;
}

export interface LlmAuditRecord {
  id: string;
  alertId: string;
  modelName: string;
  modelVersion: string;
  promptVersion: string;
  inputHash: string;
  outputJson: LlmExplanationResponse;
  validationStatus: 'VALID' | 'SCHEMA_ERROR' | 'FALLBACK_GENERATED';
  latencyMs: number;
  createdAt: string;
}

// ==========================================
// 7. Simulation Scenarios & Control
// ==========================================

export type ScenarioId =
  | 'SC01_NORMAL'
  | 'SC02_TACHYCARDIA'
  | 'SC03_BRADYCARDIA'
  | 'SC04_TACHYCARDIA_DESATURATION'
  | 'SC05_IRREGULAR_RHYTHM'
  | 'SC06_HYPOTENSION_TACHYPNEA'
  | 'SC07_POOR_ECG_QUALITY'
  | 'SC08_NETWORK_DISTURBANCE'
  | 'SC09_PROGRESSIVE_DETERIORATION'
  | 'SC10_RECOVERY';

export interface SimulationConfig {
  speed: number;             // multiplier: 0.5x, 1x, 2x, 5x
  noiseLevel: number;        // 0.0 to 1.0 (ECG artifact)
  networkDelayMs: number;    // Simulated network delay
  packetLossRate: number;    // 0.0 to 1.0
  duplicateRate: number;     // 0.0 to 1.0
  randomSeed: number;        // integer seed for reproducibility
}

export interface SimulationControlCommand {
  action: 'START' | 'PAUSE' | 'RESUME' | 'STOP' | 'RESET' | 'SET_SCENARIO' | 'SET_CONFIG';
  subjectId: SubjectId;
  deviceId: DeviceId;
  scenarioId?: ScenarioId;
  config?: Partial<SimulationConfig>;
}

export interface SimulationSession {
  id: SessionId;
  subjectId: SubjectId;
  deviceId: DeviceId;
  scenarioId: ScenarioId;
  status: 'RUNNING' | 'PAUSED' | 'STOPPED';
  config: SimulationConfig;
  startTime: string;
  endTime?: string;
  totalVitalsSent: number;
  totalEcgSegmentsSent: number;
}

// ==========================================
// 8. Research Experiment Laboratory
// ==========================================

export interface ExperimentRun {
  id: string;
  name: string;
  scenarioId: ScenarioId;
  subjectCount: number;
  durationSeconds: number;
  randomSeed: number;
  withLlm: boolean;
  ruleVersion: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  startTime: string;
  endTime?: string;
  groundTruth: {
    expectedSeverity: AlertSeverity;
    abnormalOnsetSeconds?: number;
    description: string;
  };
  metrics?: ExperimentMetrics;
}

export interface ExperimentMetrics {
  totalMessagesExpected: number;
  totalMessagesReceived: number;
  packetLossRate: number;
  duplicateMessagesCount: number;
  detectionLatencyMs: number | null;
  averageProcessingLatencyMs: number;
  p95ProcessingLatencyMs: number;
  confusionMatrix: {
    truePositive: number;
    falsePositive: number;
    trueNegative: number;
    falseNegative: number;
  };
  precision: number;
  recall: number;
  f1Score: number;
  llmAverageLatencyMs?: number;
  llmJsonValidationSuccessRate?: number;
}

// ==========================================
// 9. RBAC & Auth
// ==========================================

export type UserRole = 'ADMIN' | 'RESEARCHER' | 'VIEWER';

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthSession {
  user: UserProfile;
  token: string;
  expiresAt: string;
}
