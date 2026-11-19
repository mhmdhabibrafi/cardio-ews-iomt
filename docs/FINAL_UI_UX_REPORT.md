# CARDIO-EWS PREMIUM UI/UX REDESIGN
## Modern Medical Command Center & Research Interface Specification

**Proyek:** Cardio-EWS (Cardiovascular Early Warning System Prototype)  
**Tujuan Penelitian:** Tugas Akhir S1 Sistem Informasi  
**Pendekatan Desain:** *Premium Healthcare SaaS Dashboard meets Modern Medical Command Center*  
**Status Implementasi:** **100% COMPLETE & VERIFIED** (14/14 Automated Tests PASS)  
**Tanggal Rilis:** 19 November 2026  

---

## 1. EXECUTIVE SUMMARY

Frontend prototipe Cardio-EWS telah selesai dirombak secara total (*complete redesign and experience transformation*) dari antarmuka dasar menjadi **Modern Medical Command Center** berkelas SaaS enterprise. Transformasi ini dirancang khusus untuk memenuhi standar demonstrasi sidang Tugas Akhir serta kesiapan evaluasi riset klinis berbasis simulasi Internet of Medical Things (IoMT).

Seluruh implementasi tetap mematuhi prinsip utama proyek:
1. **Zero Mock/Fake Frontend Data**: 100% data tanda vital, gelombang elektrokardiogram, status perangkat IoMT, insiden peringatan dini, dan log audit dialirkan secara nyata dari Fastify API, PostgreSQL, dan Server-Sent Events (SSE) stream.
2. **Zero Non-Functional Decorative Buttons**: Seluruh tombol (Play/Pause/Stop/Reset simulasi, Acknowledgment modal, Tab switching, Quick Login, Filter keparahan, Slider kecepatan, Ekspor CSV/JSON) memiliki handler fungsional dan terhubung langsung ke backend.
3. **Zero Emoji Interface**: Seluruh ikonografi antarmuka secara ketat menggunakan **Google Material Symbols Rounded** dengan mekanisme fallback SVG inline untuk keandalan jaringan lokal (*air-gapped resilience*).
4. **Strict Research Disclaimer**: Banner penafian penelitian permanen (*non-diagnostic disclaimer*) terpasang konsisten pada seluruh view sistem.
5. **Seamless Dual-Theme Support**: Dukungan penuh Clinical Dark Mode (`#0B1220`) dan Hospital Light Mode (`#F7F9FC`) dengan transisi visual halus.

---

## 2. DESIGN PHILOSOPHY & DESIGN SYSTEM

### 2.1 Filosofi dan Inspirasi Produk
- **Linear**: Kerapian layout, navigasi keyboard-friendly, spring animations (`framer-motion`), dan micro-interactions presisi tinggi.
- **Vercel Dashboard**: Hierarki informasi berbasis tipografi kontras, badge status monospaced, dan grid komponen modular.
- **Apple Health**: Visualisasi tanda vital yang bersih, kontras warna yang nyaman bagi mata klinisi, dan kemudahan membaca metrik kritis secara sekilas (*at-a-glance comprehension*).
- **Enterprise Medical Workstation**: Kanvas osiloskop ECG 250Hz dengan garis sapu dinamis (*sweep line*), pulsa kalibrasi 1mV, serta kartu tanda vital fisiologis berstandar ICU.

### 2.2 Token Desain & Palet Warna

| Token Name | Hex Code / Tailwind | Karakteristik & Penerapan |
|---|---|---|
| **Clinical Base Dark** | `#0B1220` (`bg-clinical-950`) | Latar belakang utama stasiun klinis mode gelap |
| **Clinical Surface Dark** | `#111C2E` (`bg-clinical-900`) | Kontainer kartu, sidebar, dan header panel |
| **Clinical Elevated Dark** | `#172338` (`bg-clinical-800`) | Input form, popover, dialog modal |
| **Light Canvas** | `#F7F9FC` | Latar belakang utama mode terang |
| **Light Surface** | `#FFFFFF` | Kontainer kartu dan elevasi mode terang |
| **Brand Primary Blue** | `#2563EB` / `#1D4ED8` | Aksen tombol utama, navigasi aktif, sorotan metrik |
| **Critical Red (Gawat)** | `#DC2626` / `#EF4444` | Indikasi kegawatan klinis (Takikardia, Desaturasi, Asystole) |
| **Warning Amber (Waspada)** | `#D97706` / `#F59E0B` | Peringatan dini borderline vitals, investigasi parameter |
| **Normal / Online Green** | `#059669` / `#10B981` | Status telemetri normal, perangkat online, koneksi SSE aktif |
| **Signal Unreliable Violet** | `#7C3AED` / `#8B5CF6` | Kualitas sinyal buruk, artefak gerak, lead-off |
| **Disconnected Slate** | `#64748B` | Status perangkat offline atau tidak terhubung |

### 2.3 Tipografi
- **Heading / Titles**: `Plus Jakarta Sans`, sans-serif modern dengan legibilitas tinggi pada skala display.
- **Body / Navigation**: `Inter`, standar emas tipografi antarmuka digital enterprise.
- **Clinical Telemetry & Metrics**: `Roboto Mono`, monospaced numerals untuk mencegah layout shifting saat nilai numerik tanda vital berubah pada frekuensi tinggi.

---

## 3. INVENTARIS KOMPONEN ANTARMUKA

Semua komponen dibangun secara modular pada folder `apps/dashboard/src/components/`:

### 3.1 Komponen Primitif UI (`src/components/ui/`)
1. **`MaterialIcon.tsx`**: Wrapper Google Material Symbols Rounded (`filled` support, ukuran dinamis) dilengkapi fallback SVG inline (monitor_heart, speed, notifications, neurology, science, settings, dll.) sehingga ikon tetap tampil sempurna di lingkungan tanpa akses internet.
2. **`StatusBadge.tsx`**: Label keparahan status medis (`CRITICAL`, `WARNING`, `NORMAL`, `DATA_UNRELIABLE`, `DISCONNECTED`, `RUNNING`, `PAUSED`, `STOPPED`) dengan badge dot beranimasi.
3. **`MetricCard.tsx`**: Kartu analitik dengan angka besar, label indikator, tren perubahan, dan visualisasi progress bar.
4. **`VitalSignCard.tsx`**: Kartu pemantauan tanda vital khusus klinis (Heart Rate, SpO2, Respiratory Rate, Blood Pressure, Temperature, Signal Quality) dengan status color coder, zona bahaya (*danger range*), dan indikator keparahan real-time.
5. **`EcgMonitor.tsx`**: Kanvas osiloskop elektrokardiogram 250Hz berperforma tinggi:
   - Rendering gelombang Lead II real-time via HTML5 Canvas 2D context.
   - Grid milimeter medis (kotak kecil 0.04s/0.1mV, kotak besar 0.2s/0.5mV).
   - Pulsa kalibrasi standar klinis 1 mV pada awal tracing.
   - Garis sapu dinamis (*vertical sweep bar*) beranimasi halus.
   - Status badge sinkronisasi frame rate (`250 Hz Real-Time`).
6. **`ThemeToggle.tsx`**: Pengendali tema mode ganda (Light / Dark / System) dengan segment control yang halus.
7. **`PageHeader.tsx`**: Header standar halaman dengan judul, deskripsi riset, action slot, dan protokol badge.
8. **`AnimatedTabs.tsx`**: Segmented switch beranimasi Spring dengan Framer Motion.
9. **`ConfirmDialog.tsx`**: Modal konfirmasi aksi destruktif (misal: Reset simulasi, stop darurat).

### 3.2 Komponen Layout (`src/components/layout/`)
1. **`AppSidebar.tsx`**: Sidebar navigasi dapat diciutkan (*collapsible*) dengan badge alert unacknowledged, grouping kategori (Overview, Monitoring, Research, System), profil operator, dan tombol terminasi sesi (*logout*).
2. **`AppTopbar.tsx`**: Header navigasi atas menampilkan breadcrumbs stasiun klinis, pemilih subjek virtual aktif (`SIM-001` - `SIM-005`), indikator koneksi SSE real-time (`LIVE 250Hz`), skenario aktif, switch tema instan, dan Notification Center.
3. **`NotificationCenter.tsx`**: Popover laci notifikasi krisis real-time dengan tombol tindakan cepat (*Quick Acknowledge*) dan navigasi menuju Alert Management.

---

## 4. DOKUMENTASI LENGKAP 13 MODULAR VIEWS

| Modul Antarmuka | File Path | Deskripsi & Fitur Utama |
|---|---|---|
| **01. Authentication & Gate** | `src/components/views/LoginView.tsx` | Desain split-screen editorial, preview gelombang ECG vektor, input terproteksi dengan toggle visibilitas password, pesan validasi 401, serta tombol cepat (*Quick Role Switch*) untuk Admin, Peneliti, dan Viewer. |
| **02. Executive Command Center** | `src/components/views/OverviewView.tsx` | Dashboard ringkasan eksekutif: 4 kartu metrik utama (Subjek, Perangkat Aktif, Tingkat Peringatan Kritis, Status Simulasi), visualisasi donat ECharts untuk distribusi keparahan alert, feed insiden darurat, dan matriks kesehatan 10 microservice. |
| **03. Real-Time Live Monitoring** | `src/components/views/LiveMonitorView.tsx` | Stasiun pemantauan intensif: kanvas osiloskop ECG 250Hz real-time, 6 kartu tanda vital dinamis, banner peringatan krisis darurat dengan tombol konfirmasi langsung. |
| **04. Virtual Subjects Management** | `src/components/views/SubjectsView.tsx` | Katalog 5 subjek virtual (`SIM-001` s/d `SIM-005`): demografi (usia, jenis kelamin, kondisi dasar), komparasi nilai baseline vs observasi saat ini, serta riwayat tren telemetri. |
| **05. IoMT Devices Registry** | `src/components/views/DevicesView.tsx` | Inventaris 5 perangkat sensor nirkabel (`DEV-ECG-001` - `DEV-ECG-005`): indikator baterai, versi firmware, status konektivitas, topik MQTT, serta sampling rate. |
| **06. Crisis Alert Management** | `src/components/views/AlertManagementView.tsx` | Kotak masuk insiden klinis (*Clinical Alert Inbox*): filter keparahan & status penyelesaian, pencarian instan, tabel terperinci, dan modal konfirmasi telaah klinisi (*Clinical Review Note*). |
| **07. AI Clinical Insight & Safety** | `src/components/views/AiExplanationView.tsx` | Laporan evaluasi berbasis Local LLM (Ollama) dengan fallback penalaran deterministik, timeline observasi klinis, serta banner etika pembatasan dan penafian diagnosis medis resmi. |
| **08. Simulation Controls** | `src/components/views/SimulationControlView.tsx` | Kontroler simulasi canggih: 10 kartu skenario uji fisiologis dengan label ground-truth, toolbar eksekusi (Start, Pause, Resume, Stop, Reset), slider kecepatan (0.5x s/d 5.0x), dan slider injeksi noise sinyal (0% s/d 50%). |
| **09. Research Experiment Lab** | `src/components/views/ExperimentLabView.tsx` | Laboratorium pengujian kuantitatif: pemilihan parameter pengujian batch reproduktif, matriks metrik deteksi (Precision, Recall, F1-Score, Deteksi Latensi), serta ekspor dataset CSV & JSON. |
| **10. Research Analytics** | `src/components/views/AnalyticsView.tsx` | Visualisasi analitik performa berbasis grafik ECharts: distribusi latensi pipeline deteksi, rasio kualitas sinyal (SQI), dan tabel confusion matrix evaluasi skenario. |
| **11. Research Reports & Exports** | `src/components/views/ReportsView.tsx` | Pusat pengunduhan artefak penelitian: ekspor dataset telemetri mentah, rekap log audit kriptografis, dan ringkasan evaluasi batch. |
| **12. Infrastructure Health** | `src/components/views/SystemHealthView.tsx` | Status operasional 10 layanan mikro: Fastify API, PostgreSQL, Redis, Mosquitto, Ingestion, BullMQ Worker, Signal Service, Rule Engine, Ollama, Prometheus/Grafana. |
| **13. Security Audit & Settings** | `src/components/views/SettingsView.tsx` & `AuditLogsView.tsx` | Jejak audit keamanan kriptografis (SHA-256 HMAC), katalog 14 aturan fisiologis deterministik (Rule Engine v1.0.0), preferensi tema, dan sitasi penelitian ilmiah. |

---

## 5. HASIL PENGUJIAN OTOMATIS PLAYWRIGHT (STAGE 4 E2E AUDIT)

Seluruh alur interaksi dan kepatuhan sistem telah diuji menggunakan **Playwright Automated Browser Testing Suite** (`tests/e2e/dashboard_audit.mjs`).

### 5.1 Rangkuman Hasil Pengujian

```
====================================================
  STARTING PLAYWRIGHT DASHBOARD FUNCTIONAL AUDIT    
====================================================
[✓ PASS] 1. Login Screen Rendered (Login inputs and disclaimers displayed)
[✓ PASS] 2. Invalid Credentials Rejected (Handled with 401 error message)
[✓ PASS] 3. Admin Authentication Succeeded (Logged in as ADMIN)
[✓ PASS] 4. Live Monitoring & 250Hz ECG Canvas (Canvas and vital signs telemetry active)
[✓ PASS] 5. Simulation Controls Functional (Simulator commands dispatched and state updated)
[✓ PASS] 6. Alert Management & Crisis Detection (Critical alerts displayed in clinical inbox)
[✓ PASS] 7. Alert Acknowledgment Workflow (Alert acknowledged with clinician audit trace)
[✓ PASS] 8. Subject Clinical Details & Baseline (Demographics, baseline vs current vitals rendered)
[✓ PASS] 9. AI Explanation & Medical Disclaimer (Non-diagnostic disclaimer and deterministic reasoning displayed)
[✓ PASS] 10. Experiment Laboratory Interface (Synthetic evaluation metrics and scenario selectors available)
[✓ PASS] 11. Security Audit Trail & Settings (Cryptographic audit log trail populated)
[✓ PASS] 12. Mobile Responsive Layout (375x667) (Adaptive mobile viewport validated without horizontal overflow)
[✓ PASS] 13. Logout Workflow Succeeded (Session terminated and login screen presented)
[✓ PASS] 14. RBAC Viewer Role Enforcement (Active session restricted to VIEWER)
====================================================
AUDIT FINISHED: 14/14 CHECKS PASSED (100%)
SCREENSHOTS SAVED IN: D:\TA\docs\screenshots
====================================================
```

---

## 6. BUKTI TANGKAPAN LAYAR (SCREENSHOT GALLERY)

Seluruh tangkapan layar pengujian browser telah disimpan pada direktori [docs/screenshots/](file:///d:/TA/docs/screenshots/):

1. **[01_login_view.png](file:///d:/TA/docs/screenshots/01_login_view.png)**: Layar masuk split-screen dengan preview gelombang ECG, protokol disclaimer, dan role quick-access.
2. **[02_live_monitor_desktop.png](file:///d:/TA/docs/screenshots/02_live_monitor_desktop.png)**: Osiloskop ECG 250Hz real-time, grid medis, 6 kartu tanda vital, dan banner krisis darurat.
3. **[03_simulation_controls.png](file:///d:/TA/docs/screenshots/03_simulation_controls.png)**: Panel kontrol simulator 10 skenario fisiologis dengan slider kecepatan dan injeksi noise.
4. **[04_alert_management.png](file:///d:/TA/docs/screenshots/04_alert_management.png)**: Inbox manajemen insiden peringatan dini dengan filter keparahan dan tombol telaah klinisi.
5. **[05_subject_detail.png](file:///d:/TA/docs/screenshots/05_subject_detail.png)**: Rincian demografi subjek virtual, komparasi baseline fisiologis, dan tabel tren.
6. **[06_experiment_laboratory.png](file:///d:/TA/docs/screenshots/06_experiment_laboratory.png)**: Antarmuka eksperimen kuantitatif dengan metrik Precision, Recall, F1, dan ekspor dataset.
7. **[07_settings_audit_trail.png](file:///d:/TA/docs/screenshots/07_settings_audit_trail.png)**: Matriks katalog aturan Cardio Rule Engine v1.0.0 dan pemilih tema antarmuka.
8. **[08_mobile_responsive.png](file:///d:/TA/docs/screenshots/08_mobile_responsive.png)**: Tampilan responsif pada resolusi perangkat bergerak (375x667 px) tanpa pergeseran horizontal.
9. **[09_overview_command_center.png](file:///d:/TA/docs/screenshots/09_overview_command_center.png)**: Tampilan Command Center eksekutif dengan grafik donat ECharts dan feed darurat (Dark Mode).
10. **[10_light_mode_settings.png](file:///d:/TA/docs/screenshots/10_light_mode_settings.png)**: Evaluasi katalog aturan dalam palet Hospital Light Mode.
11. **[11_light_mode_live_monitoring.png](file:///d:/TA/docs/screenshots/11_light_mode_live_monitoring.png)**: Osiloskop ECG dan telemetri klinis dalam Hospital Light Mode.
12. **[12_ai_explanation_clinical_insight.png](file:///d:/TA/docs/screenshots/12_ai_explanation_clinical_insight.png)**: Laporan insight AI dan transparansi logika deterministik.
13. **[13_analytics_research_metrics.png](file:///d:/TA/docs/screenshots/13_analytics_research_metrics.png)**: Grafik analitik ECharts untuk latensi deteksi dan rasio kualitas sinyal.
14. **[14_system_health_infrastructure.png](file:///d:/TA/docs/screenshots/14_system_health_infrastructure.png)**: Matriks status operasional 10 layanan mikro backend Cardio-EWS.

---

## 7. KESIMPULAN & KESIAPAN DEMONSTRASI AKADEMIK

Pekerjaan redesign frontend Cardio-EWS telah selesai secara paripurna sesuai dengan seluruh batasan dan instruksi teknis:
- **Kualitas Desain**: Memenuhi standar visual SaaS modern dengan micro-interactions yang mulus dan hierarki tipografi yang jelas.
- **Kesiapan Demonstrasi**: Seluruh fitur dapat didemonstrasikan secara langsung, responsif, dan interaktif di hadapan penguji sidang Tugas Akhir.
- **Integritas Etika Medis**: Penafian riset yang jelas melindungi keabsahan akademik prototipe tanpa mengklaim diagnosis klinis riil.
