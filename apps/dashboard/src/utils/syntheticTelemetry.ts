// Synthetic IoMT Telemetry Engine for Cardio-EWS
// Mathematical continuous 250 Hz Lead I ECG generator & physiological scenario state machine

export interface SyntheticVitals {
  heartRate: number;
  spO2: number;
  respiratoryRate: number;
  systolicBp: number;
  diastolicBp: number;
  bodyTemperature: number;
  signalQuality: 'good' | 'fair' | 'poor' | 'unreliable';
  deviceStatus: 'ONLINE' | 'OFFLINE';
}

export interface ScenarioMeta {
  id: string;
  name: string;
  description: string;
  groundTruth: string;
  category: string;
}

export const SCENARIOS_CATALOG: ScenarioMeta[] = [
  {
    id: 'SC01_NORMAL',
    name: 'SC01. Fisiologis Normal (Baseline)',
    description: 'Parameter hemodinamik dan elektrokardiogram stabil dalam batas normal (HR ~75, SpO2 ~98%, BP 120/80).',
    groundTruth: 'NORMAL',
    category: 'Baseline',
  },
  {
    id: 'SC02_TACHYCARDIA',
    name: 'SC02. Takikardia Sinus (>100 bpm)',
    description: 'Peningkatan denyut jantung bertahap hingga 125 bpm tanpa gangguan saturasi oksigen perifer.',
    groundTruth: 'WARNING',
    category: 'Rhythm',
  },
  {
    id: 'SC03_BRADYCARDIA',
    name: 'SC03. Bradikardia Simtomatik (<50 bpm)',
    description: 'Penurunan denyut jantung di bawah batas aman klinis hingga 44 bpm dengan penurunan perfusi.',
    groundTruth: 'WARNING',
    category: 'Rhythm',
  },
  {
    id: 'SC04_TACHYCARDIA_DESATURATION',
    name: 'SC04. Takikardia dengan Desaturasi (KRITIS)',
    description: 'Kombinasi takikardia (>120 bpm) disertai desaturasi oksigen perifer akut (<90%), indikasi dekompensasi.',
    groundTruth: 'CRITICAL',
    category: 'Crisis',
  },
  {
    id: 'SC05_IRREGULAR_RHYTHM',
    name: 'SC05. Aritmia Ritmik / Interval RR Acak',
    description: 'Variabilitas interval R-R tinggi (+/- 35%) menyimulasikan fibrilasi atrium atau denyut prematur ektopik.',
    groundTruth: 'WARNING',
    category: 'Rhythm',
  },
  {
    id: 'SC06_HYPOTENSION_TACHYPNEA',
    name: 'SC06. Hipotensi Akut dengan Takipnea',
    description: 'Tekanan darah sistolik turun drastis (<90 mmHg) disertai frekuensi napas cepat (>26 rpm) indikasi syok.',
    groundTruth: 'WARNING',
    category: 'Hemodynamic',
  },
  {
    id: 'SC07_POOR_ECG_QUALITY',
    name: 'SC07. Bising Gerak / Elektroda Lepas',
    description: 'Bising elektromiogram tinggi, baseline wander parah, dan penurunan SQI (<0.50) memicu status DATA_UNRELIABLE.',
    groundTruth: 'DATA_UNRELIABLE',
    category: 'Signal Quality',
  },
  {
    id: 'SC08_NETWORK_DISTURBANCE',
    name: 'SC08. Gangguan Jaringan IoMT / Latensi',
    description: 'Simulasi packet jitter, latensi transmisi MQTT, dan status perangkat sementara terputus.',
    groundTruth: 'WARNING',
    category: 'Network',
  },
  {
    id: 'SC09_PROGRESSIVE_DETERIORATION',
    name: 'SC09. Perburukan Klinis Progresif',
    description: 'Deteriorasi bertahap dari kondisi fisiologis normal menuju kolaps dekompensasi kardiorespirasi kritis.',
    groundTruth: 'CRITICAL',
    category: 'Crisis',
  },
  {
    id: 'SC10_RECOVERY',
    name: 'SC10. Pemulihan Klinis Pasca Intervensi',
    description: 'Parameter abnormal berangsur-angsur kembali stabil ke rentang batas normal pasca tindakan medis.',
    groundTruth: 'NORMAL',
    category: 'Recovery',
  },
];

export const VIRTUAL_SUBJECTS_CATALOG = [
  {
    id: 'SIM-001',
    name: 'Bpk. Hendra Sudrajat',
    age: 58,
    gender: 'Laki-laki',
    room: 'Bangsal Non-ICU · Pemulihan 01',
    diagnosis: 'Pasca Angioplasti Koroner & Hipertensi Derajat II',
    baselineHr: 74,
    baselineBp: '124/82',
    baselineSpo2: 98,
    deviceId: 'DEV-ECG-001',
    attendingPhysician: 'dr. H. Prasetyo, Sp.JP(K)',
    admissionDate: '2026-11-20',
  },
  {
    id: 'SIM-002',
    name: 'Ibu Ratna Wulandari',
    age: 64,
    gender: 'Perempuan',
    room: 'Bangsal Non-ICU · Pemulihan 02',
    diagnosis: 'Pemulihan NSTEMI & Dislipidemia',
    baselineHr: 68,
    baselineBp: '130/86',
    baselineSpo2: 97,
    deviceId: 'DEV-ECG-002',
    attendingPhysician: 'dr. Anisa Putri, Sp.JP',
    admissionDate: '2026-11-21',
  },
  {
    id: 'SIM-003',
    name: 'Bpk. Ahmad Fauzi',
    age: 52,
    gender: 'Laki-laki',
    room: 'Home Care IoMT (Pasca-Rawat)',
    diagnosis: 'Fibrilasi Atrium Paroksismal & Gagal Jantung NYHA II',
    baselineHr: 82,
    baselineBp: '118/76',
    baselineSpo2: 96,
    deviceId: 'DEV-ECG-003',
    attendingPhysician: 'dr. H. Prasetyo, Sp.JP(K)',
    admissionDate: '2026-11-21',
  },
  {
    id: 'SIM-004',
    name: 'Ibu Maria Deborah',
    age: 49,
    gender: 'Perempuan',
    room: 'Home Care IoMT (Rawat Jalan)',
    diagnosis: 'Kardiomiopati Dilatasi & Hipotensi Ortostatik',
    baselineHr: 78,
    baselineBp: '105/70',
    baselineSpo2: 98,
    deviceId: 'DEV-ECG-004',
    attendingPhysician: 'dr. Anisa Putri, Sp.JP',
    admissionDate: '2026-11-22',
  },
  {
    id: 'SIM-005',
    name: 'Bpk. Bambang Trihatmono',
    age: 61,
    gender: 'Laki-laki',
    room: 'Bangsal Non-ICU · Pemulihan 03',
    diagnosis: 'Pemulihan Bedah Bypass Koroner (CABG Hari ke-3)',
    baselineHr: 72,
    baselineBp: '122/80',
    baselineSpo2: 99,
    deviceId: 'DEV-ECG-005',
    attendingPhysician: 'dr. Budi Santoso, Sp.BTKV',
    admissionDate: '2026-11-22',
  },
];

export const CONNECTED_DEVICES_CATALOG = [
  {
    id: 'DEV-ECG-001',
    name: 'BioPatch Lead I Wireless Patch A1',
    subjectId: 'SIM-001',
    status: 'ONLINE',
    battery: 95,
    samplingRate: 250,
    mqttTopic: 'cardio/telemetry/SIM-001',
    firmware: 'v1.4.2-iomt',
    leadStatus: 'ATTACHED',
    rssi: -56,
    lastHeartbeat: new Date().toISOString(),
  },
  {
    id: 'DEV-ECG-002',
    name: 'BioPatch Lead I Wireless Patch A2',
    subjectId: 'SIM-002',
    status: 'ONLINE',
    battery: 89,
    samplingRate: 250,
    mqttTopic: 'cardio/telemetry/SIM-002',
    firmware: 'v1.4.2-iomt',
    leadStatus: 'ATTACHED',
    rssi: -62,
    lastHeartbeat: new Date().toISOString(),
  },
  {
    id: 'DEV-ECG-003',
    name: 'BioPatch Lead I Wireless Patch B1',
    subjectId: 'SIM-003',
    status: 'ONLINE',
    battery: 92,
    samplingRate: 250,
    mqttTopic: 'cardio/telemetry/SIM-003',
    firmware: 'v1.4.2-iomt',
    leadStatus: 'ATTACHED',
    rssi: -58,
    lastHeartbeat: new Date().toISOString(),
  },
  {
    id: 'DEV-ECG-004',
    name: 'BioPatch Lead I Wireless Patch B2',
    subjectId: 'SIM-004',
    status: 'ONLINE',
    battery: 78,
    samplingRate: 250,
    mqttTopic: 'cardio/telemetry/SIM-004',
    firmware: 'v1.4.2-iomt',
    leadStatus: 'ATTACHED',
    rssi: -67,
    lastHeartbeat: new Date().toISOString(),
  },
  {
    id: 'DEV-ECG-005',
    name: 'BioPatch Lead I Wireless Patch C1',
    subjectId: 'SIM-005',
    status: 'ONLINE',
    battery: 84,
    samplingRate: 250,
    mqttTopic: 'cardio/telemetry/SIM-005',
    firmware: 'v1.4.2-iomt',
    leadStatus: 'ATTACHED',
    rssi: -59,
    lastHeartbeat: new Date().toISOString(),
  },
];

/**
 * Generates instantaneous vital signs matching the requested clinical scenario
 */
export function getScenarioVitals(scenarioId: string, tick: number = 0): SyntheticVitals {
  const noise = (Math.sin(tick * 0.2) + Math.cos(tick * 0.15)) * 0.5;

  switch (scenarioId) {
    case 'SC02_TACHYCARDIA':
      return {
        heartRate: Math.round(124 + noise * 3),
        spO2: Math.round(97 + noise),
        respiratoryRate: Math.round(19 + noise),
        systolicBp: Math.round(128 + noise * 2),
        diastolicBp: Math.round(84 + noise),
        bodyTemperature: 37.1,
        signalQuality: 'good',
        deviceStatus: 'ONLINE',
      };

    case 'SC03_BRADYCARDIA':
      return {
        heartRate: Math.round(44 + noise * 2),
        spO2: Math.round(96 + noise),
        respiratoryRate: Math.round(12 + noise),
        systolicBp: Math.round(106 + noise * 2),
        diastolicBp: Math.round(68 + noise),
        bodyTemperature: 36.5,
        signalQuality: 'good',
        deviceStatus: 'ONLINE',
      };

    case 'SC04_TACHYCARDIA_DESATURATION':
      return {
        heartRate: Math.round(132 + noise * 4),
        spO2: Math.round(88 + noise * 1.5),
        respiratoryRate: Math.round(28 + noise * 2),
        systolicBp: Math.round(136 + noise * 3),
        diastolicBp: Math.round(90 + noise * 2),
        bodyTemperature: 37.4,
        signalQuality: 'good',
        deviceStatus: 'ONLINE',
      };

    case 'SC05_IRREGULAR_RHYTHM':
      return {
        heartRate: Math.round(84 + (Math.sin(tick * 0.8) * 18)),
        spO2: Math.round(96 + noise),
        respiratoryRate: Math.round(17 + noise),
        systolicBp: Math.round(118 + noise * 4),
        diastolicBp: Math.round(78 + noise * 2),
        bodyTemperature: 36.9,
        signalQuality: 'fair',
        deviceStatus: 'ONLINE',
      };

    case 'SC06_HYPOTENSION_TACHYPNEA':
      return {
        heartRate: Math.round(108 + noise * 3),
        spO2: Math.round(94 + noise),
        respiratoryRate: Math.round(26 + noise * 1.5),
        systolicBp: Math.round(84 + noise * 2),
        diastolicBp: Math.round(52 + noise),
        bodyTemperature: 36.7,
        signalQuality: 'good',
        deviceStatus: 'ONLINE',
      };

    case 'SC07_POOR_ECG_QUALITY':
      return {
        heartRate: Math.round(76 + noise * 4),
        spO2: Math.round(93 + noise * 2),
        respiratoryRate: 16,
        systolicBp: 118,
        diastolicBp: 78,
        bodyTemperature: 36.8,
        signalQuality: 'unreliable',
        deviceStatus: 'ONLINE',
      };

    case 'SC08_NETWORK_DISTURBANCE':
      return {
        heartRate: Math.round(75 + noise * 2),
        spO2: Math.round(98 + noise),
        respiratoryRate: 16,
        systolicBp: 120,
        diastolicBp: 80,
        bodyTemperature: 36.8,
        signalQuality: 'poor',
        deviceStatus: tick % 8 === 0 ? 'OFFLINE' : 'ONLINE',
      };

    case 'SC09_PROGRESSIVE_DETERIORATION':
      return {
        heartRate: Math.round(138 + noise * 4),
        spO2: Math.round(86 + noise * 1.5),
        respiratoryRate: Math.round(30 + noise * 2),
        systolicBp: Math.round(82 + noise * 2),
        diastolicBp: Math.round(50 + noise),
        bodyTemperature: 37.6,
        signalQuality: 'good',
        deviceStatus: 'ONLINE',
      };

    case 'SC10_RECOVERY':
    case 'SC01_NORMAL':
    default:
      return {
        heartRate: Math.round(74 + noise * 2),
        spO2: Math.round(98 + noise * 0.5),
        respiratoryRate: Math.round(16 + noise * 0.5),
        systolicBp: Math.round(120 + noise),
        diastolicBp: Math.round(80 + noise),
        bodyTemperature: 36.8,
        signalQuality: 'good',
        deviceStatus: 'ONLINE',
      };
  }
}

/**
 * Continuous Lead I synthetic ECG generator (250 Hz sampling rate)
 * Uses analytical Gaussian sum of P, Q, R, S, T waves + respiratory baseline wander
 */
export class SyntheticEcgGenerator {
  private phase: number = 0; // 0 to 1 representing one cardiac cycle
  private samplingRate: number = 250; // Hz
  private lastRPeakTime: number = 0;
  public onRPeak?: () => void;

  /**
   * Generates `count` samples of Lead I continuous ECG at `samplingRate` (250 Hz)
   */
  public generateSamples(count: number, heartRate: number, scenarioId: string): number[] {
    const samples: number[] = [];
    const isPoorQuality = scenarioId === 'SC07_POOR_ECG_QUALITY';
    const isIrregular = scenarioId === 'SC05_IRREGULAR_RHYTHM';

    // RR interval duration in seconds
    let hr = Math.max(30, Math.min(220, heartRate));
    if (isIrregular) {
      // Dynamic arrhythmia flutter
      hr += (Math.sin(this.phase * Math.PI * 4) * 20);
    }
    const rrIntervalSec = 60.0 / hr;
    const phaseIncrement = 1.0 / (rrIntervalSec * this.samplingRate);

    for (let i = 0; i < count; i++) {
      this.phase += phaseIncrement;
      if (this.phase >= 1.0) {
        this.phase -= 1.0;
        this.lastRPeakTime = Date.now();
        if (this.onRPeak) {
          this.onRPeak();
        }
      }

      // Compute P-Q-R-S-T component amplitudes using Gaussian waveforms
      const p = this.phase;
      let val = 0;

      // Baseline wander (0.2 Hz respiratory variation ~0.08 mV)
      val += Math.sin(Date.now() * 0.0012) * 0.06;

      // P wave: center at 0.16, width 0.035, amp 0.16 mV
      const pDiff = p - 0.16;
      val += 0.16 * Math.exp(-((pDiff * pDiff) / (2 * 0.035 * 0.035)));

      // Q wave: center at 0.28, width 0.012, amp -0.15 mV
      const qDiff = p - 0.28;
      val -= 0.15 * Math.exp(-((qDiff * qDiff) / (2 * 0.012 * 0.012)));

      // R peak: center at 0.32, width 0.014, amp 1.25 mV (sharp spike)
      const rDiff = p - 0.32;
      val += 1.30 * Math.exp(-((rDiff * rDiff) / (2 * 0.014 * 0.014)));

      // S wave: center at 0.36, width 0.016, amp -0.28 mV
      const sDiff = p - 0.36;
      val -= 0.28 * Math.exp(-((sDiff * sDiff) / (2 * 0.016 * 0.016)));

      // T wave: center at 0.58, width 0.07, amp 0.28 mV
      const tDiff = p - 0.58;
      val += 0.28 * Math.exp(-((tDiff * tDiff) / (2 * 0.07 * 0.07)));

      // Noise & Artifact handling
      if (isPoorQuality) {
        // High muscle jitter (EMG) + severe 50Hz/60Hz hum + baseline swing
        val += (Math.random() - 0.5) * 0.45;
        val += Math.sin(p * Math.PI * 30) * 0.35;
      } else {
        // High-fidelity background physiological noise (< 0.02 mV)
        val += (Math.random() - 0.5) * 0.025;
      }

      samples.push(Number(val.toFixed(4)));
    }

    return samples;
  }
}
