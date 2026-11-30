import { Pool } from 'pg';
import {
  AlertRecord,
  DeviceConnectionStatus,
  EcgSegmentPayload,
  ExperimentRun,
  LlmAuditRecord,
  RuleDefinition,
  ScenarioId,
  SignalFeatures,
  SimulationSession,
  SubjectId,
  UserProfile,
  VitalSignsPayload,
} from '@cardio-ews/shared-types';
import * as crypto from 'crypto';
import * as bcrypt from 'bcryptjs';

export interface SubjectRecord {
  id: string;
  name: string;
  age: number;
  gender: string;
  baselineHr: number;
  baselineSbp: number;
  baselineDbp: number;
  baselineSpo2: number;
  baselineRr: number;
  baselineTemp: number;
  status: string;
  createdAt: string;
}

export interface DeviceRecord {
  id: string;
  name: string;
  deviceType: string;
  assignedSubjectId: string | null;
  status: 'ONLINE' | 'OFFLINE' | 'DEGRADED';
  batteryLevel: number;
  lastSeenAt: string;
}

export interface VitalRecordRow {
  id: string;
  messageId: string;
  sessionId: string;
  subjectId: string;
  deviceId: string;
  sequenceNumber: number;
  reading: VitalSignsPayload;
  timestamp: string;
}

export interface EcgSegmentRow {
  id: string;
  messageId: string;
  sessionId: string;
  subjectId: string;
  deviceId: string;
  sequenceNumber: number;
  payload: EcgSegmentPayload;
  timestamp: string;
}

export interface AuditLogRow {
  id: string;
  userId?: string;
  username?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
}

class CardioDatabase {
  private pool: Pool | null = null;
  private isPostgresConnected: boolean = false;

  // In-Memory Fallback Store (active when PostgreSQL server is offline)
  private memorySubjects: Map<string, SubjectRecord> = new Map();
  private memoryDevices: Map<string, DeviceRecord> = new Map();
  private memorySessions: Map<string, SimulationSession> = new Map();
  private memoryVitals: VitalRecordRow[] = [];
  private memoryEcgSegments: EcgSegmentRow[] = [];
  private memoryAlerts: AlertRecord[] = [];
  private memoryExperiments: Map<string, ExperimentRun> = new Map();
  private memoryUsers: Map<string, { user: UserProfile; passwordHash: string }> = new Map();
  private memoryAuditLogs: AuditLogRow[] = [];
  private memoryRuleVersions: Map<string, RuleDefinition[]> = new Map();
  private memoryLlmAudits: LlmAuditRecord[] = [];
  private memorySignalFeatures: Map<string, SignalFeatures> = new Map();

  constructor() {
    this.seedInMemoryDefaults();
    this.initPostgres();
  }

  private seedInMemoryDefaults() {
    // Verified Bcrypt Hashes ($2b$10$)
    // Admin: CardioAdmin2026!
    // Researcher: Researcher2026!
    // Viewer: Viewer2026!
    this.memoryUsers.set('admin', {
      user: {
        id: '11111111-1111-1111-1111-111111111111',
        username: 'admin',
        email: 'admin@cardio-ews.local',
        role: 'ADMIN',
        createdAt: new Date().toISOString(),
      },
      passwordHash: '$2b$10$u4UoMa4RI/d69Pn4TRvrgexvpHhS41IAx5oUoJu2TjM2kgpr4jSli',
    });
    this.memoryUsers.set('researcher', {
      user: {
        id: '22222222-2222-2222-2222-222222222222',
        username: 'researcher',
        email: 'researcher@cardio-ews.local',
        role: 'RESEARCHER',
        createdAt: new Date().toISOString(),
      },
      passwordHash: '$2b$10$pYwoILkxE2MZuxxj1P6ldu/qP3N8R6EhVxC5K9S9yqfH8xE3Jo4Lu',
    });
    this.memoryUsers.set('viewer', {
      user: {
        id: '33333333-3333-3333-3333-333333333333',
        username: 'viewer',
        email: 'viewer@cardio-ews.local',
        role: 'VIEWER',
        createdAt: new Date().toISOString(),
      },
      passwordHash: '$2b$10$R1TaN3JMOxt/zjW0dDMMGeQV4qoeGSgvQ3zB/yqINX5.23Cy69Zly',
    });

    // Seed Subjects
    const initialSubjects: SubjectRecord[] = [
      {
        id: 'SIM-001',
        name: 'Subjek Virtual 001 (Dewasa Muda)',
        age: 28,
        gender: 'L',
        baselineHr: 72,
        baselineSbp: 120,
        baselineDbp: 80,
        baselineSpo2: 98,
        baselineRr: 16,
        baselineTemp: 36.6,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'SIM-002',
        name: 'Subjek Virtual 002 (Dewasa Risiko Kardiovaskular)',
        age: 54,
        gender: 'P',
        baselineHr: 82,
        baselineSbp: 138,
        baselineDbp: 88,
        baselineSpo2: 96,
        baselineRr: 18,
        baselineTemp: 36.8,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'SIM-003',
        name: 'Subjek Virtual 003 (Geriatri Hipotensif)',
        age: 71,
        gender: 'L',
        baselineHr: 65,
        baselineSbp: 95,
        baselineDbp: 62,
        baselineSpo2: 94,
        baselineRr: 20,
        baselineTemp: 36.4,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'SIM-004',
        name: 'Subjek Virtual 004 (Dewasa Takikardia)',
        age: 45,
        gender: 'P',
        baselineHr: 105,
        baselineSbp: 125,
        baselineDbp: 82,
        baselineSpo2: 95,
        baselineRr: 17,
        baselineTemp: 37.1,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'SIM-005',
        name: 'Subjek Virtual 005 (Post-Operatif Kardio)',
        age: 62,
        gender: 'L',
        baselineHr: 78,
        baselineSbp: 115,
        baselineDbp: 75,
        baselineSpo2: 97,
        baselineRr: 15,
        baselineTemp: 36.7,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
      },
    ];
    for (const s of initialSubjects) {
      this.memorySubjects.set(s.id, s);
    }

    // Seed Devices
    const initialDevices: DeviceRecord[] = [
      {
        id: 'DEV-ECG-001',
        name: 'Virtual IoMT ECG Patch #01',
        deviceType: 'IoMT-ECG-1LEAD',
        assignedSubjectId: 'SIM-001',
        status: 'ONLINE',
        batteryLevel: 95,
        lastSeenAt: new Date().toISOString(),
      },
      {
        id: 'DEV-ECG-002',
        name: 'Virtual IoMT ECG Patch #02',
        deviceType: 'IoMT-ECG-1LEAD',
        assignedSubjectId: 'SIM-002',
        status: 'ONLINE',
        batteryLevel: 88,
        lastSeenAt: new Date().toISOString(),
      },
      {
        id: 'DEV-ECG-003',
        name: 'Virtual IoMT ECG Patch #03',
        deviceType: 'IoMT-ECG-1LEAD',
        assignedSubjectId: 'SIM-003',
        status: 'ONLINE',
        batteryLevel: 92,
        lastSeenAt: new Date().toISOString(),
      },
      {
        id: 'DEV-ECG-004',
        name: 'Virtual IoMT ECG Patch #04',
        deviceType: 'IoMT-ECG-1LEAD',
        assignedSubjectId: 'SIM-004',
        status: 'ONLINE',
        batteryLevel: 79,
        lastSeenAt: new Date().toISOString(),
      },
      {
        id: 'DEV-ECG-005',
        name: 'Virtual IoMT ECG Patch #05',
        deviceType: 'IoMT-ECG-1LEAD',
        assignedSubjectId: 'SIM-005',
        status: 'ONLINE',
        batteryLevel: 85,
        lastSeenAt: new Date().toISOString(),
      },
    ];
    for (const d of initialDevices) {
      this.memoryDevices.set(d.id, d);
    }
  }

  private async initPostgres() {
    try {
      const connStr =
        process.env.DATABASE_URL ||
        `postgresql://${process.env.POSTGRES_USER || 'cardio_admin'}:${
          process.env.POSTGRES_PASSWORD || 'cardio_secure_dev_pass_2026'
        }@${process.env.POSTGRES_HOST || 'localhost'}:${process.env.POSTGRES_PORT || 5432}/${
          process.env.POSTGRES_DB || 'cardio_ews'
        }`;

      this.pool = new Pool({
        connectionString: connStr,
        connectionTimeoutMillis: 2000,
      });

      const client = await this.pool.connect();
      client.release();
      this.isPostgresConnected = true;
      console.log('[DB] Connected to PostgreSQL database successfully.');
    } catch {
      this.isPostgresConnected = false;
      console.log('[DB] PostgreSQL server not reachable. Running on in-memory reactive store.');
    }
  }

  public isConnected(): boolean {
    return this.isPostgresConnected;
  }

  // --- Users & Auth ---
  public async getUserByUsername(username: string): Promise<{ user: UserProfile; passwordHash: string } | null> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          'SELECT id, username, email, password_hash as "passwordHash", role, created_at as "createdAt" FROM users WHERE username = $1',
          [username]
        );
        if (res.rows.length > 0) {
          const row = res.rows[0];
          return {
            user: {
              id: row.id,
              username: row.username,
              email: row.email,
              role: row.role,
              createdAt: row.createdAt.toISOString(),
            },
            passwordHash: row.passwordHash,
          };
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL query error on getUserByUsername, using fallback:', err);
      }
    }
    return this.memoryUsers.get(username) || null;
  }

  // --- Subjects ---
  public async getSubjects(): Promise<SubjectRecord[]> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          'SELECT id, name, age, gender, baseline_hr as "baselineHr", baseline_sbp as "baselineSbp", baseline_dbp as "baselineDbp", baseline_spo2 as "baselineSpo2", baseline_rr as "baselineRr", baseline_temp as "baselineTemp", status, created_at as "createdAt" FROM subjects ORDER BY id ASC'
        );
        if (res.rows.length > 0) {
          return res.rows.map((r) => ({
            ...r,
            createdAt: r.createdAt ? r.createdAt.toISOString() : new Date().toISOString(),
          }));
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL query error on getSubjects, using fallback:', err);
      }
    }
    return Array.from(this.memorySubjects.values());
  }

  public async getSubjectById(id: string): Promise<SubjectRecord | null> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          'SELECT id, name, age, gender, baseline_hr as "baselineHr", baseline_sbp as "baselineSbp", baseline_dbp as "baselineDbp", baseline_spo2 as "baselineSpo2", baseline_rr as "baselineRr", baseline_temp as "baselineTemp", status, created_at as "createdAt" FROM subjects WHERE id = $1',
          [id]
        );
        if (res.rows.length > 0) {
          const r = res.rows[0];
          return {
            ...r,
            createdAt: r.createdAt ? r.createdAt.toISOString() : new Date().toISOString(),
          };
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL query error on getSubjectById, using fallback:', err);
      }
    }
    return this.memorySubjects.get(id) || null;
  }

  // --- Devices ---
  public async getDevices(): Promise<DeviceRecord[]> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          'SELECT id, name, device_type as "deviceType", assigned_subject_id as "assignedSubjectId", status, battery_level as "batteryLevel", last_seen_at as "lastSeenAt" FROM devices ORDER BY id ASC'
        );
        if (res.rows.length > 0) {
          return res.rows.map((r) => ({
            ...r,
            lastSeenAt: r.lastSeenAt ? r.lastSeenAt.toISOString() : new Date().toISOString(),
          }));
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL query error on getDevices, using fallback:', err);
      }
    }
    return Array.from(this.memoryDevices.values());
  }

  public async getDeviceById(id: string): Promise<DeviceRecord | null> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          'SELECT id, name, device_type as "deviceType", assigned_subject_id as "assignedSubjectId", status, battery_level as "batteryLevel", last_seen_at as "lastSeenAt" FROM devices WHERE id = $1',
          [id]
        );
        if (res.rows.length > 0) {
          const r = res.rows[0];
          return {
            ...r,
            lastSeenAt: r.lastSeenAt ? r.lastSeenAt.toISOString() : new Date().toISOString(),
          };
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL query error on getDeviceById, using fallback:', err);
      }
    }
    return this.memoryDevices.get(id) || null;
  }

  public async updateDeviceStatus(id: string, status: 'ONLINE' | 'OFFLINE' | 'DEGRADED'): Promise<void> {
    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query('UPDATE devices SET status = $1, last_seen_at = CURRENT_TIMESTAMP WHERE id = $2', [
          status,
          id,
        ]);
      } catch (err) {
        console.warn('[DB] PostgreSQL update error on updateDeviceStatus:', err);
      }
    }
    const dev = this.memoryDevices.get(id);
    if (dev) {
      dev.status = status;
      dev.lastSeenAt = new Date().toISOString();
    }
  }

  // --- Telemetry Ingestion ---
  public async insertVitals(row: VitalRecordRow): Promise<void> {
    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query(
          `INSERT INTO vital_readings (
            id, message_id, simulation_session_id, subject_id, device_id, sequence_number,
            heart_rate, spo2, respiratory_rate, systolic_bp, diastolic_bp, body_temperature,
            signal_quality, device_status, timestamp
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
          ON CONFLICT ON CONSTRAINT uq_vital_seq DO NOTHING`,
          [
            row.id,
            row.messageId,
            row.sessionId,
            row.subjectId,
            row.deviceId,
            row.sequenceNumber,
            row.reading.heartRate,
            row.reading.spO2,
            row.reading.respiratoryRate,
            row.reading.systolicBp,
            row.reading.diastolicBp,
            row.reading.bodyTemperature,
            row.reading.signalQuality,
            row.reading.deviceStatus,
            row.timestamp,
          ]
        );
      } catch (err) {
        console.warn('[DB] PostgreSQL insert error on insertVitals:', err);
      }
    }

    // In-memory sliding buffer sync
    const exists = this.memoryVitals.some(
      (v) => v.messageId === row.messageId || (v.deviceId === row.deviceId && v.sequenceNumber === row.sequenceNumber)
    );
    if (!exists) {
      this.memoryVitals.push(row);
      if (this.memoryVitals.length > 2000) {
        this.memoryVitals.shift();
      }
    }
  }

  public async getLatestVitals(subjectId: string, limit = 50): Promise<VitalRecordRow[]> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          `SELECT id, message_id as "messageId", simulation_session_id as "sessionId", subject_id as "subjectId",
                  device_id as "deviceId", sequence_number as "sequenceNumber",
                  heart_rate, spo2, respiratory_rate, systolic_bp, diastolic_bp, body_temperature,
                  signal_quality, device_status, timestamp
           FROM vital_readings WHERE subject_id = $1 ORDER BY timestamp DESC LIMIT $2`,
          [subjectId, limit]
        );
        if (res.rows.length > 0) {
          return res.rows.map((r) => ({
            id: r.id,
            messageId: r.messageId,
            sessionId: r.sessionId,
            subjectId: r.subjectId,
            deviceId: r.deviceId,
            sequenceNumber: Number(r.sequenceNumber),
            reading: {
              heartRate: r.heart_rate,
              spO2: r.spo2,
              respiratoryRate: r.respiratory_rate,
              systolicBp: r.systolic_bp,
              diastolicBp: r.diastolic_bp,
              bodyTemperature: Number(r.body_temperature),
              signalQuality: r.signal_quality,
              deviceStatus: r.device_status,
            },
            timestamp: r.timestamp.toISOString(),
          }));
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL query error on getLatestVitals, using fallback:', err);
      }
    }
    return this.memoryVitals.filter((v) => v.subjectId === subjectId).slice(-limit);
  }

  public async insertEcgSegment(row: EcgSegmentRow): Promise<void> {
    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query(
          `INSERT INTO ecg_segments (
            id, message_id, simulation_session_id, subject_id, device_id, sequence_number,
            sampling_rate, amplitude_unit, sample_count, duration_seconds, lead_status,
            signal_quality, samples_data, timestamp
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
          ON CONFLICT ON CONSTRAINT uq_ecg_seq DO NOTHING`,
          [
            row.id,
            row.messageId,
            row.sessionId,
            row.subjectId,
            row.deviceId,
            row.sequenceNumber,
            row.payload.samplingRate,
            row.payload.amplitudeUnit,
            row.payload.sampleCount,
            row.payload.durationSeconds,
            row.payload.leadStatus,
            row.payload.signalQuality,
            JSON.stringify(row.payload.samples),
            row.timestamp,
          ]
        );
      } catch (err) {
        console.warn('[DB] PostgreSQL insert error on insertEcgSegment:', err);
      }
    }

    const exists = this.memoryEcgSegments.some(
      (e) => e.messageId === row.messageId || (e.deviceId === row.deviceId && e.sequenceNumber === row.sequenceNumber)
    );
    if (!exists) {
      this.memoryEcgSegments.push(row);
      if (this.memoryEcgSegments.length > 500) {
        this.memoryEcgSegments.shift();
      }
    }
  }

  public async getLatestEcgSegments(subjectId: string, limit = 5): Promise<EcgSegmentRow[]> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          `SELECT id, message_id as "messageId", simulation_session_id as "sessionId", subject_id as "subjectId",
                  device_id as "deviceId", sequence_number as "sequenceNumber",
                  sampling_rate, amplitude_unit, sample_count, duration_seconds, lead_status,
                  signal_quality, samples_data, timestamp
           FROM ecg_segments WHERE subject_id = $1 ORDER BY timestamp DESC LIMIT $2`,
          [subjectId, limit]
        );
        if (res.rows.length > 0) {
          return res.rows.map((r) => ({
            id: r.id,
            messageId: r.messageId,
            sessionId: r.sessionId,
            subjectId: r.subjectId,
            deviceId: r.deviceId,
            sequenceNumber: Number(r.sequenceNumber),
            payload: {
              samplingRate: r.sampling_rate,
              amplitudeUnit: r.amplitude_unit,
              sampleCount: r.sample_count,
              samples: typeof r.samples_data === 'string' ? JSON.parse(r.samples_data) : r.samples_data,
              leadStatus: r.lead_status,
              signalQuality: r.signal_quality,
              durationSeconds: Number(r.duration_seconds),
            },
            timestamp: r.timestamp.toISOString(),
          }));
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL query error on getLatestEcgSegments, using fallback:', err);
      }
    }
    return this.memoryEcgSegments.filter((e) => e.subjectId === subjectId).slice(-limit);
  }

  // --- Simulation Sessions ---
  public async createSimulationSession(session: SimulationSession): Promise<void> {
    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query(
          `INSERT INTO simulation_sessions (
            id, subject_id, device_id, scenario_id, status, speed, noise_level,
            network_delay_ms, packet_loss_rate, duplicate_rate, random_seed, start_time
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
          [
            session.id,
            session.subjectId,
            session.deviceId,
            session.scenarioId,
            session.status,
            session.config.speed,
            session.config.noiseLevel,
            session.config.networkDelayMs,
            session.config.packetLossRate,
            session.config.duplicateRate,
            session.config.randomSeed,
            session.startTime,
          ]
        );
      } catch (err) {
        console.warn('[DB] PostgreSQL insert error on createSimulationSession:', err);
      }
    }
    this.memorySessions.set(session.id, session);
  }

  public async updateSimulationSession(session: SimulationSession): Promise<void> {
    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query('UPDATE simulation_sessions SET status = $1, end_time = $2 WHERE id = $3', [
          session.status,
          session.endTime || null,
          session.id,
        ]);
      } catch (err) {
        console.warn('[DB] PostgreSQL update error on updateSimulationSession:', err);
      }
    }
    this.memorySessions.set(session.id, session);
  }

  public async getSimulationSessions(): Promise<SimulationSession[]> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          `SELECT id, subject_id as "subjectId", device_id as "deviceId", scenario_id as "scenarioId",
                  status, speed, noise_level as "noiseLevel", network_delay_ms as "networkDelayMs",
                  packet_loss_rate as "packetLossRate", duplicate_rate as "duplicateRate",
                  random_seed as "randomSeed", start_time as "startTime", end_time as "endTime"
           FROM simulation_sessions ORDER BY start_time DESC`
        );
        if (res.rows.length > 0) {
          return res.rows.map((r) => ({
            id: r.id,
            subjectId: r.subjectId,
            deviceId: r.deviceId,
            scenarioId: r.scenarioId,
            status: r.status,
            config: {
              speed: Number(r.speed),
              noiseLevel: Number(r.noiseLevel),
              networkDelayMs: Number(r.networkDelayMs),
              packetLossRate: Number(r.packetLossRate),
              duplicateRate: Number(r.duplicateRate),
              randomSeed: Number(r.randomSeed),
            },
            startTime: r.startTime.toISOString(),
            endTime: r.endTime ? r.endTime.toISOString() : undefined,
            totalVitalsSent: 0,
            totalEcgSegmentsSent: 0,
          }));
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL query error on getSimulationSessions, using fallback:', err);
      }
    }
    return Array.from(this.memorySessions.values());
  }

  public async getActiveSessionForSubject(subjectId: string): Promise<SimulationSession | null> {
    for (const session of this.memorySessions.values()) {
      if (session.subjectId === subjectId && session.status === 'RUNNING') {
        return session;
      }
    }
    return null;
  }

  // --- Alerts ---
  public async insertAlert(alert: AlertRecord): Promise<void> {
    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query(
          `INSERT INTO alerts (
            id, subject_id, device_id, simulation_session_id, severity, rule_version,
            triggered_rules, summary, vitals_snapshot, acknowledged, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [
            alert.id,
            alert.subjectId,
            alert.deviceId,
            alert.sessionId,
            alert.severity,
            alert.ruleVersion,
            JSON.stringify(alert.triggeredRules),
            alert.summary,
            JSON.stringify(alert.vitalsSnapshot),
            alert.acknowledged,
            alert.createdAt,
          ]
        );
      } catch (err) {
        console.warn('[DB] PostgreSQL insert error on insertAlert:', err);
      }
    }
    this.memoryAlerts.unshift(alert);
    if (this.memoryAlerts.length > 1000) {
      this.memoryAlerts.pop();
    }
  }

  public async getAlerts(filters?: { subjectId?: string; severity?: string; acknowledged?: boolean }): Promise<AlertRecord[]> {
    if (this.isPostgresConnected && this.pool) {
      try {
        let query = `SELECT id, subject_id as "subjectId", device_id as "deviceId", simulation_session_id as "sessionId",
                            severity, rule_version as "ruleVersion", triggered_rules as "triggeredRules", summary,
                            vitals_snapshot as "vitalsSnapshot", acknowledged, acknowledged_by as "acknowledgedBy",
                            acknowledged_at as "acknowledgedAt", note, created_at as "createdAt"
                     FROM alerts WHERE 1=1`;
        const params: any[] = [];
        if (filters?.subjectId) {
          params.push(filters.subjectId);
          query += ` AND subject_id = $${params.length}`;
        }
        if (filters?.severity) {
          params.push(filters.severity);
          query += ` AND severity = $${params.length}`;
        }
        if (filters?.acknowledged !== undefined) {
          params.push(filters.acknowledged);
          query += ` AND acknowledged = $${params.length}`;
        }
        query += ' ORDER BY created_at DESC LIMIT 100';
        const res = await this.pool.query(query, params);
        if (res.rows.length > 0) {
          return res.rows.map((r) => ({
            ...r,
            triggeredRules: typeof r.triggeredRules === 'string' ? JSON.parse(r.triggeredRules) : r.triggeredRules,
            vitalsSnapshot: typeof r.vitalsSnapshot === 'string' ? JSON.parse(r.vitalsSnapshot) : r.vitalsSnapshot,
            createdAt: r.createdAt.toISOString(),
            acknowledgedAt: r.acknowledgedAt ? r.acknowledgedAt.toISOString() : undefined,
          }));
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL query error on getAlerts, using fallback:', err);
      }
    }

    return this.memoryAlerts.filter((a) => {
      if (filters?.subjectId && a.subjectId !== filters.subjectId) return false;
      if (filters?.severity && a.severity !== filters.severity) return false;
      if (filters?.acknowledged !== undefined && a.acknowledged !== filters.acknowledged) return false;
      return true;
    });
  }

  public async getAlertById(id: string): Promise<AlertRecord | null> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          `SELECT id, subject_id as "subjectId", device_id as "deviceId", simulation_session_id as "sessionId",
                  severity, rule_version as "ruleVersion", triggered_rules as "triggeredRules", summary,
                  vitals_snapshot as "vitalsSnapshot", acknowledged, acknowledged_by as "acknowledgedBy",
                  acknowledged_at as "acknowledgedAt", note, created_at as "createdAt"
           FROM alerts WHERE id = $1`,
          [id]
        );
        if (res.rows.length > 0) {
          const r = res.rows[0];
          return {
            ...r,
            triggeredRules: typeof r.triggeredRules === 'string' ? JSON.parse(r.triggeredRules) : r.triggeredRules,
            vitalsSnapshot: typeof r.vitalsSnapshot === 'string' ? JSON.parse(r.vitalsSnapshot) : r.vitalsSnapshot,
            createdAt: r.createdAt.toISOString(),
            acknowledgedAt: r.acknowledgedAt ? r.acknowledgedAt.toISOString() : undefined,
          };
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL query error on getAlertById, using fallback:', err);
      }
    }
    return this.memoryAlerts.find((a) => a.id === id) || null;
  }

  public async acknowledgeAlert(id: string, acknowledgedBy: string, note?: string): Promise<AlertRecord | null> {
    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query(
          'UPDATE alerts SET acknowledged = true, acknowledged_by = $1, acknowledged_at = CURRENT_TIMESTAMP, note = $2 WHERE id = $3',
          [acknowledgedBy, note || null, id]
        );
      } catch (err) {
        console.warn('[DB] PostgreSQL update error on acknowledgeAlert:', err);
      }
    }
    const alert = this.memoryAlerts.find((a) => a.id === id);
    if (alert) {
      alert.acknowledged = true;
      alert.acknowledgedBy = acknowledgedBy;
      alert.acknowledgedAt = new Date().toISOString();
      alert.note = note;
      return alert;
    }
    return null;
  }

  // --- Experiments ---
  public async createExperiment(exp: ExperimentRun): Promise<void> {
    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query(
          `INSERT INTO experiment_runs (
            id, name, scenario_id, subject_count, duration_seconds, random_seed,
            with_llm, rule_version, status, start_time, end_time, ground_truth
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
          [
            exp.id,
            exp.name,
            exp.scenarioId,
            exp.subjectCount,
            exp.durationSeconds,
            exp.randomSeed,
            exp.withLlm,
            exp.ruleVersion,
            exp.status,
            exp.startTime,
            exp.endTime || null,
            JSON.stringify(exp.groundTruth),
          ]
        );
        if (exp.metrics) {
          await this.pool.query(
            `INSERT INTO experiment_results (experiment_id, metrics, summary_report)
             VALUES ($1, $2, $3)`,
            [
              exp.id,
              JSON.stringify(exp.metrics),
              `Scenario ${exp.scenarioId}: F1=${exp.metrics.f1Score}, Precision=${exp.metrics.precision}, Recall=${exp.metrics.recall}`,
            ]
          );
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL insert error on createExperiment:', err);
      }
    }
    this.memoryExperiments.set(exp.id, exp);
  }

  public async updateExperiment(exp: ExperimentRun): Promise<void> {
    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query('UPDATE experiment_runs SET status = $1, end_time = $2 WHERE id = $3', [
          exp.status,
          exp.endTime || null,
          exp.id,
        ]);
      } catch (err) {
        console.warn('[DB] PostgreSQL update error on updateExperiment:', err);
      }
    }
    this.memoryExperiments.set(exp.id, exp);
  }

  public async getExperiments(): Promise<ExperimentRun[]> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          `SELECT r.id, r.name, r.scenario_id as "scenarioId", r.subject_count as "subjectCount",
                  r.duration_seconds as "durationSeconds", r.random_seed as "randomSeed",
                  r.with_llm as "withLlm", r.rule_version as "ruleVersion", r.status,
                  r.start_time as "startTime", r.end_time as "endTime", r.ground_truth as "groundTruth",
                  res.metrics as "metrics"
           FROM experiment_runs r
           LEFT JOIN experiment_results res ON res.experiment_id = r.id
           ORDER BY r.start_time DESC`
        );
        if (res.rows.length > 0) {
          return res.rows.map((r) => ({
            ...r,
            groundTruth: typeof r.groundTruth === 'string' ? JSON.parse(r.groundTruth) : r.groundTruth,
            metrics: r.metrics ? (typeof r.metrics === 'string' ? JSON.parse(r.metrics) : r.metrics) : undefined,
            startTime: r.startTime.toISOString(),
            endTime: r.endTime ? r.endTime.toISOString() : undefined,
          }));
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL query error on getExperiments, using fallback:', err);
      }
    }
    return Array.from(this.memoryExperiments.values()).sort(
      (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
    );
  }

  public async getExperimentById(id: string): Promise<ExperimentRun | null> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          `SELECT r.id, r.name, r.scenario_id as "scenarioId", r.subject_count as "subjectCount",
                  r.duration_seconds as "durationSeconds", r.random_seed as "randomSeed",
                  r.with_llm as "withLlm", r.rule_version as "ruleVersion", r.status,
                  r.start_time as "startTime", r.end_time as "endTime", r.ground_truth as "groundTruth",
                  res.metrics as "metrics"
           FROM experiment_runs r
           LEFT JOIN experiment_results res ON res.experiment_id = r.id
           WHERE r.id = $1`,
          [id]
        );
        if (res.rows.length > 0) {
          const r = res.rows[0];
          return {
            ...r,
            groundTruth: typeof r.groundTruth === 'string' ? JSON.parse(r.groundTruth) : r.groundTruth,
            metrics: r.metrics ? (typeof r.metrics === 'string' ? JSON.parse(r.metrics) : r.metrics) : undefined,
            startTime: r.startTime.toISOString(),
            endTime: r.endTime ? r.endTime.toISOString() : undefined,
          };
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL query error on getExperimentById, using fallback:', err);
      }
    }
    return this.memoryExperiments.get(id) || null;
  }

  // --- Signal Features ---
  public async saveSignalFeatures(subjectId: string, features: SignalFeatures, ecgSegmentId?: string): Promise<void> {
    this.memorySignalFeatures.set(subjectId, features);
    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query(
          `INSERT INTO signal_features (
            ecg_segment_id, subject_id, sampling_rate, r_peak_indices, rr_intervals_ms,
            heart_rate_bpm, rr_mean_ms, rr_std_ms, rmssd_ms, signal_quality, lead_off, valid, warnings, calculated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
          [
            ecgSegmentId || null,
            subjectId,
            features.samplingRate,
            JSON.stringify(features.rPeakIndices),
            JSON.stringify(features.rrIntervalsMs),
            features.heartRateBpm,
            features.rrMeanMs,
            features.rrStdMs,
            features.rmssdMs,
            features.signalQuality,
            features.leadOff,
            features.valid,
            JSON.stringify(features.warnings || []),
            features.calculatedAt,
          ]
        );
      } catch (err) {
        console.warn('[DB] PostgreSQL insert error on saveSignalFeatures:', err);
      }
    }
  }

  public getLatestSignalFeatures(subjectId: string): SignalFeatures | null {
    return this.memorySignalFeatures.get(subjectId) || null;
  }

  // --- LLM Explanation Audits ---
  public async insertLlmAudit(audit: LlmAuditRecord): Promise<void> {
    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query(
          `INSERT INTO llm_explanations (
            id, alert_id, model_name, model_version, prompt_version, input_hash,
            output_json, validation_status, latency_ms, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            audit.id,
            audit.alertId || null,
            audit.modelName,
            audit.modelVersion || null,
            audit.promptVersion,
            audit.inputHash,
            JSON.stringify(audit.outputJson),
            audit.validationStatus,
            audit.latencyMs,
            audit.createdAt,
          ]
        );
      } catch (err) {
        console.warn('[DB] PostgreSQL insert error on insertLlmAudit:', err);
      }
    }
    this.memoryLlmAudits.unshift(audit);
    if (this.memoryLlmAudits.length > 500) {
      this.memoryLlmAudits.pop();
    }
  }

  public async getLlmAudits(limit = 50): Promise<LlmAuditRecord[]> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          `SELECT id, alert_id as "alertId", model_name as "modelName", model_version as "modelVersion",
                  prompt_version as "promptVersion", input_hash as "inputHash", output_json as "outputJson",
                  validation_status as "validationStatus", latency_ms as "latencyMs", created_at as "createdAt"
           FROM llm_explanations ORDER BY created_at DESC LIMIT $1`,
          [limit]
        );
        if (res.rows.length > 0) {
          return res.rows.map((r) => ({
            ...r,
            outputJson: typeof r.outputJson === 'string' ? JSON.parse(r.outputJson) : r.outputJson,
            createdAt: r.createdAt.toISOString(),
          }));
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL query error on getLlmAudits, using fallback:', err);
      }
    }
    return this.memoryLlmAudits.slice(0, limit);
  }

  // --- Audit Logs ---
  public async logAudit(log: Omit<AuditLogRow, 'id' | 'createdAt'>): Promise<void> {
    const entry: AuditLogRow = {
      ...log,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };

    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query(
          `INSERT INTO audit_logs (id, user_id, username, action, resource_type, resource_id, details, ip_address, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            entry.id,
            entry.userId || null,
            entry.username || null,
            entry.action,
            entry.resourceType,
            entry.resourceId || null,
            entry.details ? JSON.stringify(entry.details) : null,
            entry.ipAddress || null,
            entry.createdAt,
          ]
        );
      } catch (err) {
        console.warn('[DB] PostgreSQL insert error on logAudit:', err);
      }
    }

    this.memoryAuditLogs.unshift(entry);
    if (this.memoryAuditLogs.length > 2000) {
      this.memoryAuditLogs.pop();
    }
  }

  public async getAuditLogs(limit = 100): Promise<AuditLogRow[]> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          `SELECT id, user_id as "userId", username, action, resource_type as "resourceType",
                  resource_id as "resourceId", details, ip_address as "ipAddress", created_at as "createdAt"
           FROM audit_logs ORDER BY created_at DESC LIMIT $1`,
          [limit]
        );
        if (res.rows.length > 0) {
          return res.rows.map((r) => ({
            ...r,
            details: typeof r.details === 'string' ? JSON.parse(r.details) : r.details,
            createdAt: r.createdAt.toISOString(),
          }));
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL query error on getAuditLogs, using fallback:', err);
      }
    }
    return this.memoryAuditLogs.slice(0, limit);
  }
}

export const db = new CardioDatabase();
