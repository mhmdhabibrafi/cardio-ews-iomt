-- Cardio-EWS PostgreSQL Initial Schema
-- Migration: 001_initial_schema.sql
-- Notice: Prototype Research Database. No real clinical data.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Roles & Users (RBAC)
CREATE TABLE IF NOT EXISTS roles (
    name VARCHAR(32) PRIMARY KEY,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(64) UNIQUE NOT NULL,
    email VARCHAR(128) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL REFERENCES roles(name) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. Virtual Subjects & Virtual Devices
CREATE TABLE IF NOT EXISTS subjects (
    id VARCHAR(64) PRIMARY KEY, -- e.g. "SIM-001"
    name VARCHAR(128) NOT NULL,
    age INT,
    gender VARCHAR(16),
    baseline_hr INT DEFAULT 75,
    baseline_sbp INT DEFAULT 120,
    baseline_dbp INT DEFAULT 80,
    baseline_spo2 INT DEFAULT 98,
    baseline_rr INT DEFAULT 16,
    baseline_temp NUMERIC(4, 1) DEFAULT 36.8,
    status VARCHAR(32) DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS devices (
    id VARCHAR(64) PRIMARY KEY, -- e.g. "DEV-ECG-001"
    name VARCHAR(128) NOT NULL,
    device_type VARCHAR(64) DEFAULT 'IoMT-ECG-1LEAD',
    assigned_subject_id VARCHAR(64) REFERENCES subjects(id) ON DELETE SET NULL,
    status VARCHAR(32) DEFAULT 'OFFLINE', -- ONLINE, OFFLINE, DEGRADED
    firmware_version VARCHAR(32) DEFAULT 'v1.0.0-sim',
    battery_level INT DEFAULT 100,
    last_seen_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. Simulation Sessions
CREATE TABLE IF NOT EXISTS simulation_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id VARCHAR(64) NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    device_id VARCHAR(64) NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    scenario_id VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'RUNNING', -- RUNNING, PAUSED, STOPPED
    speed NUMERIC(4, 2) DEFAULT 1.0,
    noise_level NUMERIC(4, 2) DEFAULT 0.0,
    network_delay_ms INT DEFAULT 0,
    packet_loss_rate NUMERIC(4, 2) DEFAULT 0.0,
    duplicate_rate NUMERIC(4, 2) DEFAULT 0.0,
    random_seed INT DEFAULT 42,
    start_time TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    end_time TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. Telemetry: Vital Readings
CREATE TABLE IF NOT EXISTS vital_readings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    message_id UUID UNIQUE NOT NULL,
    simulation_session_id UUID REFERENCES simulation_sessions(id) ON DELETE CASCADE,
    subject_id VARCHAR(64) NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    device_id VARCHAR(64) NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    sequence_number BIGINT NOT NULL,
    heart_rate INT NOT NULL,
    spo2 INT NOT NULL,
    respiratory_rate INT NOT NULL,
    systolic_bp INT NOT NULL,
    diastolic_bp INT NOT NULL,
    body_temperature NUMERIC(4, 1) NOT NULL,
    signal_quality VARCHAR(32) NOT NULL,
    device_status VARCHAR(32) NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_vital_seq UNIQUE (device_id, sequence_number)
);

CREATE INDEX IF NOT EXISTS idx_vitals_subject_time ON vital_readings(subject_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_vitals_session ON vital_readings(simulation_session_id);

-- 5. Telemetry: ECG Segments (Compressed storage / raw samples array)
CREATE TABLE IF NOT EXISTS ecg_segments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    message_id UUID UNIQUE NOT NULL,
    simulation_session_id UUID REFERENCES simulation_sessions(id) ON DELETE CASCADE,
    subject_id VARCHAR(64) NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    device_id VARCHAR(64) NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    sequence_number BIGINT NOT NULL,
    sampling_rate INT NOT NULL DEFAULT 250,
    amplitude_unit VARCHAR(16) DEFAULT 'mV',
    sample_count INT NOT NULL,
    duration_seconds NUMERIC(5, 2) NOT NULL,
    lead_status VARCHAR(32) NOT NULL DEFAULT 'ATTACHED',
    signal_quality VARCHAR(32) NOT NULL DEFAULT 'good',
    samples_data JSONB NOT NULL, -- Array of float values
    checksum VARCHAR(64),
    timestamp TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_ecg_seq UNIQUE (device_id, sequence_number)
);

CREATE INDEX IF NOT EXISTS idx_ecg_subject_time ON ecg_segments(subject_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_ecg_session ON ecg_segments(simulation_session_id);

-- 6. Signal Processing Features (Output from Python Signal Service)
CREATE TABLE IF NOT EXISTS signal_features (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ecg_segment_id UUID REFERENCES ecg_segments(id) ON DELETE CASCADE,
    subject_id VARCHAR(64) NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    sampling_rate INT NOT NULL,
    r_peak_indices JSONB NOT NULL,
    rr_intervals_ms JSONB NOT NULL,
    heart_rate_bpm NUMERIC(5, 1),
    rr_mean_ms NUMERIC(6, 2),
    rr_std_ms NUMERIC(6, 2),
    rmssd_ms NUMERIC(6, 2),
    signal_quality VARCHAR(32) NOT NULL,
    lead_off BOOLEAN DEFAULT FALSE,
    valid BOOLEAN DEFAULT TRUE,
    warnings JSONB DEFAULT '[]'::jsonb,
    calculated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_features_subject ON signal_features(subject_id, calculated_at DESC);

-- 7. Rule Versions
CREATE TABLE IF NOT EXISTS rule_versions (
    version VARCHAR(32) PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    rules_json JSONB NOT NULL,
    review_status VARCHAR(32) DEFAULT 'APPROVED',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 8. Alerts
CREATE TABLE IF NOT EXISTS alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id VARCHAR(64) NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    device_id VARCHAR(64) NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    simulation_session_id UUID REFERENCES simulation_sessions(id) ON DELETE SET NULL,
    severity VARCHAR(32) NOT NULL, -- WARNING, CRITICAL, DATA_UNRELIABLE, DISCONNECTED
    rule_version VARCHAR(32) NOT NULL,
    triggered_rules JSONB NOT NULL,
    summary TEXT NOT NULL,
    vitals_snapshot JSONB NOT NULL,
    acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_by VARCHAR(64),
    acknowledged_at TIMESTAMPTZ,
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_alerts_subject_time ON alerts(subject_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts(severity);
CREATE INDEX IF NOT EXISTS idx_alerts_ack ON alerts(acknowledged);

-- 9. LLM Explanations (Audit Trail)
CREATE TABLE IF NOT EXISTS llm_explanations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    alert_id UUID REFERENCES alerts(id) ON DELETE CASCADE,
    model_name VARCHAR(64) NOT NULL,
    model_version VARCHAR(64),
    prompt_version VARCHAR(32) NOT NULL,
    input_hash VARCHAR(64) NOT NULL,
    output_json JSONB NOT NULL,
    validation_status VARCHAR(32) NOT NULL, -- VALID, SCHEMA_ERROR, FALLBACK_GENERATED
    latency_ms INT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_llm_alert ON llm_explanations(alert_id);

-- 10. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    username VARCHAR(64),
    action VARCHAR(64) NOT NULL,
    resource_type VARCHAR(64) NOT NULL,
    resource_id VARCHAR(128),
    details JSONB,
    ip_address VARCHAR(45),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_time ON audit_logs(created_at DESC);

-- 11. Experiment Laboratory (Research Runs & Results)
CREATE TABLE IF NOT EXISTS experiment_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(128) NOT NULL,
    scenario_id VARCHAR(64) NOT NULL,
    subject_count INT NOT NULL DEFAULT 1,
    duration_seconds INT NOT NULL DEFAULT 60,
    random_seed INT NOT NULL DEFAULT 42,
    with_llm BOOLEAN DEFAULT FALSE,
    rule_version VARCHAR(32) NOT NULL DEFAULT '1.0.0',
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    start_time TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    end_time TIMESTAMPTZ,
    ground_truth JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS experiment_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    experiment_id UUID REFERENCES experiment_runs(id) ON DELETE CASCADE,
    metrics JSONB NOT NULL,
    summary_report TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 12. System Events & Telemetry Health
CREATE TABLE IF NOT EXISTS system_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_name VARCHAR(64) NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    severity VARCHAR(32) NOT NULL, -- INFO, WARN, ERROR
    message TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
