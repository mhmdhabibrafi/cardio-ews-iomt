# IMPLEMENTATION PLAN: CARDIO-EWS FULL STACK SYSTEM

## 1. Identitas Proyek dan Konteks Penelitian
- **Nama Sistem**: Cardio-EWS (Cardiovascular Early Warning System)
- **Judul Penelitian**: Implementasi Sistem Pendukung Peringatan Dini Penurunan Kondisi Klinis Kardiovaskular Berbasis Internet of Medical Things melalui Integrasi Elektrokardiogram Satu Sadapan, Tanda Vital, dan Inferensi Model Bahasa Besar Lokal dengan Pelindungan Data.
- **Tingkat Penelitian**: Prototipe Penelitian Tugas Akhir S1 Sistem Informasi.
- **Batasan Krusial**:
  1. Seluruh data dihasilkan secara sintetis/virtual; tidak ada pasien sungguhan.
  2. Tidak membutuhkan perangkat medis fisik; simulasi menggunakan pemodelan fisiologis dan ECG kontinu sintetis.
  3. Aliran data mengalir nyata melalui backend, broker, antrean, dan basis data.
  4. Dashboard menampilkan data real-time berbasis telemetri nyata, bukan angka statis.
  5. Keputusan keparahan klinis ditentukan secara deterministik oleh Rule Engine berversi; LLM lokal hanya bertindak sebagai narator/penjelas kontekstual terstruktur dan tidak boleh mengubah severity atau mendiagnosis.
  6. Sistem beroperasi penuh dalam Core Mode saat model LLM tidak aktif.

---

## 2. Analisis Lingkungan Pengembangan (Development Environment Audit)
- **Sistem Operasi**: Windows 11 IoT Enterprise LTSC (64-bit, NT 10.0)
- **CPU**: Intel(R) Core(TM) i7-4510U @ 2.00GHz (2 Cores, 4 Logical Processors)
- **RAM**: 16 GB (16,314 MB)
- **GPU**: NVIDIA GeForce 840M / Intel(R) HD Graphics Family
- **Runtime Node.js**: v24.18.0
- **Package Manager**: pnpm 11.24.0, npm 11.16.0
- **Runtime Python**: Python 3.14.7 (dengan pip 26.2.1, NumPy 2.5.4, SciPy, FastAPI, Pydantic, Uvicorn, Paho-MQTT, Pytest)
- **Status Docker Engine di Host**: Host Windows saat ini tidak memiliki daemon Docker aktif dalam PATH. Oleh karena itu, arsitektur dirancang dengan prinsip **Dual-Run Readiness**:
  1. **Containerized Mode**: Seluruh Dockerfile multi-stage, `docker-compose.yml`, `docker-compose.dev.yml`, volume, dan isolasi jaringan terkonfigurasi lengkap dan valid untuk deployment Docker standar.
  2. **Native Local / Hybrid Mode**: Seluruh layanan dirancang agar dapat dijalankan dan diuji secara independen menggunakan script runner (`scripts/dev-all.bat` / Node / Python) dan automated testing suite yang memverifikasi setiap komponen secara end-to-end tanpa kehilangan integritas arsitektur.

---

## 3. Arsitektur Komponen dan Aliran Data (Data Pipeline)

```
[ IoMT Simulator (Python) ]
         │ (MQTT over TLS / TCP: vitals, ecg, status)
         ▼
[ Eclipse Mosquitto Broker ]
         │ (Mqtt.js client)
         ▼
[ Ingestion Service (Node.js/TypeScript/Zod) ]
         ├──► [ PostgreSQL: vital_readings, ecg_segments, sessions ]
         └──► [ Redis / BullMQ: Telemetry Processing Jobs ]
                    │
                    ▼
         [ Processing Worker (Node.js/TypeScript) ]
              │ (HTTP internal POST /process-ecg)
              ├──────► [ Signal Processing Service (Python/FastAPI) ]
              │        (SciPy / NeuroKit2 filter, Pan-Tompkins R-peak, SQI)
              │ ◄──────┘
              │ (Evaluasi Parameter, Tren, Durasi, Hysteresis)
              ├──────► [ Rule Engine (TypeScript, Versioned Rules) ]
              │        (NORMAL / WARNING / CRITICAL / DATA_UNRELIABLE)
              │
              ├──► [ PostgreSQL: alerts, signal_features ]
              ├──► [ API Service Broadcast: SSE / WebSocket ]
              │
              └──► [ LLM Service (Node.js/TypeScript) (Opsional/Full AI) ]
                       │ (Structured Output JSON via Ollama API)
                       ▼
                   [ Ollama Local LLM Runtime ]
```

---

## 4. Tahapan Rencana Kerja (Implementation Phases)

### Phase 1: Project Foundation & Shared Packages
- Inisialisasi Monorepo workspace (`pnpm-workspace.yaml`, `package.json`, tsconfig).
- Pembuatan paket bersama:
  - `packages/shared-types`: Definisi TypeScript untuk Telemetri, Vital Signs, ECG Segment, Status Simulasi, Alert, dan LLM Contract.
  - `packages/validation`: Skema validasi Zod untuk seluruh input/output payload.
  - `packages/rule-engine`: Engine aturan deterministik dengan dukungan tren, moving average, hysteresis, cooldown, dan auditability.
- Skema Database & Migrasi SQL PostgreSQL (`database/migrations/`).
- Skrip database seeds (`database/seeds/`).
- Konfigurasi Fastify Backend API (`apps/api`) dengan OpenAPI/Swagger, Auth (Argon2id/bcrypt), JWT/Session, dan endpoint health.
- Kerangka Dashboard Next.js 15 (`apps/dashboard`) dengan Tailwind CSS dan shell layout.

### Phase 2: IoMT Data Simulation & MQTT Pipeline
- Implementasi Python Simulator (`services/simulator`):
  - Generator sinyal ECG sintetis berbasis algoritma ECG dinamis dengan kontinuitas antarsegmen.
  - 10 Skenario simulasi klinis wajib: Normal, Tachycardia, Bradycardia, Tachycardia + Desaturation, Irregular Rhythm, Hypotension + Tachypnea, Poor ECG Quality, Network Disturbance, Progressive Deterioration, Recovery.
  - Parameter: HR, SpO2, RR, SBP, DBP, Temp, ECG mV, SQI, Device status, timestamp UTC ISO-8601.
  - Kontrol MQTT: Start, Pause, Resume, Stop, Reset, Scenario switch, Speed, Noise, Packet Loss, Delay, Seed.
- Konfigurasi Mosquitto Broker (`broker/config/mosquitto.conf`, ACL, dan script sertifikat TLS).
- Ingestion Service (`services/ingestion`):
  - Langganan MQTT topics (`cardio/v1/devices/+/vitals`, `ecg`, `status`).
  - Validasi Zod, deduplikasi berbasis messageId / sequenceNumber.
  - Persistensi data ke PostgreSQL & dispatch job ke Redis/BullMQ.

### Phase 3: Signal Processing Service & Worker Pipeline
- Python Signal Processing Service (`services/signal-service`):
  - FastAPI internal microservice.
  - Bandpass filtering (0.5 - 40 Hz), baseline wander removal, notch filter (50/60 Hz).
  - Pan-Tompkins R-peak detector, perhitungan RR intervals, heart rate estimation, HRV (SDNN, RMSSD).
  - Signal Quality Index (SQI) dan deteksi Lead-off / motion artifact.
- Processing Worker (`services/worker`):
  - Worker BullMQ memproses job telemetri.
  - Mengirim segmen ECG ke Signal Processing Service.
  - Mengevaluasi parameter vital & fitur sinyal terhadap Rule Engine berversi.
  - Menyimpan hasil `signal_features` dan `alerts` jika terpicu.
  - Menghindari flapping alert menggunakan hysteresis dan cooldown.

### Phase 4: Real-time Dashboard & Control Center
- Next.js Web Dashboard (`apps/dashboard`):
  - Halaman 1: Login & Autentikasi (RBAC: ADMIN, RESEARCHER, VIEWER).
  - Halaman 2: Overview Dashboard (Ringkasan metrik subjek, perangkat, alert, tren).
  - Halaman 3: Live Patient Monitoring (Waveform ECG kontinu real-time via Canvas/ECharts, vital cards, status alert).
  - Halaman 4: Subject Detail (Grafik tren historis, riwayat alert, penjelasan rule & AI).
  - Halaman 5: Simulator Control Center (Kontrol interaktif semua 10 skenario dan parameter jaringan).
  - Halaman 6: Alert Management (Penyaringan, riwayat audit, aksi Acknowledgment).
  - Server-Sent Events (SSE) / WebSocket endpoint pada Fastify API untuk pembaruan real-time latensi rendah.

### Phase 5: Local LLM Service & Fallback Mechanism
- Integrasi Ollama (`services/llm-service`):
  - System prompt terstandarisasi dengan batasan keselamatan ketat (bukan diagnosis klinis).
  - JSON Schema enforcement & validasi respons menggunakan Zod.
  - Mode Core (Fallback Deterministik): saat LLM mati/timeout, sistem menyajikan penjelasan terstruktur dari Rule Engine tanpa menghentikan streaming telemetri.
  - Pencatatan metrik inferensi: latensi, status validasi JSON, hash input.

### Phase 6: Research Laboratory & Analytics Engine
- Experiment Engine (`apps/api` & `apps/dashboard`):
  - Halaman 8: Experiment Laboratory (Perancangan eksperimen terukur: skenario, subjek, durasi, random seed, ground truth vs detection).
  - Halaman 9: Analytics & Research Reports (Kalkulasi metrik penelitian: Latensi deteksi, Throughput, Packet loss, Confusion Matrix, Precision, Recall, F1-Score).
  - Fitur ekspor data eksperimen ke format CSV dan JSON.

### Phase 7: Security, Observability & Containerization
- Keamanan & Isolasi:
  - RBAC permission matrix.
  - Sanitasi input, rate limiting, security headers.
  - Rencana isolasi jaringan Docker Compose (net_front, net_edge, net_app, net_data, net_ai, net_monitoring).
- Observabilitas:
  - Endpoint metrik Prometheus pada API, Ingestion, dan Worker.
  - Konfigurasi Grafana dashboard siap pakai (`monitoring/grafana/dashboards`).
- Docker Compose multi-stage builds untuk seluruh layanan (`docker-compose.yml` & `docker-compose.dev.yml`).

### Phase 8: Comprehensive Automated Testing & Final Reporting
- Unit testing: Validasi payload, algoritma deteksi sinyal, Rule Engine, dan skenario simulator.
- Integration testing: Aliran MQTT -> Ingestion -> BullMQ -> Signal Service -> Rule Engine -> Database.
- Security testing: Autentikasi, otorisasi, penanganan payload cacat, rate limit.
- Laporan akhir implementasi di `docs/FINAL_IMPLEMENTATION_REPORT.md`.
