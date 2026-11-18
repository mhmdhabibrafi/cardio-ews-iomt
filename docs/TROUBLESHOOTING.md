# PANDUAN PEMECAHAN MASALAH (TROUBLESHOOTING)

## 1. Port Conflict (Port Sedang Digunakan)
Jika port 3000, 4000, atau 8001 telah digunakan oleh aplikasi lain:
- **Port 4000 (API)**: Ubah `API_PORT=4001` di `.env`.
- **Port 3000 (Dashboard)**: Ubah `PORT=3005` di `.env` atau jalankan `next dev -p 3005`.
- **Port 8001 (Signal Service)**: Ubah `SIGNAL_SERVICE_PORT=8002` di `.env`.

---

## 2. Peringatan "PostgreSQL not reachable"
Jika Anda menjalankan aplikasi dalam Local Development Mode tanpa Docker container PostgreSQL yang aktif:
- Backend API secara otomatis mengaktifkan **In-Memory Reactive Store**.
- Seluruh endpoint CRUD, simulasi, alert, eksperimen, dan stream real-time tetap berfungsi 100% menggunakan data seed virtual bawaan tanpa melempar crash unhandled exception.
- Untuk mengaktifkan PostgreSQL nyata, jalankan container PostgreSQL:
  `docker compose up -d postgres`

---

## 3. Ollama Offline atau Model Belum Diunduh
Jika layanan Ollama tidak aktif:
- Sistem secara otomatis menggunakan **Deterministic Rule Engine Fallback Generator**.
- Dashboard tetap menyajikan penjelasan kondisi kardiovaskular secara terstruktur dan objektif tanpa mengganggu jalannya telemetri real-time.
- Untuk mengaktifkan Ollama lokal:
  1. Unduh dan jalankan Ollama di mesin host: `ollama run llama3.2:3b`
  2. Setel variabel `LLM_ENABLED=true` pada `.env`.

---

## 4. Waveform ECG Tidak Muncul di Dashboard
1. Pastikan simulator Python sedang berjalan (`py -3 services/simulator/main.py`).
2. Periksa status indikator `STREAM LIVE` pada bagian kanan atas header dashboard.
3. Pastikan subjek yang dipilih di dropdown (`SIM-001`) sesuai dengan subjek yang sedang disimulasikan.
4. Buka tab **Simulation Controls** lalu klik **Start Simulation**.
