# Cardio-EWS — IoMT Cardiovascular Early Warning System

> [!CAUTION]
> **Prototipe Penelitian Akademik (Tugas Akhir S1 Sistem Informasi)**  
> Sistem ini dikembangkan untuk keperluan riset dan evaluasi sistem informasi kesehatan menggunakan data simulasi serta prototipe sensor non-invasif. **Bukan** perangkat medis tersertifikasi dan **tidak** digunakan untuk diagnosis klinis langsung.

**Judul Penelitian:**  
*Rancang Bangun Sistem Informasi Peringatan Dini Pasien Kardiovaskular Non-ICU Berbasis IoMT dengan Rule Engine dan Local LLM.*

---

## Ringkasan Sistem

**Cardio-EWS** adalah sistem pemantauan dan peringatan dini kardiovaskular untuk pasien di luar ruang ICU (*bangsal rawat inap pemulihan non-ICU* maupun *home care pasca-rawat*). Sistem dirancang dengan pendekatan **Hybrid IoMT**, **Rule Engine Deterministik**, dan **Explainable AI lokal (Air-Gapped)** tanpa ketergantungan cloud publik:

- **Node Sensor IoMT (`firmware/esp32-cardio-node`)**: Rancangan perangkat sandang (*wearable node*) berbasis mikrokontroler **ESP32** (`AD8232` ECG 1-sadapan 250 Hz, `MAX30102` SpO₂ & HR, `MLX90614` suhu tubuh non-kontak, serta layar OLED lokal).
- **Simulator Fisiologis (`services/simulator`)**: Pembangkit sinyal ECG 250 Hz & tanda vital kontinu untuk 10 skenario klinis (`SC01`–`SC10`) secara aman dan *reproducible*.
- **Pemrosesan Sinyal DSP (`services/signal-service`)**: Filter *bandpass* Butterworth 0,5–40 Hz, filter *notch* 50 Hz, deteksi puncak-R **Pan-Tompkins**, ekstraksi variabilitas denyut jantung (**HRV RMSSD & SDNN**), deteksi *Lead-Off*, serta **Signal Quality Index (SQI)**.
- **Rule Engine Deterministik (`packages/rule-engine`)**: 17 aturan terversi (`v1.0.0`) yang mencakup aturan tunggal, aturan majemuk (*compound rules*), deteksi aritmia HRV, *SQI gating*, histeresis 3%, dan *cooldown* 15 detik anti-*flapping*.
- **Local LLM Air-Gapped (`services/llm-service`)**: Integrasi **Ollama** lokal untuk menghasilkan narasi penjelas peringatan berbasis temuan Rule Engine dengan validasi skema **Zod**, prinsip *severity non-override*, jejak hash **SHA-256**, dan *deterministic safe fallback*.
- **Dashboard Klinis (`apps/dashboard`)**: Antarmuka web berbasis Next.js 15 & Tailwind CSS dengan 5 ruang kerja utama (`Pantau Live`, `Peringatan & AI`, `Simulasi & Uji TA`, `Pasien & Sensor`, dan `Sistem & Keamanan`).

---

## Arsitektur Aliran Data

```mermaid
flowchart LR
  S["Node ESP32 / Simulator IoMT (250 Hz)"] -->|MQTT TLS / HTTP| I["Ingestion & Validasi Zod"]
  I --> DSP["Signal Service (Pan-Tompkins, HRV, SQI)"]
  DSP --> RE["Rule Engine Deterministik v1.0.0"]
  RE -->|Alert & Snapshot| DB["PostgreSQL / Reactive Store"]
  RE -->|Context Payload| LLM["Local LLM (Ollama / Fallback)"]
  DB -->|SSE Live Stream| UI["Dashboard Klinis (Next.js)"]
  LLM -->|Narasi & Hash SHA-256| UI
```

---

## Struktur Direktori

```text
cardio-ews-iomt/
├── apps/
│   ├── api/                # Fastify REST API, JWT RBAC, SSE 250 Hz, Experiment Runner, Swagger
│   └── dashboard/          # Next.js 15, React 19, Tailwind CSS, Canvas ECG Monitor
├── firmware/
│   └── esp32-cardio-node/  # Kode ESP32 (AD8232 + MAX30102 + MLX90614 + OLED) & skema wiring
├── services/
│   ├── simulator/          # Python simulator ECG 250 Hz & 10 skenario klinis
│   ├── signal-service/     # Python FastAPI DSP (Pan-Tompkins, HRV RMSSD/SDNN, SQI)
│   ├── ingestion/          # MQTT subscriber & validasi skema Zod
│   ├── worker/             # BullMQ async telemetry worker
│   └── llm-service/        # Bridge Ollama lokal + validasi Zod + deterministic fallback
├── packages/
│   ├── shared-types/       # Definisi tipe data TypeScript bersama
│   ├── validation/         # Skema validasi runtime Zod (telemetri, REST, LLM)
│   └── rule-engine/        # Mesin aturan deterministik (histeresis, cooldown, aritmia)
├── broker/config/          # Konfigurasi Eclipse Mosquitto (TLS & ACL least-privilege)
├── database/               # Migrasi skema PostgreSQL & data seed awal
├── rules/                  # Katalog 17 aturan deteksi (cardio_rules_v1.json)
├── monitoring/             # Konfigurasi Prometheus & Grafana
├── scripts/                # Skrip utilitas (sertifikat TLS, password hash, dev runner)
├── docs/                   # Dokumentasi teknis, audit keamanan, metrik, & panduan Sempro
└── docker-compose.yml      # Orkestrasi kontainer (termasuk isolasi jaringan AI internal)
```

---

## Prasyarat

- **Node.js**: v20.x atau v22.x+ dengan `pnpm`
- **Python**: v3.10+ dengan `pip`
- **RAM / CPU**: Minimal 4 Core / 8 GB RAM (disarankan 16 GB RAM jika menjalankan model Ollama lokal)
- **Docker & Docker Compose**: Opsional (mendukung mode lokal native maupun kontainer Docker)

---

## Menjalankan Sistem

### 1. Mode Lokal (Tanpa Docker)

```bash
# 1. Install dependensi Node.js dan build seluruh workspace
pnpm install
pnpm --filter @cardio-ews/shared-types run build
pnpm --filter @cardio-ews/validation run build
pnpm --filter @cardio-ews/rule-engine run build
pnpm --filter @cardio-ews/llm-service run build
pnpm --filter @cardio-ews/api run build
pnpm --filter @cardio-ews/dashboard run build

# 2. Install dependensi Python
python -m pip install -r services/simulator/requirements.txt
python -m pip install -r services/signal-service/requirements.txt

# 3. (Opsional) Generate sertifikat TLS dan kredensial Mosquitto lokal
python scripts/generate_certs.py
```

Jalankan keempat layanan inti secara terpisah (atau gunakan `scripts\dev-all.bat` di Windows):

```bash
# Terminal 1 - Signal Processing Service (port 8001)
python -m uvicorn main:app --app-dir services/signal-service --host 127.0.0.1 --port 8001

# Terminal 2 - Fastify Core API (port 4000)
node apps/api/dist/index.js

# Terminal 3 - IoMT Telemetry Simulator
python services/simulator/main.py

# Terminal 4 - Dashboard Klinis (port 3000)
pnpm --filter @cardio-ews/dashboard run start
```

### 2. Mode Docker Compose

```bash
cp .env.example .env
python scripts/generate_certs.py

# Core Mode (Broker MQTT, PostgreSQL, Redis, Simulator, Signal, Worker, API, Dashboard)
docker compose up --build -d

# Full AI Mode (Menyertakan container Ollama lokal pada jaringan terisolasi)
docker compose --profile ai up --build -d
```

### Endpoint Akses Lokal

| Layanan | Alamat |
|---|---|
| **Clinical Dashboard** | `http://localhost:3000` |
| **Swagger API Docs** | `http://localhost:4000/docs` |
| **Prometheus Metrics** | `http://localhost:4000/system/metrics` |
| **Signal Service Health** | `http://127.0.0.1:8001/health` |

---

## Akun Uji Bawaan (RBAC)

| Role | Username | Password | Hak Akses |
|---|---|---|---|
| **ADMIN** | `admin` | `CardioAdmin2026!` | Akses penuh: simulasi, eksperimen, tinjauan alert, log audit, aturan. |
| **RESEARCHER** | `researcher` | `Researcher2026!` | Kontrol skenario simulasi, tinjauan alert, dan eksperimen evaluasi. |
| **VIEWER** | `viewer` | `Viewer2026!` | Hanya baca telemetri live, daftar pasien, dan riwayat alert (HTTP 403 untuk aksi ubah). |

---

## Skenario Uji & Verifikasi Otomatis

Sistem menyediakan 10 skenario uji fisiologis (`SC01_NORMAL` hingga `SC10_RECOVERY`), mencakup takikardia, bradikardia, desaturasi kritis (`SC04`), aritmia HRV (`SC05`), hipotensi syok (`SC06`), sinyal terganggu / `Lead-Off` (`SC07`), gangguan jaringan (`SC08`), perburukan progresif (`SC09`), dan pemulihan (`SC10`).

```bash
# Pengujian Python (Simulator, DSP Pan-Tompkins/HRV, & Integrasi)
python -m pytest services/simulator/test_simulator.py services/signal-service/test_signal_service.py tests/integration/test_simulator_signal_e2e.py -v

# Pengujian Node.js (Rule Engine, Local LLM Guard, API RBAC, & E2E Pipeline)
node --test packages/rule-engine/dist/__tests__/rule-engine.test.js services/llm-service/dist/__tests__/llm-service.test.js apps/api/dist/__tests__/api.test.js apps/api/dist/__tests__/pipeline_e2e.test.js
```

---

## Dokumentasi Terkait

| Topik | Dokumen |
|---|---|
| **Desain Hardware & Wiring ESP32** | [firmware/esp32-cardio-node/README.md](firmware/esp32-cardio-node/README.md) |
| **Panduan Seminar Proposal & Tanya Jawab** | [docs/SEMPRO_GUIDE.md](docs/SEMPRO_GUIDE.md) |
| **Arsitektur Sistem** | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| **Dokumentasi REST API** | [docs/API.md](docs/API.md) |
| **Spesifikasi Rule Engine & Signal DSP** | [docs/RULE_ENGINE.md](docs/RULE_ENGINE.md) · [docs/SIGNAL_PROCESSING.md](docs/SIGNAL_PROCESSING.md) |
| **Integrasi Local LLM & Batasan Sistem** | [docs/LLM_INTEGRATION.md](docs/LLM_INTEGRATION.md) · [docs/LIMITATIONS.md](docs/LIMITATIONS.md) |
| **Audit Keamanan & Verifikasi Akhir** | [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md) · [docs/FINAL_VERIFICATION_REPORT.md](docs/FINAL_VERIFICATION_REPORT.md) |
