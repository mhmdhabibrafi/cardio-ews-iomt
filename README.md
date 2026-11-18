# Cardio-EWS: IoMT Cardiovascular Early Warning System Prototype

> **PROTOTIPE PENELITIAN AKADEMIK TUGAS AKHIR S1 SISTEM INFORMASI**  
> **PERINGATAN**: Seluruh data yang digunakan dalam sistem ini merupakan data simulasi virtual. Sistem ini **BUKAN** perangkat medis klinis resmi dan **TIDAK** digunakan untuk diagnosis medis manusia.

---

## 1. Identitas dan Judul Penelitian
**Judul Penelitian**:  
*"Implementasi Sistem Pendukung Peringatan Dini Penurunan Kondisi Klinis Kardiovaskular Berbasis Internet of Medical Things melalui Integrasi Elektrokardiogram Satu Sadapan, Tanda Vital, dan Inferensi Model Bahasa Besar Lokal dengan Pelindungan Data."*

Cardio-EWS adalah prototipe sistem pemantauan dan peringatan dini berbasis simulasi Internet of Medical Things (IoMT) yang mengintegrasikan pembangkitan elektrokardiogram (ECG) satu sadapan sintetis kontinu (250 Hz), telemetri tanda vital, ekstraksi fitur sinyal berbasis SciPy & NeuroKit2, penalaran aturan deterministik berversi (*Rule Engine*), serta penjelasan naratif kontekstual menggunakan Local Large Language Model (Ollama) yang terisolasi dalam jaringan tertutup (*air-gapped*).

---

## 2. Arsitektur Monorepo

```text
cardio-ews/
  apps/
    dashboard/          # Next.js 15, React 19, Tailwind CSS, Canvas Oscilloscope
    api/                # Fastify Backend API, JWT RBAC, SSE Engine, Swagger Docs
  services/
    simulator/          # Python 3.11+, NumPy, SciPy, Continuous ECG Generator
    ingestion/          # Node.js, TypeScript, MQTT.js, Zod Validator
    worker/             # Node.js, TypeScript, BullMQ Queue Worker
    signal-service/     # Python FastAPI, Pan-Tompkins R-Peak, HRV, SQI
    llm-service/        # Node.js, Local Ollama Bridge & Fallback Generator
  packages/
    shared-types/       # TypeScript master type definitions
    validation/         # Zod schemas for all MQTT envelopes & API payloads
    rule-engine/        # Deterministic, versioned, auditable Rule Engine
  broker/
    config/             # Eclipse Mosquitto config, ACL, and password file
    certs/              # TLS v1.2 development certificates (CA, server)
  database/
    migrations/         # PostgreSQL schema (001_initial_schema.sql)
    seeds/              # Seed data for users, virtual subjects, and devices
  rules/                # Versioned rule files (cardio_rules_v1.json)
  monitoring/
    prometheus/         # Prometheus scraper configuration
    grafana/            # Provisioned Grafana dashboard & datasource
  scripts/              # Dev scripts, TLS cert generators, admin bootstrap
  docs/                 # Comprehensive documentation suite
  docker-compose.yml    # Multi-container orchestration with network isolation
  docker-compose.dev.yml# Development overrides
  .env.example          # Environment variables template
```

---

## 3. Persyaratan Sistem

### Perangkat Keras (Hardware Requirements)
- **CPU**: Minimal 2 Core (Direkomendasikan 4 Core ke atas).
- **RAM**: Minimal 8 GB (Direkomendasikan 16 GB).
- **Ruang Disk**: Minimal 5 GB ruang kosong.

### Perangkat Lunak (Software Requirements)
- **Sistem Operasi**: Windows 10/11 (64-bit), Ubuntu 22.04 LTS+, atau macOS.
- **Node.js**: v20.x atau v22.x LTS (disertai `pnpm`).
- **Python**: v3.10 – v3.14 (dengan `pip`).
- **Docker & Docker Compose**: Opsional (Diperlukan jika menjalankan dalam container mode).

---

## 4. Cara Menjalankan Sistem

Cardio-EWS dirancang dengan arsitektur **Dual-Run Readiness**: dapat berjalan baik menggunakan Docker Compose maupun secara Native Local.

### Mode A: Menggunakan Docker Compose

```bash
# 1. Salin konfigurasi environment
cp .env.example .env

# 2. Buat sertifikat TLS lokal
python scripts/generate_certs.py

# 3. Jalankan Core Mode (Semua layanan tanpa Ollama)
docker compose up --build -d

# Atau jalankan Full AI Mode (Menyertakan Ollama lokal)
docker compose --profile ai up --build -d
```

### Mode B: Menjalankan Secara Native Local (Windows / Linux / Mac)

Jika Docker belum terpasang di host, sistem dapat dijalankan langsung:

```bash
# 1. Install dependensi Node.js & bangun shared packages
pnpm install
pnpm approve-builds --all
pnpm --filter @cardio-ews/shared-types run build
pnpm --filter @cardio-ews/validation run build
pnpm --filter @cardio-ews/rule-engine run build
pnpm --filter @cardio-ews/api run build

# 2. Install dependensi Python
python -m pip install -r services/simulator/requirements.txt
python -m pip install -r services/signal-service/requirements.txt

# 3. Generate TLS certificates
python scripts/generate_certs.py

# 4. Jalankan seluruh layanan sekaligus (Windows)
scripts\dev-all.bat
```

Akses tautan:
- **Clinical Dashboard**: `http://localhost:3000`
- **Fastify API Documentation (Swagger)**: `http://localhost:4000/docs`
- **Prometheus Metrics**: `http://localhost:4000/system/metrics`

---

## 5. Kredensial Pengguna Bawaan (Default Accounts)

| Role | Username | Password | Deskripsi |
|---|---|---|---|
| **Administrator** | `admin` | `CardioAdmin2026!` | Hak penuh: konfigurasi, audit log, manajemen rule. |
| **Peneliti** | `researcher` | `Researcher2026!` | Menjalankan simulasi, kontrol skenario, eksperimen. |
| **Pemantau** | `viewer` | `Viewer2026!` | Hanya membaca telemetri dan riwayat peringatan. |

---

## 6. Skenario Simulasi yang Didukung

Simulator mendukung 10 skenario fisiologis dinamis yang dapat dikontrol dari Dashboard:
1. **SC01. Normal**: Parameter tanda vital stabil dalam batas normal (HR ~75, SpO2 ~98, BP 120/80).
2. **SC02. Tachycardia**: Peningkatan denyut jantung bertahap (>100 hingga 130 bpm).
3. **SC03. Bradycardia**: Penurunan denyut jantung bertahap (<50 hingga 42 bpm).
4. **SC04. Tachycardia with Desaturation**: HR tinggi (>110 bpm) disertai SpO2 rendah (<92%).
5. **SC05. Irregular Rhythm**: Aritmia dengan variabilitas interval RR tinggi (+/- 40%).
6. **SC06. Hypotension with Tachypnea**: Tekanan darah sistolik anjlok (<90 mmHg) dan napas cepat (>26 rpm).
7. **SC07. Poor ECG Quality**: Bising gerak ekstrem, baseline wander, atau elektroda lepas.
8. **SC08. Network Disturbance**: Simulasi latensi, packet loss, paket duplikat, dan status disconnect.
9. **SC09. Progressive Deterioration**: Perburukan bertahap dari normal menuju dekompensasi kritis.
10. **SC10. Clinical Recovery**: Parameter abnormal berangsur-angsur kembali ke kondisi baseline normal.

---

## 7. Eksekusi Pengujian Otomatis (Testing)

```bash
# Pengujian Python (Simulator & Signal Processing)
python -m pytest services/simulator/test_simulator.py -v
python -m pytest services/signal-service/test_signal_service.py -v

# Pengujian TypeScript (Rule Engine, LLM Service, & API Integration)
node --test packages/rule-engine/dist/__tests__/rule-engine.test.js
node --test services/llm-service/dist/__tests__/llm-service.test.js
node --test apps/api/dist/__tests__/api.test.js
```

---

## 8. Backup dan Pembersihan Data Simulasi

- **Menghentikan Docker Container**: `docker compose down`
- **Menghapus Seluruh Data Simulasi & Volume**: `docker compose down -v`
- **Backup Basis Data PostgreSQL**:
  ```bash
  docker compose exec postgres pg_dump -U cardio_admin cardio_ews > backup_cardio_ews.sql
  ```
- **Restore Basis Data PostgreSQL**:
  ```bash
  cat backup_cardio_ews.sql | docker compose exec -T postgres psql -U cardio_admin -d cardio_ews
  ```

---

## 9. Penafian Penelitian & Lisensi
Proyek ini dikembangkan semata-mata untuk keperluan akademis pemenuhan Tugas Akhir Sarjana Program Studi Sistem Informasi. Tidak ada hak paten medis atau klaim kesiapan pakai untuk instrumen kesehatan manusia yang dinyatakan.
