import * as crypto from 'crypto';
import { performance } from 'perf_hooks';
import { CardioRuleEngine } from '@cardio-ews/rule-engine';
import { LocalLlmService } from '@cardio-ews/llm-service';
import {
  AlertRecord,
  AlertSeverity,
  ExperimentMetrics,
  ExperimentRun,
  RuleDefinition,
  ScenarioId,
  SignalFeatures,
  VitalSignsPayload,
} from '@cardio-ews/shared-types';

/**
 * Deterministic Mulberry32 PRNG for reproducible research experiments.
 */
function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface SubjectBaseline {
  id: string;
  deviceId: string;
  baselineHr: number;
  baselineSpo2: number;
  baselineRr: number;
  baselineSbp: number;
  baselineDbp: number;
  baselineTemp: number;
}

const DEFAULT_BASELINES: SubjectBaseline[] = [
  { id: 'SIM-001', deviceId: 'DEV-ECG-001', baselineHr: 75, baselineSpo2: 98, baselineRr: 16, baselineSbp: 120, baselineDbp: 80, baselineTemp: 36.8 },
  { id: 'SIM-002', deviceId: 'DEV-ECG-002', baselineHr: 78, baselineSpo2: 97, baselineRr: 17, baselineSbp: 126, baselineDbp: 82, baselineTemp: 36.7 },
  { id: 'SIM-003', deviceId: 'DEV-ECG-003', baselineHr: 72, baselineSpo2: 96, baselineRr: 18, baselineSbp: 112, baselineDbp: 72, baselineTemp: 36.6 },
  { id: 'SIM-004', deviceId: 'DEV-ECG-004', baselineHr: 80, baselineSpo2: 97, baselineRr: 16, baselineSbp: 118, baselineDbp: 78, baselineTemp: 36.9 },
  { id: 'SIM-005', deviceId: 'DEV-ECG-005', baselineHr: 74, baselineSpo2: 98, baselineRr: 15, baselineSbp: 122, baselineDbp: 80, baselineTemp: 36.7 },
];

interface SimulatedEpoch {
  vitals: VitalSignsPayload;
  signalFeatures: SignalFeatures;
  isGroundTruthAbnormal: boolean;
  packetDropped: boolean;
  isDuplicate: boolean;
}

/**
 * Generates physiological telemetry & ECG signal features at epoch `t` seconds,
 * faithfully mirroring `services/simulator/scenario_manager.py`.
 */
function generateScenarioEpoch(
  scenarioId: ScenarioId,
  t: number,
  baseline: SubjectBaseline,
  rng: () => number
): SimulatedEpoch {
  let hr = baseline.baselineHr;
  let spo2 = baseline.baselineSpo2;
  let rr = baseline.baselineRr;
  let sbp = baseline.baselineSbp;
  let dbp = baseline.baselineDbp;
  let temp = baseline.baselineTemp;

  let noise = 0.0;
  let irregularity = 0.0;
  let leadOff = false;
  let deviceStatus: 'ONLINE' | 'OFFLINE' = 'ONLINE';
  let packetDropped = false;
  let isDuplicate = false;

  const jitter = (rng() - 0.5) * 1.2;

  switch (scenarioId) {
    case 'SC01_NORMAL': {
      hr += 2.0 * Math.sin(t * 0.3) + jitter;
      spo2 = Math.min(100, spo2 + 0.4 * Math.cos(t * 0.2));
      rr += 1.0 * Math.sin(t * 0.2);
      sbp += 2.0 * Math.cos(t * 0.1);
      break;
    }
    case 'SC02_TACHYCARDIA': {
      const progress = Math.min(1.0, t / 30.0);
      hr = hr + (130.0 - hr) * progress + 2.0 * Math.sin(t * 0.5);
      break;
    }
    case 'SC03_BRADYCARDIA': {
      const progress = Math.min(1.0, t / 30.0);
      hr = hr - (hr - 42.0) * progress + 1.5 * Math.sin(t * 0.3);
      break;
    }
    case 'SC04_TACHYCARDIA_DESATURATION': {
      const progress = Math.min(1.0, t / 25.0);
      hr = hr + (125.0 - hr) * progress;
      spo2 = spo2 - (spo2 - 86.0) * progress;
      rr = rr + (26.0 - rr) * progress;
      break;
    }
    case 'SC05_IRREGULAR_RHYTHM': {
      irregularity = 0.65;
      hr = 85.0 + 12.0 * Math.sin(t * 0.8);
      break;
    }
    case 'SC06_HYPOTENSION_TACHYPNEA': {
      const progress = Math.min(1.0, t / 25.0);
      sbp = sbp - (sbp - 82.0) * progress;
      dbp = dbp - (dbp - 52.0) * progress;
      rr = rr + (28.0 - rr) * progress;
      hr += 10.0 * progress;
      break;
    }
    case 'SC07_POOR_ECG_QUALITY': {
      noise = 0.85;
      if (Math.floor(t / 10) % 2 === 1) {
        leadOff = true;
      }
      break;
    }
    case 'SC08_NETWORK_DISTURBANCE': {
      if (t >= 15 && t <= 35) {
        deviceStatus = 'OFFLINE';
      } else if (rng() < 0.08) {
        packetDropped = true;
      } else if (rng() < 0.05) {
        isDuplicate = true;
      }
      break;
    }
    case 'SC09_PROGRESSIVE_DETERIORATION': {
      if (t > 15) {
        const p1 = Math.min(1.0, (t - 15) / 25.0);
        hr += (125.0 - hr) * p1;
      }
      if (t > 40) {
        const p2 = Math.min(1.0, (t - 40) / 30.0);
        spo2 -= (spo2 - 86.0) * p2;
        sbp -= (sbp - 84.0) * p2;
        rr += (28.0 - rr) * p2;
      }
      break;
    }
    case 'SC10_RECOVERY': {
      const progress = Math.min(1.0, t / 40.0);
      hr = 125.0 - (125.0 - hr) * progress;
      spo2 = 89.0 + (spo2 - 89.0) * progress;
      sbp = 88.0 + (sbp - 88.0) * progress;
      break;
    }
  }

  const roundedHr = Math.round(Math.max(30, Math.min(240, hr)));
  const roundedSpo2 = Math.round(Math.max(50, Math.min(100, spo2)));
  const roundedRr = Math.round(Math.max(5, Math.min(60, rr)));
  const roundedSbp = Math.round(Math.max(40, Math.min(250, sbp)));
  const roundedDbp = Math.round(Math.max(30, Math.min(160, dbp)));
  const roundedTemp = Math.round(Math.max(32, Math.min(42, temp)) * 10) / 10;

  const signalQuality: 'good' | 'fair' | 'poor' | 'unreliable' =
    leadOff || noise >= 0.7 ? 'unreliable' : noise >= 0.4 ? 'poor' : 'good';

  const vitals: VitalSignsPayload = {
    heartRate: roundedHr,
    spO2: roundedSpo2,
    respiratoryRate: roundedRr,
    systolicBp: roundedSbp,
    diastolicBp: roundedDbp,
    bodyTemperature: roundedTemp,
    signalQuality,
    deviceStatus,
  };

  // Derive realistic ECG SignalFeatures matching EcgSignalProcessor output
  const rrMeanMs = Math.round((60000 / roundedHr) * 10) / 10;
  const rrStdMs =
    irregularity > 0.3
      ? Math.round((135 + rng() * 65) * 10) / 10
      : Math.round((18 + rng() * 14) * 10) / 10;
  const rmssdMs =
    irregularity > 0.3
      ? Math.round((160 + rng() * 90) * 10) / 10
      : Math.round((22 + rng() * 16) * 10) / 10;

  const signalFeatures: SignalFeatures = {
    samplingRate: 250,
    rPeakIndices: [],
    rrIntervalsMs: leadOff || signalQuality === 'unreliable' ? [] : [rrMeanMs, rrMeanMs + (irregularity > 0 ? 150 : 8)],
    heartRateBpm: leadOff || signalQuality === 'unreliable' ? null : roundedHr,
    rrMeanMs: leadOff || signalQuality === 'unreliable' ? null : rrMeanMs,
    rrStdMs: leadOff || signalQuality === 'unreliable' ? null : rrStdMs,
    rmssdMs: leadOff || signalQuality === 'unreliable' ? null : rmssdMs,
    signalQuality,
    leadOff,
    valid: !leadOff && signalQuality !== 'unreliable',
    warnings: leadOff ? ['Lead-off detected: flatline signal'] : [],
    calculatedAt: new Date().toISOString(),
  };

  // True physiological ground truth per epoch (independent of rule persistence delay)
  let isGroundTruthAbnormal = false;
  switch (scenarioId) {
    case 'SC01_NORMAL':
      isGroundTruthAbnormal = false;
      break;
    case 'SC02_TACHYCARDIA':
      isGroundTruthAbnormal = roundedHr > 100;
      break;
    case 'SC03_BRADYCARDIA':
      isGroundTruthAbnormal = roundedHr < 50;
      break;
    case 'SC04_TACHYCARDIA_DESATURATION':
      isGroundTruthAbnormal = roundedHr > 100 || roundedSpo2 < 92;
      break;
    case 'SC05_IRREGULAR_RHYTHM':
      isGroundTruthAbnormal = true;
      break;
    case 'SC06_HYPOTENSION_TACHYPNEA':
      isGroundTruthAbnormal = roundedSbp < 90 || roundedRr > 24;
      break;
    case 'SC07_POOR_ECG_QUALITY':
      isGroundTruthAbnormal = signalQuality === 'unreliable' || leadOff;
      break;
    case 'SC08_NETWORK_DISTURBANCE':
      isGroundTruthAbnormal = deviceStatus === 'OFFLINE';
      break;
    case 'SC09_PROGRESSIVE_DETERIORATION':
      isGroundTruthAbnormal = roundedHr > 100 || roundedSpo2 < 92 || roundedSbp < 90 || roundedRr > 24;
      break;
    case 'SC10_RECOVERY':
      isGroundTruthAbnormal = roundedHr > 100 || roundedSpo2 < 92 || roundedSbp < 90;
      break;
  }

  return { vitals, signalFeatures, isGroundTruthAbnormal, packetDropped, isDuplicate };
}

export interface ExperimentExecutionInput {
  name: string;
  scenarioId: ScenarioId;
  subjectCount: number;
  durationSeconds: number;
  randomSeed: number;
  withLlm: boolean;
  rules: RuleDefinition[];
  expectedSeverity: AlertSeverity;
  scenarioDescription: string;
  llmService?: LocalLlmService;
}

export async function runControlledExperiment(input: ExperimentExecutionInput): Promise<ExperimentRun> {
  const {
    name,
    scenarioId,
    subjectCount,
    durationSeconds,
    randomSeed,
    withLlm,
    rules,
    expectedSeverity,
    scenarioDescription,
    llmService,
  } = input;

  const startIso = new Date().toISOString();
  const rng = createSeededRng(randomSeed);
  const engine = new CardioRuleEngine(rules, { cooldownSeconds: 15, hysteresisPercent: 3 });

  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;

  let totalMessagesExpected = 0;
  let totalMessagesReceived = 0;
  let duplicateMessagesCount = 0;

  const processingLatenciesMs: number[] = [];
  const detectionLatenciesMs: number[] = [];
  let firstAbnormalOnsetSec: number | undefined;

  const llmLatenciesMs: number[] = [];
  let llmValidCount = 0;
  let llmAttempts = 0;

  const baseEpochTimestamp = Date.now();
  const sessionId = crypto.randomUUID();

  for (let sIdx = 0; sIdx < subjectCount; sIdx++) {
    const template = DEFAULT_BASELINES[sIdx % DEFAULT_BASELINES.length];
    const subject: SubjectBaseline = {
      ...template,
      id: `SIM-${String(sIdx + 1).padStart(3, '0')}`,
      deviceId: `DEV-ECG-${String(sIdx + 1).padStart(3, '0')}`,
    };

    let subjectOnsetSec: number | null = null;
    let subjectFirstDetectedSec: number | null = null;
    let llmEvaluatedForSubject = false;

    for (let sec = 0; sec < durationSeconds; sec++) {
      totalMessagesExpected++;
      const epoch = generateScenarioEpoch(scenarioId, sec, subject, rng);

      if (epoch.packetDropped) {
        continue;
      }
      totalMessagesReceived++;
      if (epoch.isDuplicate) {
        duplicateMessagesCount++;
      }

      if (epoch.isGroundTruthAbnormal && subjectOnsetSec === null) {
        subjectOnsetSec = sec;
        if (firstAbnormalOnsetSec === undefined) {
          firstAbnormalOnsetSec = sec;
        }
      }

      const tStart = performance.now();
      const evalResult = engine.evaluate(
        subject.id,
        epoch.vitals,
        epoch.signalFeatures,
        baseEpochTimestamp + sec * 1000
      );
      const elapsedMs = performance.now() - tStart;
      processingLatenciesMs.push(elapsedMs);

      const predictedAbnormal = evalResult.severity !== 'NORMAL';

      if (predictedAbnormal && subjectOnsetSec !== null && subjectFirstDetectedSec === null) {
        subjectFirstDetectedSec = sec;
        detectionLatenciesMs.push((subjectFirstDetectedSec - subjectOnsetSec) * 1000 + elapsedMs);
      }

      if (epoch.isGroundTruthAbnormal && predictedAbnormal) tp++;
      else if (!epoch.isGroundTruthAbnormal && predictedAbnormal) fp++;
      else if (!epoch.isGroundTruthAbnormal && !predictedAbnormal) tn++;
      else fn++;

      // Optionally benchmark LLM inference on the first emitted alert per subject
      if (withLlm && llmService && !llmEvaluatedForSubject && predictedAbnormal && evalResult.shouldEmitAlert) {
        llmEvaluatedForSubject = true;
        llmAttempts++;
        const alertSample: AlertRecord = {
          id: crypto.randomUUID(),
          subjectId: subject.id,
          deviceId: subject.deviceId,
          sessionId,
          severity: evalResult.severity,
          ruleVersion: '1.0.0',
          triggeredRules: evalResult.triggeredRules,
          summary: evalResult.observations.join(' '),
          vitalsSnapshot: epoch.vitals,
          acknowledged: false,
          createdAt: new Date(baseEpochTimestamp + sec * 1000).toISOString(),
        };
        const { audit } = await llmService.explainAlert(alertSample);
        llmLatenciesMs.push(audit.latencyMs);
        if (audit.validationStatus === 'VALID' || audit.validationStatus === 'FALLBACK_GENERATED') {
          llmValidCount++;
        }
      }
    }
  }

  // Compute precision, recall, F1
  let precision = 1.0;
  let recall = 1.0;
  let f1Score = 1.0;

  if (tp + fp > 0) {
    precision = tp / (tp + fp);
  } else if (tp === 0 && fp === 0 && fn === 0) {
    // Pure normal scenario with zero false positives -> perfect specificity
    precision = 1.0;
  } else {
    precision = 0.0;
  }

  if (tp + fn > 0) {
    recall = tp / (tp + fn);
  } else if (tp === 0 && fn === 0 && fp === 0) {
    recall = 1.0;
  } else {
    recall = 0.0;
  }

  if (precision + recall > 0) {
    f1Score = (2 * precision * recall) / (precision + recall);
  } else {
    f1Score = 0.0;
  }

  // Latency statistics
  const sortedLatencies = [...processingLatenciesMs].sort((a, b) => a - b);
  const avgProcLatency =
    sortedLatencies.length > 0
      ? sortedLatencies.reduce((sum, v) => sum + v, 0) / sortedLatencies.length
      : 0;
  const p95Index = Math.min(
    sortedLatencies.length - 1,
    Math.max(0, Math.floor(sortedLatencies.length * 0.95))
  );
  const p95ProcLatency = sortedLatencies.length > 0 ? sortedLatencies[p95Index] : 0;

  const avgDetectionLatency =
    detectionLatenciesMs.length > 0
      ? Math.round(
          detectionLatenciesMs.reduce((sum, v) => sum + v, 0) / detectionLatenciesMs.length
        )
      : null;

  const packetLossRate =
    totalMessagesExpected > 0
      ? Number(((totalMessagesExpected - totalMessagesReceived) / totalMessagesExpected).toFixed(4))
      : 0;

  const metrics: ExperimentMetrics = {
    totalMessagesExpected,
    totalMessagesReceived,
    packetLossRate,
    duplicateMessagesCount,
    detectionLatencyMs: avgDetectionLatency,
    averageProcessingLatencyMs: Number(avgProcLatency.toFixed(3)),
    p95ProcessingLatencyMs: Number(p95ProcLatency.toFixed(3)),
    confusionMatrix: {
      truePositive: tp,
      falsePositive: fp,
      trueNegative: tn,
      falseNegative: fn,
    },
    precision: Number(precision.toFixed(4)),
    recall: Number(recall.toFixed(4)),
    f1Score: Number(f1Score.toFixed(4)),
    llmAverageLatencyMs:
      withLlm && llmLatenciesMs.length > 0
        ? Math.round(llmLatenciesMs.reduce((s, v) => s + v, 0) / llmLatenciesMs.length)
        : undefined,
    llmJsonValidationSuccessRate:
      withLlm && llmAttempts > 0 ? Number((llmValidCount / llmAttempts).toFixed(4)) : undefined,
  };

  return {
    id: crypto.randomUUID(),
    name,
    scenarioId,
    subjectCount,
    durationSeconds,
    randomSeed,
    withLlm,
    ruleVersion: '1.0.0',
    status: 'COMPLETED',
    startTime: startIso,
    endTime: new Date().toISOString(),
    groundTruth: {
      expectedSeverity,
      abnormalOnsetSeconds: firstAbnormalOnsetSec,
      description: scenarioDescription,
    },
    metrics,
  };
}
