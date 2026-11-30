# PANDUAN PERSIAPAN SEMINAR PROPOSAL (SEMPRO)
## Cardio-EWS: Prototipe Sistem Pendukung Peringatan Dini Kardiovaskular Berbasis IoMT

**Judul Penelitian:**  
*"Implementasi Sistem Pendukung Peringatan Dini Penurunan Kondisi Klinis Kardiovaskular Berbasis Internet of Medical Things melalui Integrasi Elektrokardiogram Satu Sadapan, Tanda Vital, dan Inferensi Model Bahasa Besar Lokal dengan Pelindungan Data."*

---

## 1. Pemetaan Frasa Judul ke Bukti Implementasi Nyata

Saat Seminar Proposal, dosen penguji sering menguji kesesuaian antara **judul/rumusan masalah** dengan **rancangan & prototipe**. Berikut pemetaan langsung setiap komponen di judul:

| Frasa pada Judul Penelitian | Komponen Implementasi Nyata | Lokasi Kode |
|---|---|---|
| **Berbasis Internet of Medical Things (IoMT)** | 5 perangkat virtual (`DEV-ECG-001`–`DEV-ECG-005`) menyiarkan telemetri 250 Hz via MQTT (Mosquitto TLS + ACL) dan kanal internal Dual-Run. | `services/simulator/`, `broker/config/`, `services/ingestion/` |
| **Integrasi Elektrokardiogram Satu Sadapan** | Generator ECG Lead I kontinu (Gaussian P-QRS-T, 250 Hz) + ekstraksi fitur SciPy/NeuroKit2 (Bandpass 0.5–40 Hz, Notch 50 Hz, Pan-Tompkins R-Peak, RMSSD, SDNN/RR-Std, Kurtosis SQI, Lead-Off). | `services/simulator/ecg_generator.py`, `services/signal-service/processor.py` |
| **Integrasi Tanda Vital** | Streaming real-time HR, SpO2, RR, SBP/DBP, Suhu Tubuh pada 10 skenario fisiologis (`SC01`–`SC10`) yang digabungkan bersama fitur ECG di Rule Engine. | `services/simulator/scenario_manager.py`, `rules/cardio_rules_v1.json` |
| **Pendukung Peringatan Dini (Early Warning)** | Rule Engine deterministik berversi (`v1.0.0`, 17 aturan) dengan *compound rules*, deteksi aritmia HRV (`RMSSD`/`RR-Std`), *signal quality gating*, histeresis 3%, dan cooldown 15 detik anti-flapping. | `packages/rule-engine/src/index.ts`, `rules/cardio_rules_v1.json` |
| **Inferensi Model Bahasa Besar Lokal** | `LocalLlmService` (Ollama lokal, model `llama3.2:3b`, jaringan Docker `net_ai` *air-gapped* `internal: true`), validasi output JSON Zod, larangan mengubah severity (*non-override*), dan *deterministic safe fallback* instan. | `services/llm-service/src/index.ts`, `apps/api/src/index.ts` (`POST /ai/explain`) |
| **Pelindungan Data** | Autentikasi Bcrypt (cost 10), JWT + RBAC 3 tingkat (`ADMIN`, `RESEARCHER`, `VIEWER`), MQTT TLS v1.2+ & ACL *least privilege*, token internal `X-Internal-Token`, audit trail aktivitas & hash SHA-256 tiap inferensi AI, serta **zero cloud AI egress**. | `apps/api/src/index.ts`, `broker/config/`, `docs/SECURITY_AUDIT.md` |

---

## 2. Alur Arsitektur End-to-End

```mermaid
flowchart LR
    SIM["Python IoMT Simulator\n(250 Hz ECG + Vitals, SC01-SC10)"] -->|"MQTT TLS / HTTP Internal"| API["Fastify Backend API\n(JWT RBAC, SSE, Experiment Runner)"]
    API -->|"POST /process-ecg"| SIG["Python Signal Service\n(Pan-Tompkins, HRV, SQI)"]
    SIG -->|"SignalFeatures (RMSSD, RR-Std, SQI)"| API
    API -->|"Fused Vitals + ECG Features"| RE["Deterministic Rule Engine v1.0\n(17 Rules, Hysteresis, Cooldown)"]
    RE -->|"AlertRecord"| DB[("PostgreSQL / Reactive Store\n+ Audit Logs")]
    RE -->|"POST /ai/explain"| LLM["Local LLM Service\n(Ollama Air-Gapped / Safe Fallback)"]
    API -->|"SSE Real-Time + REST"| UI["Next.js Clinical Dashboard\n(Oscilloscope, Alerts, Lab, Analytics)"]
    UI -->|"Start / Pause / Scenario"| API
    API -->|"Desired State Sync"| SIM
```

---

## 3. Skenario Demo Live 5 Menit (Anti-Gagal)

Gunakan alur berikut jika dosen meminta demonstrasi singkat prototipe saat Sempro:

1. **Menit 0:00 – 0:45 | Login & Penafian Etika + Status Live**
   - Buka `http://localhost:3000`. Tunjukkan banner penafian akademik (*"PROTOTIPE PENELITIAN. DATA SIMULASI. BUKAN ALAT MEDIS"*).
   - Login sebagai `admin` / `CardioAdmin2026!`.
   - Tunjukkan badge **`BACKEND LIVE`** di pojok kanan atas (bukti data mengalir real-time dari Simulator Python via SSE, bukan animasi statis).
2. **Menit 0:45 – 1:45 | Live Monitoring & Kontrol Skenario Real-Time**
   - Di tab **Live Patient Monitoring**, tunjukkan gelombang ECG Lead I 250 Hz yang berjalan mulus beserta 6 kartu tanda vital (`SC01 Normal`).
   - Buka **Simulation Controls** (atau *Quick Scenario* di Live Monitor) -> ubah ke **`SC04_TACHYCARDIA_DESATURATION`** (Kritis).
   - Dalam beberapa detik, tunjukkan HR naik (>100 bpm), SpO2 turun (<92%), dan sistem otomatis menerbitkan alert **`CRITICAL`** (`RULE_COMPOUND_TACHY_DESAT`).
3. **Menit 1:45 – 2:45 | Alert Management & Explainable AI Lokal**
   - Buka tab **Alert Management** -> tunjukkan alert kritis yang baru masuk dari backend -> klik **Acknowledge** dengan catatan tindakan.
   - Buka tab **Explainable AI** -> tunjukkan ringkasan naratif dari `POST /ai/explain`, daftar `triggeredRules`, parameter HRV ECG (`RMSSD`, `RR-Std`), serta panel audit kriptografi (`modelName`, `validationStatus`, `latencyMs`, dan `SHA-256 inputHash`).
   - Jelaskan: *"AI di sini tidak pernah boleh mengubah status CRITICAL/WARNING dari Rule Engine dan tidak memberikan diagnosis definitif."*
4. **Menit 2:45 – 4:15 | Experiment Lab & Analytics Berbasis Pengukuran Nyata**
   - Buka tab **Experiment Laboratory** -> klik **Run SC04 (60s)** dan **Run SC05 Aritmia (60s)** (dengan `randomSeed = 42` untuk reproduksibilitas).
   - Tunjukkan metrik nyata yang langsung dihitung oleh Rule Engine (`TP/FP/TN/FN`, `Precision`, `Recall`, `F1-Score`, `Detection Latency`, `P95 Latency`).
   - Pindah ke tab **Research Analytics** -> tunjukkan grafik latensi dan Confusion Matrix yang otomatis terisi dari hasil eksperimen tadi.
5. **Menit 4:15 – 5:00 | Keamanan, Health Check, & Ekspor**
   - Tunjukkan singkat tab **System Health** (probe status nyata Signal Service, API, Simulator, Ollama Fallback) dan **Audit Logs** (rekaman login, perubahan simulasi, acknowledge, dan eksperimen).

---

## 4. Antisipasi 10 Pertanyaan Kritis Dosen Penguji Sempro

### Q1. Mengapa menggunakan data simulasi, bukan data pasien rumah sakit sungguhan?
**Jawaban:**  
Penelitian ini berfokus pada **rekayasa dan arsitektur sistem informasi** (pipeline IoMT real-time, integrasi sinyal ECG 1-sadapan + tanda vital, determinisme Rule Engine, inferensi LLM lokal yang aman, dan pelindungan data). Penggunaan pasien sungguhan memerlukan izin etik klinis (*ethical clearance* rumah sakit) serta regulasi alat kesehatan (Kemenkes/FDA). Dengan simulator matematis ber-seed (`randomSeed`), kita mendapatkan *ground truth* presisi per detik untuk 10 skenario kondisi kritis (`SC01`–`SC10`) termasuk kondisi berbahaya seperti syok hipotensi dan aritmia, sehingga evaluasi Precision, Recall, F1-Score, dan Detection Latency dapat direproduksi secara ilmiah tanpa risiko terhadap manusia.

### Q2. Apa kebaruan/keunggulan sistem ini dibanding Early Warning Score (EWS) konvensional?
**Jawaban:**  
Tiga poin utama:
1. **Integrasi Multi-Modal Sinyal + Vital**: Tidak hanya ambang batas tanda vital statis, tetapi menggabungkan ekstraksi sinyal ECG 1-sadapan (Pan-Tompkins R-Peak, HRV `RMSSD`/`SDNN`, dan *Signal Quality Index* berbasis kurtosis) langsung ke dalam Rule Engine.
2. **Anti-False Alarm**: Menerapkan *Signal Quality Gating* (saat elektroda lepas atau noise tinggi -> status `DATA_UNRELIABLE`, bukan alarm palsu takikardia), histeresis 3%, dan cooldown 15 detik dengan *escalation bypass*.
3. **Explainable AI Lokal dengan Pelindungan Data**: Narasi kontekstual dihasilkan oleh LLM lokal (*air-gapped*, zero cloud egress) yang terkunci skema Zod dan tidak boleh meng-override keputusan Rule Engine.

### Q3. Bagaimana jika LLM lokal berhalusinasi atau salah menilai kondisi kritis jadi normal?
**Jawaban:**  
Secara arsitektural hal tersebut **dicegah oleh desain**:
- Keputusan tingkat keparahan (`NORMAL` / `WARNING` / `CRITICAL` / `DATA_UNRELIABLE` / `DISCONNECTED`) 100% ditetapkan oleh **Rule Engine deterministik**, bukan LLM.
- Di `services/llm-service/src/index.ts`, output JSON dari Ollama dipaksa menimpa properti `severity = alert.severity` dan divalidasi ketat dengan skema Zod (`LlmExplanationResponseSchema`).
- Jika Ollama mati, lambat/timeout, atau gagal validasi skema, sistem seketika jatuh ke **Deterministic Safe Fallback** sehingga sistem peringatan dini tetap berjalan 100% tanpa downtime.

### Q4. Bagaimana kalau sinyal ECG sangat berisik atau elektroda terlepas? Bukankah R-peak detector bisa salah hitung HR jadi tinggi sekali?
**Jawaban:**  
Benar, dan kami menanganinya di dua lapis:
1. `EcgSignalProcessor.assess_quality()` memeriksa standar deviasi/flatline (Lead-Off), saturasi amplitudo, serta **kurtosis SQI** sinyal.
2. Di `CardioRuleEngine`, pemeriksaan `deviceStatus === 'OFFLINE'` dan `signalQuality === 'unreliable' / leadOff` dieksekusi **sebelum** aturan fisiologis. Jadi saat kualitas sinyal buruk (`SC07`), sistem menerbitkan status `DATA_UNRELIABLE` dan menekan alarm fisiologis palsu.

### Q5. Mengapa memilih protokol MQTT dan SSE, bukan sekadar REST polling biasa?
**Jawaban:**  
- **MQTT** (QoS 1) di sisi perangkat IoMT ringan (*low overhead*), cocok untuk perangkat sensor berdaya rendah, mendukung autentikasi username/password PBKDF2-SHA512, enkripsi TLS v1.2+, serta ACL topik per perangkat.
- **Server-Sent Events (SSE)** di sisi dashboard menyediakan push satu arah *real-time* di atas HTTP standar dengan latensi rendah untuk mengalirkan gelombang ECG 250 Hz dan alert instan tanpa overhead polling berulang.

### Q6. Bagaimana aspek pelindungan data (misal prinsip UU PDP) diterapkan di sistem ini?
**Jawaban:**  
Diterapkan melalui pendekatan *privacy & security by design*:
- **Kerahasiaan & Zero Cloud Egress**: Inferensi AI berjalan 100% lokal (jaringan Docker `net_ai` bertipe `internal: true` tanpa gateway internet).
- **Kontrol Akses (RBAC)**: 3 peran ketat (`ADMIN`, `RESEARCHER`, `VIEWER`) dengan password Bcrypt (cost 10) dan JWT. Pengguna `VIEWER` mendapat `HTTP 403` jika mencoba mengubah simulasi atau mengakses audit log.
- **Integritas & Akuntabilitas**: Setiap aktivitas penting dicatat di `audit_logs`, setiap inferensi AI dicatat bersama SHA-256 `inputHash` di `llm_explanations`, dan setiap rute internal diproteksi `X-Internal-Token`.

### Q7. Bagaimana cara menguji dan mengukur keberhasilan sistem secara kuantitatif?
**Jawaban:**  
Menggunakan **Laboratorium Eksperimen** (`POST /experiments`) dan skrip `scripts/run_research_experiment.py` yang menjalankan simulasi terkontrol ber-seed (`randomSeed`) terhadap 10 skenario dengan *ground truth* apriori, lalu menghitung:
- **Confusion Matrix** (`TP`, `FP`, `TN`, `FN`), **Precision**, **Recall**, dan **F1-Score**
- **Detection Latency** (selisih waktu dari *abnormal onset* ke terbitnya alert)
- **Rule Processing P95 Latency** dan **Packet Loss Rate**
- **Automated Test Suite**: 35 pengujian otomatis (25 Node.js + 10 Python) yang memverifikasi RBAC, ekstraksi sinyal, kontinuitas fase ECG, histeresis, cooldown, aritmia, dan fallback LLM.

### Q8. Mengapa perlu 1-Lead ECG saja, bukan 12-Lead?
**Jawaban:**  
Perangkat wearable/IoMT pemantauan kontinu (seperti *ECG patch*) umumnya menggunakan konfigurasi 1-sadapan (Lead I) demi kenyamanan pemakaian jangka panjang dan efisiensi transmisi. Kami mendokumentasikan secara jujur di `docs/LIMITATIONS.md` bahwa 1-sadapan cocok untuk pemantauan irama/HRV/deteksi dini aritmia dan takikardia-bradikardia, namun **tidak** menggantikan 12-lead ECG rumah sakit untuk diagnosis iskemia/infark miokard regional.

### Q9. Apakah sistem bisa dijalankan dengan Docker maupun tanpa Docker?
**Jawaban:**  
Ya, arsitektur menggunakan prinsip **Dual-Run Readiness**:
- **Mode Docker Compose**: `docker compose up --build -d` (Core) atau `--profile ai` (dengan Ollama) & `--profile monitoring` (Prometheus + Grafana), dengan PostgreSQL + Redis + Mosquitto penuh.
- **Mode Native Local**: `scripts/dev-all.bat` menjalankan Signal Service, Fastify API (dengan reactive in-memory fallback saat PostgreSQL offline), Python Simulator, dan Next.js Dashboard langsung di Windows/Linux tanpa Docker.

### Q10. Apa rencana pengembangan dari Sempro menuju Sidang Akhir nanti?
**Jawaban:**  
1. Eksekusi eksperimen penuh pada seluruh 10 skenario (`SC01`–`SC10`) dengan variasi durasi, jumlah subjek konkuren (1, 3, 5 subjek), dan pengujian *with LLM* (Ollama aktif) vs *without LLM* untuk membandingkan latensi dan tingkat validasi JSON.
2. Pengujian beban (*stress testing*) dan verifikasi kontainerisasi penuh pada host ber-Docker + GPU/RAM memadai untuk Ollama `llama3.2:3b`.
3. Penyusunan analisis hasil evaluasi kuantitatif, diskusi batasan sistem, dan penarikan kesimpulan pada Bab IV & V skripsi.

---

## 5. Checklist 10 Menit Sebelum Seminar Proposal

- [ ] Pastikan 4 layanan aktif: Signal Service (`:8001`), Backend API (`:4000`), Simulator Python, dan Dashboard (`:3000`).
- [ ] Buka `http://localhost:3000`, login sebagai `admin`, pastikan indikator kanan atas menunjukkan **`BACKEND LIVE`** (hijau).
- [ ] Buka `http://localhost:4000/docs` di tab kedua (Swagger API Docs) sebagai bukti dokumentasi API profesional.
- [ ] Siapkan `README.md`, `docs/SECURITY_AUDIT.md`, dan `docs/FINAL_VERIFICATION_REPORT.md` di editor jika penguji ingin melihat arsitektur/audit.
- [ ] Ingat akun default: `admin / CardioAdmin2026!`, `researcher / Researcher2026!`, `viewer / Viewer2026!`.
