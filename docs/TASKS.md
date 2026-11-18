# TASKS CHECKLIST: PENGEMBANGAN FULL STACK CARDIO-EWS

Dokumen ini memuat daftar terperinci seluruh pekerjaan sistem Cardio-EWS. Status pekerjaan diperbarui secara berkala: `[ ]` Belum dimulai, `[-]` Sedang dikerjakan, `[x]` Selesai dan terverifikasi.

---

## FASE 1: PROJECT FOUNDATION & CORE ARCHITECTURE
- [x] **T1.1**: Setup Monorepo Workspace (pnpm-workspace.yaml, package.json root, TypeScript configs, .gitignore, .env.example)
- [x] **T1.2**: Implementasi `packages/shared-types` (Telemetri, Vitals, ECG Segments, Rules, Alerts, LLM Explanation, Experiments, RBAC)
- [x] **T1.3**: Implementasi `packages/validation` (Skema validasi Zod untuk seluruh pesan MQTT, API request/response, dan LLM response)
- [x] **T1.4**: Implementasi `packages/rule-engine` (Evaluasi deterministik, tren, moving average, persistence duration, hysteresis, alert cooldown)
- [x] **T1.5**: Perancangan Skema Database PostgreSQL & Migrasi SQL (`database/migrations/001_initial_schema.sql`)
- [x] **T1.6**: Pembuatan Data Awal (Seeds) untuk Pengguna, Peran, Subjek Virtual, dan Perangkat Virtual (`database/seeds/001_seed_data.sql`)
- [x] **T1.7**: Implementasi Fastify Backend API (`apps/api`): Autentikasi RBAC (Argon2id/bcrypt, JWT), OpenAPI docs, Health endpoints, Subject/Device CRUD
- [x] **T1.8**: Konfigurasi Shell Frontend Next.js 15 (`apps/dashboard`): Layout profesional bertema Healthcare Enterprise, Tailwind CSS, Navigasi

---

## FASE 2: IoMT SIMULATION & TELEMETRY INGESTION PIPELINE
- [x] **T2.1**: Implementasi Python Medical Simulator (`services/simulator`):
  - [x] Continuous synthetic ECG generator (kontinuitas fase gelombang P-QRS-T)
  - [x] Implementasi 10 skenario wajib (SC01-SC10: Normal, Tachycardia, Bradycardia, Desaturation, Irregular Rhythm, Hypotension, Poor Quality, Network Disturbance, Progressive, Recovery)
  - [x] Kontrol parameter telemetri (HR, SpO2, RR, SBP, DBP, Temp, ECG mV, SQI)
  - [x] Handler kontrol simulasi (Start, Pause, Resume, Stop, Reset, Speed, Noise, Packet Loss, Delay, Seed)
- [x] **T2.2**: Konfigurasi MQTT Mosquitto Broker (`broker/config/mosquitto.conf`, ACL, script sertifikat TLS lokal)
- [x] **T2.3**: Implementasi Ingestion Service (`services/ingestion`):
  - [x] Mqtt client dengan reconnect, TLS support, deduplikasi pesan
  - [x] Validasi payload Zod dan penanganan data rusak
  - [x] Penyimpanan idempotent ke database
  - [x] Enqueue telemetri ke antrean BullMQ/Redis

---

## FASE 3: SIGNAL PROCESSING SERVICE & RULE ENGINE WORKER
- [x] **T3.1**: Implementasi Python FastAPI Signal Service (`services/signal-service`):
  - [x] Filtering ECG: Bandpass 0.5-40Hz, Baseline wander correction, Notch 50/60Hz
  - [x] Detektor R-peak (Pan-Tompkins algorithm & NeuroKit2) & interval RR (ms)
  - [x] Estimasi Heart Rate (bpm), HRV metrics (SDNN, RMSSD)
  - [x] Signal Quality Index (SQI) & deteksi lead-off / noise berlebih
- [x] **T3.2**: Implementasi Background Worker (`services/worker`):
  - [x] BullMQ consumer untuk telemetri ECG dan Vitals
  - [x] Integrasi ke Signal Processing Service
  - [x] Evaluasi Rule Engine berversi (`rules/cardio_rules_v1.json`)
  - [x] Deteksi anomali, penentuan severity (NORMAL, WARNING, CRITICAL, DATA_UNRELIABLE)
  - [x] Persistensi alert dan suppression mekanisme (anti-flapping)

---

## FASE 4: REAL-TIME CLINICAL DASHBOARD & CONTROL CENTER
- [x] **T4.1**: Fastify Real-time Stream Engine (Server-Sent Events / SSE & WebSocket) untuk telemetri real-time
- [x] **T4.2**: Implementasi Halaman Dashboard:
  - [x] Halaman 1: Login & Autentikasi dengan banner peringatan prototipe
  - [x] Halaman 2: Overview Dashboard (Statistik subjek, perangkat, alert aktif, status layanan)
  - [x] Halaman 3: Live Patient Monitoring (Waveform ECG dinamis real-time, vital cards, status alert)
  - [x] Halaman 4: Subject Detail (Grafik tren historis, riwayat alert, penjelasan pemicu)
  - [x] Halaman 5: Simulator Control Center (Panel kendali interaktif untuk 10 skenario & parameter jaringan)
  - [x] Halaman 6: Alert Management (Penyaringan severity, detail pemicu, aksi Acknowledgment)
  - [x] Halaman 7: AI Explanation Dashboard (Visualisasi observasi terstruktur dan audit trail)
  - [x] Halaman 8: Experiment Laboratory (Runner pengujian terkontrol)
  - [x] Halaman 9: Analytics & Research Reports (Confusion Matrix, Precision, Recall, F1, Latency P95, Ekspor CSV/JSON)
  - [x] Halaman 10: System Monitoring (Kesehatan container, status antrean, broker, DB)
  - [x] Halaman 11: Settings & Audit Logs (Manajemen pengguna, audit trail sistem)

---

## FASE 5: LOCAL AI (OLLAMA) INTEGRATION & SAFE FALLBACK
- [x] **T5.1**: Implementasi LLM Service (`services/llm-service`):
  - [x] Integrasi client Ollama lokal dengan structured JSON schema output
  - [x] System prompt keselamatan ketat (non-diagnosis, objektif, berbahasa Indonesia)
  - [x] Validasi ganda output menggunakan Zod
  - [x] Mekanisme Fallback otomatis (Core Mode deterministik) saat Ollama tidak aktif/timeout
  - [x] Audit log inferensi: model, latency, input hash, status validasi JSON

---

## FASE 6: RESEARCH LABORATORY & EXPERIMENT ENGINE
- [x] **T6.1**: Implementasi Experiment Engine di Backend API:
  - [x] Pembuatan sesi eksperimen: skenario, jumlah subjek, durasi, random seed
  - [x] Pencatatan Ground Truth vs Alert Rule Engine
  - [x] Metrik latensi deteksi, waktu pemrosesan, perbandingan dengan/tanpa LLM
- [x] **T6.2**: Implementasi Halaman Dashboard Penelitian:
  - [x] Halaman 8: Experiment Laboratory (Runner pengujian terkontrol)
  - [x] Halaman 9: Analytics & Research Reports (Confusion Matrix, Precision, Recall, F1, Latency P95, Ekspor CSV/JSON)

---

## FASE 7: SECURITY CONTROLS, OBSERVABILITY & DOCKER DEPLOYMENT
- [x] **T7.1**: Docker & Network Isolation Architecture:
  - [x] Multi-stage Dockerfile untuk semua layanan
  - [x] `docker-compose.yml` (Core Mode & Full AI profile)
  - [x] `docker-compose.dev.yml` untuk lingkungan pengembangan
  - [x] Segmentasi jaringan internal Docker (net_front, net_edge, net_app, net_data, net_ai, net_monitoring)
- [x] **T7.2**: Observabilitas:
  - [x] Prometheus metrics endpoint pada API, Ingestion, dan Worker
  - [x] Provisioning dashboard Grafana siap pakai (`monitoring/grafana/`)
- [x] **T7.3**: Skrip otomasi sistem (`scripts/`):
  - [x] Setup sertifikat TLS lokal (`scripts/generate_certs.py`)
  - [x] Bootstrap admin credentials (`scripts/bootstrap_admin.js`)
  - [x] One-click Windows runner (`scripts/dev-all.bat`)

---

## FASE 8: COMPREHENSIVE TESTING & FINAL DOCUMENTATION
- [x] **T8.1**: Suite Pengujian Otomatis (20 Tests Passed 100%):
  - [x] Unit tests Python Simulator (4/4 passed)
  - [x] Unit tests Python Signal Service (3/3 passed)
  - [x] Unit tests TypeScript Rule Engine (5/5 passed)
  - [x] Unit tests TypeScript LLM Service (1/1 passed)
  - [x] Integration tests Fastify API (7/7 passed)
- [x] **T8.2**: Pembuatan Dokumentasi Lengkap:
  - [x] README.md
  - [x] docs/ARCHITECTURE.md
  - [x] docs/INSTALLATION.md
  - [x] docs/CONFIGURATION.md
  - [x] docs/API.md
  - [x] docs/DATABASE.md
  - [x] docs/MQTT_PROTOCOL.md
  - [x] docs/SIMULATION_SCENARIOS.md
  - [x] docs/SIGNAL_PROCESSING.md
  - [x] docs/RULE_ENGINE.md
  - [x] docs/LLM_INTEGRATION.md
  - [x] docs/SECURITY.md
  - [x] docs/TESTING.md
  - [x] docs/RESEARCH_METRICS.md
  - [x] docs/TROUBLESHOOTING.md
  - [x] docs/LIMITATIONS.md
- [x] **T8.3**: Laporan Akhir Implementasi (`docs/FINAL_IMPLEMENTATION_REPORT.md`) dengan evaluasi 30 Acceptance Criteria (Seluruh 30 Kriteria berstatus **PASS**).
