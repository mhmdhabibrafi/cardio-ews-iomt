# Cardio-EWS: IoMT Cardiovascular Early Warning System (Non-ICU)

> **PROTOTIPE PENELITIAN AKADEMIK TUGAS AKHIR S1 SISTEM INFORMASI**  
> **PERINGATAN**: Prototipe ini digunakan untuk keperluan penelitian akademik dan **BUKAN** perangkat medis klinis bersertifikasi.

![Konsep Sistem IoMT Non-Invasif Cardio-EWS](docs/illustrations/cardio_ews_iomt_concept.jpg)

---

## 1. Identitas dan Judul Penelitian

**Judul Penelitian:**  
*"Rancang Bangun Sistem Informasi Peringatan Dini Pasien Kardiovaskular Non-ICU Berbasis IoMT dengan Rule Engine dan Local LLM."*

**Cardio-EWS** adalah sistem informasi pemantauan dan peringatan dini kardiovaskular untuk pasien di luar ruang ICU (*bangsal rawat inap non-ICU* dan *pemantauan jarak jauh pasca-rawat*). Sistem mendukung arsitektur **Hybrid IoMT**:
- **Hardware Node IoMT (`firmware/esp32-cardio-node`)**: prototipe non-invasif berbasis **ESP32** (`AD8232` ECG 250 Hz + `MAX30102` SpO2/HR + `MLX90614` Suhu + `OLED` + baterai Li-Po).
- **Virtual IoMT Simulator (`services/simulator`)**: pembangkit ECG 1-sadapan kontinu 250 Hz & 10 skenario fisiologis (`SC01`–`SC10`) untuk pengujian kondisi kritis berbahaya secara aman dan *reproducible*.
- **Signal Processing (`services/signal-service`)**: filter Butterworth 0,5–40 Hz, Notch 50 Hz, deteksi puncak R Pan-Tompkins, ekstraksi HRV (`RMSSD`, `RR-Std/SDNN`), deteksi `Lead-Off`, dan *Signal Quality Index (SQI)*.
- **Rule Engine Deterministik (`packages/rule-engine`)**: 17 aturan berversi (`v1.0.0`), *compound rules*, deteksi aritmia HRV, *signal quality gating*, histeresis 3%, dan cooldown 15 detik anti-flapping.
- **Local LLM Air-Gapped (`services/llm-service`)**: inferensi penjelasan naratif lokal via **Ollama** (zero cloud egress, validasi skema Zod, *severity non-override*, audit SHA-256, dan *deterministic safe fallback* instan).
- **Clinical Dashboard 5 Menu Utama (`apps/dashboard`)**: `Pantau Live`, `Peringatan & AI`, `Simulasi & Uji TA`, `Pasien & Sensor`, dan `Sistem & Keamanan`.

![Rancangan Prototipe Fisik ESP32 Cardio-EWS Node](docs/illustrations/cardio_ews_esp32_prototype.jpg)

---

## 2. Arsitektur Monorepo

```text
cardio-ews-iomt/
  apps/
    dashboard/              # Next.js 15, React 19, Tailwind CSS, Canvas ECG 250 Hz (5 Menu Utama)
    api/                    # Fastify API, JWT RBAC, SSE, Experiment Runner, AI Endpoint, Swagger
  firmware/
    esp32-cardio-node/      # Kode Arduino/ESP32 (AD8232 + MAX30102 + MLX90614 + OLED) & panduan wiring
  services/
    simulator/              # Python 3.11+, NumPy, SciPy, Continuous 250 Hz ECG & 10 Scenarios
    ingestion/              # Node.js, TypeScript, MQTT.js, Zod Validator, Deduplication
    worker/                 # Node.js, TypeScript, BullMQ Queue Worker
    signal-service/         # Python FastAPI, Pan-Tompkins R-Peak, HRV (RMSSD/SDNN), SQI
    llm-service/            # Node.js, Local Ollama Bridge, Zod Guard & Deterministic Fallback
  packages/
    shared-types/           # Kontrak tipe data TypeScript bersama
    validation/             # Skema validasi runtime Zod (MQTT, REST, LLM)
    rule-engine/            # Rule Engine deterministik berversi (histeresis, cooldown, aritmia)
  broker/
    config/                 # Eclipse Mosquitto config (TLS v1.2+) & least-privilege ACL
  database/
    migrations/             # Skema PostgreSQL (001_initial_schema.sql)
    seeds/                  # Data awal RBAC users, virtual subjects, & IoMT devices
  rules/                    # Katalog 17 aturan deteksi (cardio_rules_v1.json)
  monitoring/               # Konfigurasi Prometheus & Grafana Dashboard
  scripts/                  # Dev runner (dev-all.bat), TLS & PBKDF2 password generator, experiment runner
  docs/                     # Dokumentasi arsitektur, keamanan, verifikasi, panduan Sempro & ilustrasi
  docker-compose.yml        # Orkestrasi multi-kontainer dengan isolasi jaringan (net_ai internal)
```

---

## 3. Persyaratan Sistem

- **CPU / RAM**: Minimal 2 Core / 8 GB RAM (direkomendasikan 4 Core / 16 GB RAM jika menjalankan Ollama lokal).
- **Node.js**: v20.x atau v22.x+ disertai `pnpm`.
- **Python**: v3.10 – v3.14 dengan `pip`.
- **Docker & Docker Compose**: Opsional (sistem mendukung **Dual-Run Readiness**: Docker maupun Native Local).

---

## 4. Cara Menjalankan Sistem

### Mode A: Native Local (Windows / Linux / macOS — Tanpa Docker)

```bash
# 1. Install dependensi Node.js & bangun shared packages
pnpm install
pnpm --filter @cardio-ews/shared-types run build
pnpm --filter @cardio-ews/validation run build
pnpm --filter @cardio-ews/rule-engine run build
pnpm --filter @cardio-ews/llm-service run build
pnpm --filter @cardio-ews/api run build

# 2. Install dependensi Python
python -m pip install -r services/simulator/requirements.txt
python -m pip install -r services/signal-service/requirements.txt

# 3. Generate sertifikat TLS & Mosquitto password_file lokal
python scripts/generate_certs.py

# 4. Jalankan seluruh layanan sekaligus (Windows)
scripts\dev-all.bat
```

### Mode B: Docker Compose

```bash
cp .env.example .env
python scripts/generate_certs.py

# Core Mode (MQTT + Postgres + Redis + Simulator + Signal + Worker + API + Dashboard)
docker compose up --build -d

# Full AI Mode (Menyertakan Ollama lokal pada jaringan air-gapped net_ai)
docker compose --profile ai up --build -d
```

**Tautan Akses Lokal:**
- **Clinical Dashboard**: `http://localhost:3000`
- **Swagger API Documentation**: `http://localhost:4000/docs`
- **Prometheus Metrics**: `http://localhost:4000/system/metrics`
- **Python Signal Service Health**: `http://127.0.0.1:8001/health`

---

## 5. Kredensial Pengguna Bawaan (RBAC)

| Role | Username | Password | Hak Akses |
|---|---|---|---|
| **ADMIN** | `admin` | `CardioAdmin2026!` | Akses penuh: simulasi, eksperimen, acknowledge, audit log, aturan. |
| **RESEARCHER** | `researcher` | `Researcher2026!` | Kontrol skenario simulasi, acknowledge peringatan, jalankan eksperimen. |
| **VIEWER** | `viewer` | `Viewer2026!` | Hanya baca telemetri live, riwayat pasien, dan peringatan (HTTP 403 untuk aksi ubah). |

---

## 6. Skenario Fisiologis & Pengujian Otomatis (35/35 PASS)

Simulator mendukung 10 skenario (`SC01_NORMAL` s.d. `SC10_RECOVERY`) termasuk takikardia, bradikardia, takikardia + desaturasi (`SC04`), aritmia HRV (`SC05`), syok hipotensi (`SC06`), kualitas ECG buruk / `Lead-Off` (`SC07`), gangguan jaringan (`SC08`), perburukan progresif (`SC09`), dan pemulihan (`SC10`).

```bash
# Pengujian Python (10 tests: Simulator, Signal Processing, & Integration E2E)
python -m pytest services/simulator/test_simulator.py services/signal-service/test_signal_service.py tests/integration/test_simulator_signal_e2e.py -v

# Pengujian Node.js (25 tests: Rule Engine, Local LLM, API RBAC, Experiment Runner, & Pipeline E2E)
node --test packages/rule-engine/dist/__tests__/rule-engine.test.js services/llm-service/dist/__tests__/llm-service.test.js apps/api/dist/__tests__/api.test.js apps/api/dist/__tests__/pipeline_e2e.test.js
```

---

## 7. Dokumentasi Utama

- [Firmware & Wiring ESP32](firmware/esp32-cardio-node/README.md)
- [Panduan Persiapan Sempro & Q&A](docs/SEMPRO_GUIDE.md)
- [Laporan Audit Keamanan](docs/SECURITY_AUDIT.md)
- [Laporan Verifikasi Akhir](docs/FINAL_VERIFICATION_REPORT.md)
- [Arsitektur Sistem](docs/ARCHITECTURE.md) | [Metrik Penelitian](docs/RESEARCH_METRICS.md) | [Batasan Sistem](docs/LIMITATIONS.md)
