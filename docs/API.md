# DOKUMENTASI REST API & REAL-TIME STREAM CARDIO-EWS

Fastify Backend API melayani dokumentasi interaktif OpenAPI / Swagger di endpoint:
`http://localhost:4000/docs`

---

## 1. Autentikasi & Otorisasi
- **`POST /auth/login`**: Masuk dengan `username` dan `password`. Menghasilkan JWT token.
- **`POST /auth/logout`**: Mengakhiri sesi pengguna.
- **`GET /auth/me`**: Mendapatkan profil pengguna aktif berdasarkan header `Authorization: Bearer <token>`.

---

## 2. Subjek Virtual & Perangkat IoMT
- **`GET /subjects`**: Mengambil daftar seluruh subjek virtual (`SIM-001` s/d `SIM-005`).
- **`GET /subjects/:id`**: Mengambil detail profil subjek dan parameter baseline.
- **`GET /subjects/:id/vitals?limit=50`**: Riwayat tanda vital subjek.
- **`GET /subjects/:id/ecg?limit=3`**: Riwayat segmen waveform sinyal ECG.
- **`GET /subjects/:id/trends`**: Data deret waktu untuk visualisasi tren tanda vital.
- **`GET /devices`**: Mengambil daftar perangkat medis virtual dan status koneksinya.
- **`GET /devices/:id`**: Detail perangkat tertentu.

---

## 3. Kendali Simulator IoMT
- **`GET /simulation/scenarios`**: Mengambil daftar 10 skenario simulasi wajib dan ground truth.
- **`POST /simulation/start`**: Memulai sesi simulasi (parameter: `subjectId`, `deviceId`, `scenarioId`, `config`).
- **`POST /simulation/pause`**: Menjeda simulasi subjek.
- **`POST /simulation/resume`**: Melanjutkan simulasi subjek.
- **`POST /simulation/stop`**: Menghentikan simulasi subjek.
- **`POST /simulation/reset`**: Mereset sesi simulasi.
- **`GET /simulation/sessions`**: Riwayat seluruh sesi simulasi.

---

## 4. Manajemen Peringatan Dini (Alerts)
- **`GET /alerts`**: Mengambil daftar peringatan klinis. Mendukung filter: `subjectId`, `severity`, `acknowledged`.
- **`GET /alerts/:id`**: Detail peringatan klinis tertentu beserta snapshot tanda vital dan aturan pemicu.
- **`POST /alerts/:id/acknowledge`**: Konfirmasi operator bahwa peringatan telah dibaca (mencatat user dan waktu di database).

---

## 5. Laboratorium Eksperimen Penelitian
- **`GET /experiments`**: Mengambil riwayat pengujian penelitian.
- **`POST /experiments`**: Membuat sesi pengujian baru dengan ground truth apriori.
- **`GET /experiments/:id`**: Detail hasil eksperimen, metrik deteksi, dan confusion matrix.
- **`GET /experiments/:id/export?format=csv`**: Mengunduh laporan hasil eksperimen dalam format CSV.
- **`GET /experiments/:id/export?format=json`**: Mengunduh laporan hasil eksperimen dalam format JSON.

---

## 6. Observabilitas & Metrik Sistem
- **`GET /system/health`**: Status kesehatan sistem backend dan ketersediaan database.
- **`GET /system/services`**: Status mikroservis (API, Signal Service, Simulator, Rule Engine, Ollama).
- **`GET /system/metrics`**: Endpoint Prometheus metrics (`mqtt_messages_received_total`, `alert_generation_total`, `api_request_duration_seconds`).
- **`GET /system/audit`**: Jejak audit (*audit trail*) aktivitas login, perubahan status, dan simulasi.

---

## 7. Real-time Streaming Endpoint
- **`GET /stream/events`**: Server-Sent Events (SSE) stream koneksi berlatensi rendah untuk memperbarui dashboard secara otomatis pada event:
  - `vitals_update`: Payload tanda vital terbaru.
  - `ecg_update`: Waveform ECG kontinu segmen terbaru.
  - `alert_generated`: Peringatan klinis baru dari Rule Engine.
  - `simulation_state_change`: Perubahan status simulasi.
