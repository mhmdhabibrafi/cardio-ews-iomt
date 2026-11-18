# ARSITEKTUR SISTEM CARDIO-EWS

## 1. Ringkasan Eksekutif
Cardio-EWS adalah prototipe sistem pendukung peringatan dini (*Early Warning System*) berbasis Internet of Medical Things (IoMT) virtual yang mengintegrasikan:
1. **Pembangkitan Sinyal Elektrokardiogram (ECG) Satu Sadapan Sintetis Kontinu** (250 Hz) dan tanda vital fisiologis berbasis model matematika dinamis.
2. **Protokol Telemetri Terenkripsi MQTT** dengan topologi topik berversi, QoS, autentikasi ganda, dan ACL.
3. **Pipeline Pemrosesan Terdistribusi Berbasis Antrean** (Ingestion -> PostgreSQL -> Redis / BullMQ -> Processing Worker).
4. **FastAPI Python Signal Processing Service** yang menerapkan pemfilteran bandpass (0.5 - 40 Hz), deteksi gelombang R-peak berbasis Pan-Tompkins, analisis variabilitas interval RR (HRV), dan Signal Quality Index (SQI).
5. **Rule Engine Deterministik Berversi** yang mengevaluasi ambang batas tunggal, parameter majemuk (*compound*), persistensi durasi, histeresis, dan *alert suppression/cooldown*.
6. **Integrasi Local LLM Runtime (Ollama)** yang berfungsi sebagai narator penjelasan kontekstual berbasis JSON terstruktur tanpa kewenangan mengubah *severity* klinis atau memberikan rekomendasi diagnosis.
7. **Clinical Monitoring Dashboard Modern** berbasis Next.js 15, React, Tailwind CSS, dan HTML5 Canvas Oscilloscope yang menyajikan visualisasi telemetri real-time melalui Server-Sent Events (SSE).

---

## 2. Diagram Aliran Data (Data Flow Diagram)

```mermaid
flowchart TD
    subgraph EDGE_SIMULATION["Lapisan Simulasi IoMT"]
        SIM["Virtual IoMT Simulator (Python)\n- Continuous Phase P-QRS-T Model\n- 10 Skenario Klinis Dinamis\n- 5 Perangkat Medis Virtual"]
    end

    subgraph BROKER_LAYER["Lapisan Broker & Ingestion"]
        MOSQ["Eclipse Mosquitto MQTT Broker\n- Port 1883 / 8883 (TLS)\n- ACL & Password Auth"]
        INGEST["Node.js Ingestion Service\n- Zod Envelope Validation\n- Deduplikasi Pesan (LRU)\n- Direct Idempotent Persistence"]
    end

    subgraph QUEUE_AND_WORKER["Lapisan Pemrosesan & Analisis"]
        REDIS["Redis 7 & BullMQ Queue"]
        WORKER["Processing Worker (TypeScript)"]
        SIGNAL["Python Signal Service (FastAPI)\n- Butterworth 0.5-40Hz & Notch 50Hz\n- Pan-Tompkins R-Peak Detection\n- RR & HRV (RMSSD, SDNN)\n- Kurtosis Signal Quality (SQI)"]
        RULES["Cardio Rule Engine (v1.0.0)\n- NORMAL / WARNING / CRITICAL\n- Compound Evaluation\n- Duration & Hysteresis Gating"]
    end

    subgraph STORAGE_LAYER["Lapisan Penyimpanan Data"]
        PG["PostgreSQL 16 Database\n- vital_readings, ecg_segments\n- alerts, audit_logs\n- experiment_runs, sessions"]
    end

    subgraph AI_EXPLANATION["Lapisan Kecerdasan Buatan Lokal"]
        LLM_SVC["LLM Explanation Service"]
        OLLAMA["Ollama Local Runtime\n- Air-gapped (net_ai)\n- Structured JSON Output\n- Deterministic Fallback"]
    end

    subgraph PRESENTATION_LAYER["Lapisan Presentasi & API"]
        API["Fastify Backend API\n- RBAC (Admin, Researcher, Viewer)\n- OpenAPI / Swagger Docs\n- SSE Stream Engine (/stream/events)\n- Prometheus Metrics (/system/metrics)"]
        DASH["Next.js 15 Clinical Dashboard\n- Central Monitoring Canvas Oscilloscope\n- Simulator Control Center\n- Experiment Laboratory\n- Analytics & Confusion Matrix"]
    end

    SIM -->|cardio/v1/devices/{id}/...| MOSQ
    MOSQ -->|MQTT Pub/Sub| INGEST
    INGEST -->|Idempotent Insert| PG
    INGEST -->|Enqueue Job| REDIS
    REDIS -->|Dequeue Job| WORKER
    WORKER -->|POST /process-ecg| SIGNAL
    SIGNAL -->|SignalFeatures JSON| WORKER
    WORKER -->|Evaluate Parameters| RULES
    RULES -->|Persist Alert| PG
    RULES -->|Trigger Explanation| LLM_SVC
    LLM_SVC -.->|Generate JSON| OLLAMA
    WORKER -->|Broadcast SSE| API
    API -->|Real-time SSE Push| DASH
    DASH -->|Simulation Controls| API
    API -->|Control Commands| SIM
```

---

## 3. Komponen Inti dan Tanggung Jawab

| Komponen | Bahasa / Framework | Jaringan Docker | Tanggung Jawab Utama |
|---|---|---|---|
| **Virtual IoMT Simulator** | Python 3.11+, NumPy, SciPy, NeuroKit2 | `net_edge`, `net_app` | Menghasilkan sinyal ECG Lead-I kontinu dan tanda vital fisiologis untuk 5 subjek virtual pada 10 skenario klinis. |
| **MQTT Broker** | Eclipse Mosquitto 2.0 | `net_edge` | Menyediakan antrian telemetri dengan autentikasi perangkat dan enkripsi TLS v1.2. |
| **Ingestion Service** | Node.js, TypeScript, Zod, MQTT.js | `net_edge`, `net_app`, `net_data` | Menerima pesan MQTT, memvalidasi skema payload, menghalau pesan duplikat, dan menyalurkan ke antrean. |
| **Signal Service** | Python 3.11, FastAPI, SciPy, NeuroKit2 | `net_app` | Pemfilteran sinyal ECG digital, estimasi denyut jantung, deteksi sadapan lepas (*lead-off*), dan indeks kualitas sinyal. |
| **Rule Engine** | TypeScript, Config JSON | `net_app` | Menentukan tingkat keparahan (*severity*) secara deterministik, auditable, dan independen dari model bahasa. |
| **Local LLM Service** | Node.js, TypeScript, Ollama | `net_app`, `net_ai` | Menghasilkan ringkasan penjelasan anomali dalam format JSON terstruktur dengan pengamanan *safety fallback*. |
| **Backend API** | Fastify, TypeScript, PostgreSQL, JWT | `net_app`, `net_data`, `net_monitoring` | Melayani autentikasi RBAC, stream data Server-Sent Events (SSE), kendali simulator, dan API penelitian. |
| **Web Dashboard** | Next.js 15, React, Tailwind CSS, Canvas | `net_front`, `net_app` | Menampilkan antarmuka pemantauan klinis, osiloskop ECG berkecepatan tinggi, pusat kendali simulasi, dan laboratorium pengujian. |
