-- Cardio-EWS Initial Seed Data
-- Seed: 001_seed_data.sql

-- 1. Insert Roles
INSERT INTO roles (name, description) VALUES
('ADMIN', 'Administrator sistem dengan hak akses penuh ke konfigurasi, manajemen pengguna, dan pemantauan'),
('RESEARCHER', 'Peneliti yang berwenang menjalankan simulasi, eksperimen, dan mengunduh data analitik'),
('VIEWER', 'Pengguna tingkat pemantau dengan hak baca dashboard dan alert')
ON CONFLICT (name) DO NOTHING;

-- 2. Insert Default Users (Passwords: Admin: CardioAdmin2026!, Researcher: Researcher2026!, Viewer: Viewer2026!)
-- Hashed using standard bcrypt ($2b$10$)
INSERT INTO users (username, email, password_hash, role) VALUES
('admin', 'admin@cardio-ews.local', '$2b$10$u4UoMa4RI/d69Pn4TRvrgexvpHhS41IAx5oUoJu2TjM2kgpr4jSli', 'ADMIN'),
('researcher', 'researcher@cardio-ews.local', '$2b$10$pYwoILkxE2MZuxxj1P6ldu/qP3N8R6EhVxC5K9S9yqfH8xE3Jo4Lu', 'RESEARCHER'),
('viewer', 'viewer@cardio-ews.local', '$2b$10$R1TaN3JMOxt/zjW0dDMMGeQV4qoeGSgvQ3zB/yqINX5.23Cy69Zly', 'VIEWER')
ON CONFLICT (username) DO NOTHING;

-- 3. Insert Virtual Subjects (Simulated Patients)
INSERT INTO subjects (id, name, age, gender, baseline_hr, baseline_sbp, baseline_dbp, baseline_spo2, baseline_rr, baseline_temp) VALUES
('SIM-001', 'Subjek Virtual 001 (Dewasa Muda)', 28, 'L', 72, 120, 80, 98, 16, 36.6),
('SIM-002', 'Subjek Virtual 002 (Dewasa Risiko Tinggi)', 54, 'P', 82, 138, 88, 96, 18, 36.8),
('SIM-003', 'Subjek Virtual 003 (Geriatri Hipotensif)', 71, 'L', 65, 95, 62, 94, 20, 36.4),
('SIM-004', 'Subjek Virtual 004 (Dewasa Takikardia)', 45, 'P', 105, 125, 82, 95, 17, 37.1),
('SIM-005', 'Subjek Virtual 005 (Post-Operatif Kardio)', 62, 'L', 78, 115, 75, 97, 15, 36.7)
ON CONFLICT (id) DO NOTHING;

-- 4. Insert Virtual Devices
INSERT INTO devices (id, name, assigned_subject_id, status, battery_level) VALUES
('DEV-ECG-001', 'Virtual IoMT ECG Patch #01', 'SIM-001', 'ONLINE', 95),
('DEV-ECG-002', 'Virtual IoMT ECG Patch #02', 'SIM-002', 'ONLINE', 88),
('DEV-ECG-003', 'Virtual IoMT ECG Patch #03', 'SIM-003', 'ONLINE', 92),
('DEV-ECG-004', 'Virtual IoMT ECG Patch #04', 'SIM-004', 'ONLINE', 79),
('DEV-ECG-005', 'Virtual IoMT ECG Patch #05', 'SIM-005', 'ONLINE', 85)
ON CONFLICT (id) DO NOTHING;

-- 5. Insert Initial Rule Version
INSERT INTO rule_versions (version, name, rules_json, review_status) VALUES
('1.0.0', 'Cardio-EWS Standard Simulation Rule Set v1.0', '[
  {"ruleId": "RULE_DISCONNECTED", "version": "1.0.0", "name": "Device Disconnected", "parameter": "deviceStatus", "operator": "EQ", "threshold": "OFFLINE", "durationSeconds": 0, "severity": "DISCONNECTED", "enabled": true},
  {"ruleId": "RULE_DATA_UNRELIABLE", "version": "1.0.0", "name": "Poor ECG Signal Quality", "parameter": "signalQuality", "operator": "EQ", "threshold": "unreliable", "durationSeconds": 0, "severity": "DATA_UNRELIABLE", "enabled": true},
  {"ruleId": "RULE_HR_CRITICAL_HIGH", "version": "1.0.0", "name": "Severe Tachycardia", "parameter": "heartRate", "operator": "GTE", "threshold": 140, "durationSeconds": 5, "severity": "CRITICAL", "enabled": true},
  {"ruleId": "RULE_HR_WARNING_HIGH", "version": "1.0.0", "name": "Tachycardia", "parameter": "heartRate", "operator": "GT", "threshold": 100, "durationSeconds": 5, "severity": "WARNING", "enabled": true},
  {"ruleId": "RULE_HR_CRITICAL_LOW", "version": "1.0.0", "name": "Severe Bradycardia", "parameter": "heartRate", "operator": "LTE", "threshold": 40, "durationSeconds": 5, "severity": "CRITICAL", "enabled": true},
  {"ruleId": "RULE_HR_WARNING_LOW", "version": "1.0.0", "name": "Bradycardia", "parameter": "heartRate", "operator": "LT", "threshold": 50, "durationSeconds": 5, "severity": "WARNING", "enabled": true},
  {"ruleId": "RULE_SPO2_CRITICAL_LOW", "version": "1.0.0", "name": "Severe Hypoxemia", "parameter": "spO2", "operator": "LT", "threshold": 88, "durationSeconds": 3, "severity": "CRITICAL", "enabled": true},
  {"ruleId": "RULE_SPO2_WARNING_LOW", "version": "1.0.0", "name": "Mild Desaturation", "parameter": "spO2", "operator": "LT", "threshold": 92, "durationSeconds": 5, "severity": "WARNING", "enabled": true},
  {"ruleId": "RULE_COMPOUND_TACHY_DESAT", "version": "1.0.0", "name": "Tachycardia with Desaturation", "parameter": "compound_tachy_desat", "operator": "COMPOUND", "threshold": {"heartRate": 100, "spO2": 92}, "durationSeconds": 3, "severity": "CRITICAL", "enabled": true},
  {"ruleId": "RULE_COMPOUND_HYPOTENSION_TACHYPNEA", "version": "1.0.0", "name": "Hypotension with Tachypnea", "parameter": "compound_hypotension_tachypnea", "operator": "COMPOUND", "threshold": {"systolicBp": 90, "respiratoryRate": 24}, "durationSeconds": 3, "severity": "CRITICAL", "enabled": true}
]'::jsonb, 'APPROVED')
ON CONFLICT (version) DO NOTHING;
