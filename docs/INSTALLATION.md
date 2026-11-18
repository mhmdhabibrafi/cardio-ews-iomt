# PANDUAN INSTALASI DAN CARA MENJALANKAN CARDIO-EWS

## 1. Persyaratan Sistem
- **Sistem Operasi**: Windows 10/11 (64-bit), Ubuntu 22.04 LTS+, atau macOS.
- **Node.js**: Versi 20.x atau 22.x LTS.
- **Python**: Versi 3.10 hingga 3.14 (dengan `pip`).
- **RAM**: Minimal 8 GB (Direkomendasikan 16 GB).
- **Docker & Docker Compose** (Opsional untuk Containerized Deployment).

---

## 2. Metode 1: Menjalankan Menggunakan Docker Compose (Containerized Mode)

### A. Core Mode (Tanpa Ollama)
Mode ini menjalankan simulator, MQTT broker, ingestion, database PostgreSQL, Redis, worker, signal processing service, backend API, dan dashboard:

```bash
# Salin konfigurasi environment
cp .env.example .env

# Buat sertifikat TLS lokal untuk Mosquitto
python scripts/generate_certs.py

# Bangun dan jalankan seluruh container
docker compose up --build -d
```

### B. Full AI Mode (Dengan Ollama)
Mode ini mengaktifkan profile AI untuk inferensi penjelasan lokal:

```bash
docker compose --profile ai up --build -d
```

Akses layanan:
- **Web Dashboard**: `http://localhost:3000`
- **Fastify API Documentation**: `http://localhost:4000/docs`
- **Prometheus Metrics**: `http://localhost:9090` (Jika profile `monitoring` aktif)
- **Grafana Observability**: `http://localhost:3001` (User: `admin`, Pass: `admin_grafana_dev_2026`)

---

## 3. Metode 2: Menjalankan Secara Native Local / Hybrid Mode (Tanpa Docker)

Jika lingkungan host tidak memiliki Docker aktif, seluruh komponen dapat dijalankan langsung di mesin lokal:

### Langkah 1: Instalasi Dependensi Node.js
```bash
pnpm install
```

### Langkah 2: Instalasi Dependensi Python
```bash
python -m pip install -r services/simulator/requirements.txt
python -m pip install -r services/signal-service/requirements.txt
```

### Langkah 3: Generate Sertifikat TLS
```bash
python scripts/generate_certs.py
```

### Langkah 4: Bangun Paket Shared Types & Validation
```bash
pnpm --filter @cardio-ews/shared-types run build
pnpm --filter @cardio-ews/validation run build
pnpm --filter @cardio-ews/rule-engine run build
```

### Langkah 5: Jalankan Seluruh Layanan
Pada sistem operasi Windows, Anda cukup menjalankan skrip:
```cmd
scripts\dev-all.bat
```
Skrip ini akan membuka 4 terminal independen yang menjalankan:
1. Python Signal Processing Service pada `http://127.0.0.1:8001`
2. Fastify Backend API pada `http://localhost:4000`
3. Python IoMT Medical Simulator (menghasilkan ECG 250 Hz dan Vitals)
4. Next.js Clinical Dashboard pada `http://localhost:3000`

---

## 4. Kredensial Akun Bawaan (Default Credentials)

| Role | Username | Password |
|---|---|---|
| Administrator | `admin` | `CardioAdmin2026!` |
| Peneliti | `researcher` | `Researcher2026!` |
| Pemantau | `viewer` | `Viewer2026!` |
