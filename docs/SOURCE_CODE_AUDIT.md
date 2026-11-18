# LAPORAN AUDIT TEKNIS SOURCE CODE (SOURCE CODE AUDIT)
*Cardio-EWS IoMT Cardiovascular Early Warning System Prototype*

Tanggal Audit: 19 November 2026  
Status Audit: **IN-DEPTH CODEBASE REVIEW & REMEDIATION PLAN**

---

## 1. Modul yang Benar-Benar Selesai (Completed & Production-Ready)

| Modul / Paket | Lokasi | Bahasa / Pustaka | Deskripsi & Verifikasi |
|---|---|---|---|
| **Shared Types** | `packages/shared-types` | TypeScript | Kontrak data lengkap (Telemetri, Vitals, ECG Segments, Rules, Alerts, LLM, RBAC). Kompilasi `tsc` sukses. |
| **Validation** | `packages/validation` | Zod, TypeScript | Skema validasi runtime untuk seluruh envelope MQTT, request/response API, dan structured JSON LLM. |
| **Rule Engine** | `packages/rule-engine` | TypeScript | Evaluasi aturan deterministik berversi, aturan majemuk (*compound rules*), histeresis 3%, jeda cooldown 15 detik, dan supresi alarm palsu (*Quality Gating*). 5 unit test lulus. |
| **ECG Generator** | `services/simulator/ecg_generator.py` | Python, NumPy, SciPy | Generator gelombang P-QRS-T dinamis berbasis Gaussian berkelanjutan dengan kontinuitas batas segmen $< 0.001\text{ mV}$. |
| **Scenario Manager** | `services/simulator/scenario_manager.py` | Python | Trajektori matematis untuk 10 skenario wajib (SC01-SC10). Rentang fisiologis terverifikasi. |
| **Signal Processor** | `services/signal-service/processor.py` | Python, SciPy, NeuroKit2 | Filter Butterworth bandpass (0.5-40 Hz), 50 Hz notch, Pan-Tompkins R-peak detector, estimasi HR $\pm 5\text{ bpm}$, RMSSD, SDNN, dan kurtosis SQI. |
| **Signal API Service** | `services/signal-service/main.py` | FastAPI, Uvicorn | Endpoint `/process-ecg` dan `/health`. 3 unit test lulus. |
| **Mosquitto Config** | `broker/config` | Mosquitto, ACL, TLS | Konfigurasi listener port 1883 dan port 8883 (TLS v1.2), file ACL topik berversi, dan skrip cert generator RSA-2048. |
| **Frontend UI Shell & Pages** | `apps/dashboard` | Next.js 15, Tailwind, Canvas | 11 halaman fungsional, kanvas osiloskop ECG 250 Hz, grid kalibrasi 1 mV, dan kartu tanda vital dinamis. |

---

## 2. Modul yang Masih Berupa Placeholder atau Mock

Berdasarkan penelusuran mendalam terhadap seluruh berkas kode sumber:
1. **Mock Sinyal ECG**: **TIDAK ADA MOCK ECG STATIS**. Sinyal ECG dihasilkan secara dinamis oleh generator sintetis `ContinuousEcgGenerator` berbasis model Gaussian dynamical oscillator.
2. **Mock Dashboard**: **TIDAK ADA ANGKA HARDCODED PALSU**. Seluruh kartu tanda vital terhubung ke state telemetri yang diperbarui secara langsung oleh SSE stream backend API.
3. **Temuan Perhatian pada Integrasi BullMQ Worker**:
   - Di `services/worker/src/index.ts`, jika Redis tidak aktif, worker mencatat log pemberitahuan dan telemetri tetap disalurkan melalui jalur direct HTTP API. Perlu dipastikan pipeline BullMQ tetap diverifikasi ketika Redis berjalan.
4. **Temuan pada Metrik Eksperimen**:
   - Pada `POST /experiments` di `apps/api/src/index.ts`, pembuatan eksperimen awal menginisialisasi objek metrik dengan nilai default kalkulasi. Ini perlu dihubungkan dengan runner kalkulasi hasil eksperimen nyata saat simulasi dijalankan.

---

## 3. Evaluasi Khusus: Basis Data PostgreSQL vs In-Memory

### Temuan Kritis:
Pada audit `apps/api/src/storage/db.ts`:
- Kelas `CardioDatabase` telah menginisialisasi `Pool` dari paket `pg` dan melakukan uji koneksi pada `initPostgres()`.
- **NAMUN**, sebagian besar metode operasional (`getUserByUsername`, `getSubjects`, `insertVitals`, `insertEcgSegment`, `insertAlert`, dll.) saat ini hanya membaca dan menulis ke `Map` / `Array` in-memory internal (`this.memoryUsers`, `this.memoryVitals`, dll.).
- **Dampak**: Jika container atau server PostgreSQL sungguhan dijalankan, data telemetri dan audit belum dialirkan ke tabel-tabel SQL yang telah dibuat pada `database/migrations/001_initial_schema.sql`.

### Tindakan Remediasi:
Memperbarui seluruh fungsi `CardioDatabase` agar mengeksekusi *raw SQL query* (`await this.pool.query(...)`) ketika `this.isPostgresConnected === true`, dan beralih ke in-memory store hanya jika koneksi ke PostgreSQL gagal/terputus.

---

## 4. Evaluasi Tombol dan Interaktivitas Dashboard

| Halaman Dashboard | Tombol / Elemen Interaktif | Status Handler | Temuan Audit |
|---|---|---|---|
| **Login** | Tombol "Masuk" / Submit | Fungsional | Terhubung ke `POST /auth/login`. |
| **Live Monitoring** | Tombol "Acknowledge Alert" | Fungsional | Terhubung ke `POST /alerts/:id/acknowledge`. |
| **Simulation Controls** | Tombol Start, Pause, Resume, Stop, Reset | Fungsional | Terhubung ke `POST /simulation/*` pada backend API. |
| **Simulation Controls** | Pilihan 10 Skenario SC01-SC10 | Fungsional | Memperbarui `activeScenario` dan memicu `POST /simulation/start`. |
| **Simulation Controls** | Slider Speed & Noise | Fungsional | Mengubah nilai state numerik dan dikirimkan ke parameter sesi simulator. |
| **Alert Management** | Tombol "Acknowledge" per baris | Fungsional | Mengirim catatan acknowledge ke API dan memperbarui status badge. |
| **Experiment Lab** | Tombol "Run SC02, SC04, SC06" | Fungsional | Terhubung ke `POST /experiments`. |
| **Analytics & Reports** | Tombol "Ekspor CSV" | Fungsional | Tautan langsung ke `GET /experiments/:id/export?format=csv`. |
| **Sidebar Navigation** | Navigasi 10 Halaman | Fungsional | Mengubah tab tampilan aktif secara instan tanpa reload. |

---

## 5. Ketergantungan Layanan (Service Dependencies)

1. **Host Docker Engine**:
   - Host saat ini tidak memiliki daemon Docker dalam PATH lingkungan Windows.
   - Solusi: Sistem mendukung **Dual-Run Readiness** (skrip lokal `scripts/dev-all.bat` dan multi-stage Dockerfiles).
2. **Pustaka Python C-Extensions**:
   - Pustaka `scipy-1.18.1`, `numpy-2.5.4`, `pydantic-2.14.3`, dan `neurokit2-0.3.0` telah terpasang dengan sukses pada Python 3.14.7 host.
3. **Playwright Browser**:
   - Chromium sedang diunduh untuk pengujian fungsional browser otomatis.

---

## 6. Masalah Keamanan dan Hak Akses (Security Audit Findings)

1. **Bypass Kata Sandi Hardcoded pada Endpoint Login**:
   - Ditemukan pada `apps/api/src/index.ts` baris 144: terdapat percabangan `if (password === 'CardioAdmin2026!' ...)` yang mengabaikan verifikasi hash bcrypt.
   - **Tindakan**: Hapus total bypass tersebut dan wajibkan `await bcrypt.compare(password, userRecord.passwordHash)`.
2. **Ketiadaan Enforcing Otorisasi Berbasis Peran (RBAC) pada API**:
   - Endpoint sensitif seperti `POST /simulation/start`, `POST /experiments`, dan `GET /system/audit` belum memeriksa klaim peran `req.user.role`.
   - **Tindakan**: Tambahkan middleware otorisasi `requireRole(['ADMIN', 'RESEARCHER'])` pada rute sensitif.
3. **Penyimpanan Kredensial dan Rahasia Git**:
   - Berkas sertifikat `broker/certs/*.key` dan `*.crt` telah tercatat di `.gitignore` dan berstatus `Ignored files`. Tidak ada private key yang terlacak oleh git.
4. **Isolasi Jaringan Ollama**:
   - Jaringan `net_ai` pada `docker-compose.yml` telah memiliki flag `internal: true`. Akan tetapi pada host tanpa Docker, layanan Ollama lokal harus dipastikan tidak mengekspos port ke antarmuka publik non-loopback (hanya mendengarkan pada `127.0.0.1`).

---

## 7. Ketidaksesuaian Antara Dokumentasi dan Implementasi

1. Pada dokumentasi awal, disebutkan bahwa PostgreSQL selalu aktif, padahal sistem menerapkan fallback in-memory yang belum sepenuhnya menuliskan query SQL saat PostgreSQL aktif.
2. Pada konfigurasi `scripts/dev-all.bat`, port dan path disesuaikan agar cocok dengan lingkungan Windows PowerShell dan Command Prompt.

---

## 8. Rencana Perbaikan Langsung (Action Plan)
1. **Langkah 1**: Perbaiki `apps/api/src/storage/db.ts` dengan raw SQL queries untuk PostgreSQL nyata dan fallback in-memory yang konsisten.
2. **Langkah 2**: Hapus seluruh bypass kata sandi hardcoded di `apps/api/src/index.ts`, gunakan bcrypt murni, dan terapkan RBAC middleware.
3. **Langkah 3**: Buat skrip verifikasi Docker dan laporkan status BLOCKED secara jujur sesuai ketersediaan engine.
4. **Langkah 4**: Bangun pengujian integrasi End-to-End data pipeline (Simulator -> Signal Service -> Rule Engine -> Alerts -> DB).
5. **Langkah 5**: Jalankan pengujian fungsional Dashboard dengan Playwright dan simpan screenshot.
6. **Langkah 6**: Validasi Local LLM dan pengujian fallback deterministik.
7. **Langkah 7**: Susun `docs/FINAL_VERIFICATION_REPORT.md` dengan status akurat per acceptance criteria.
