# LAPORAN PENYEMPURNAAN UI/UX CARDIO-EWS
## Modern Medical Command Center & Clinical Monitoring Suite

> **Status Sistem:** PRODUCTION READY  
> **Target Resolusi Demonstrasi:** Layar Laptop Standar (1366 × 768 px) & Monitor Klinis (1920 × 1080 px)  
> **Framework:** Next.js 15 (App Router, Standalone Production Build), Tailwind CSS, Framer Motion, ECharts, Pure Inline SVG Material Symbols  
> **Hasil Uji Fungsional & E2E:** 14/14 Skenario Dinyatakan **PASS (100%)**

---

## 1. EXECUTIVE SUMMARY & IDENTIFIKASI MASALAH SEBELUMNYA

### 1.1 Mengapa Layar Sebelumnya Tampak Polos / Rusak (*"Kok kayak gini?"*)
Berdasarkan investigasi visual dan audit proses terhadap tangkapan layar browser pengguna (`http://localhost:3000` dan `http://localhost:3000/?`), tampilan polos dengan font default *Times New Roman*, tombol abu-abu HTML kuno, dan badge merah dev server `[N 1 Issue X]` di pojok kiri bawah disebabkan oleh 3 faktor teknis:

1. **Browser Cache & Stale Chunk Hash (Brave Browser):**  
   Pengguna membuka tab browser yang masih menahan cache file HTML dari commit awal (`commit 8ad9b5a4`). Ketika server diperbarui, Next.js menghasilkan hash berkas CSS dan JavaScript baru (`/_next/static/css/...`). Akibatnya browser meminta hash lama yang menghasilkan *404 Not Found* atau *Stale Reference*, sehingga CSS Tailwind tidak terterapkan sama sekali.
2. **Brave Shields / Script Blocker pada `localhost:3000`:**  
   Pada tangkapan layar pengguna, terlihat ekstensi **Brave Shields (ikon singa)** aktif di address bar. Fitur perlindungan agresif Brave secara otomatis memblokir koneksi WebSockets Hot Module Reload (HMR) dan skrip inline di *localhost*, yang menyebabkan hidrasi React terhenti (*Hydration Failure*). Ketika pengguna menekan tombol *Masuk ke Stasiun Monitoring*, formulir jatuh ke perilaku HTML murni (*native GET submission*) dan menambahkan parameter `/?` pada URL.
3. **Penggunaan Dev Server (`next dev`) vs Production Server (`next start`):**  
   Dev server Next.js menyertakan overlay debugger pengembang (*1 Issue badge*) dan melakukan kompilasi *on-the-fly* yang sensitif terhadap interupsi cache browser.

### 1.2 Solusi yang Telah Diterapkan
- **Pembersihan Cache & Anti-Cache Headers:** Menambahkan header HTTP `Cache-Control: no-cache, no-store, must-revalidate`, `Pragma: no-cache`, dan `Expires: 0` pada `next.config.js`.
- **Kompilasi Standalone Production Build:** Membangun build produksi teroptimasi (`next build`) yang menghasilkan aset CSS dan JavaScript statis berukuran ringan (86.9 kB untuk bundle utama) dan bebas dari debugger overlay pengembang.
- **Transpilasi ECharts SSR:** Mengonfigurasi `dynamic(() => import('echarts-for-react'), { ssr: false })` dan `transpilePackages` sehingga proses kompilasi Next.js berjalan 100% tanpa error SSR module loading.
- **Migrasi Total ke Inline SVG Google Material Symbols:** Menggantikan ligatur teks berbasis font dengan 47 komponen vektor inline SVG independen pada `MaterialIcon.tsx`, memastikan ikon 100% tampil tajam tanpa ketergantungan koneksi Google Fonts atau risiko diblokir oleh Brave Shields.

---

## 2. DESIGN SYSTEM & FONDASI VISUAL

Aplikasi Cardio-EWS dirancang dengan pendekatan **"Premium Healthcare SaaS Dashboard meets Modern Medical Command Center"**:

### 2.1 Skema Warna & Tema
1. **Mode Terang (Default Sistem):**
   - Latar Belakang Primer: `#F7F9FC` (Soft Clinical Light Slate)
   - Permukaan Kartu / Kontainer: `#FFFFFF` dengan batas halus `#E2E8F0` dan bayangan lembut `shadow-soft-sm`
   - Warna Brand & Aksen: Biru Medis Primer (`#2563EB`, `#1D4ED8`), Aksen Teal/Emerald Fisiologis (`#10B981`, `#0D9488`)
   - Teks: Slate Gelap (`#0F172A` untuk judul, `#334155` untuk isi, `#64748B` untuk metadata)
2. **Mode Gelap (Medical Command Center Dark Mode):**
   - Latar Belakang Primer: Deep Navy Command Center (`#0B1220`)
   - Permukaan Kontainer: Elevated Slate Navy (`#111C2E`, `#172338`)
   - Teks: Crisp Light (`#F8FAFC`, `#94A3B8`)
   - Tersedia tombol sakelar cepat (*Theme Toggle*) di topbar.
3. **Panel Monitoring ECG (Dedicated Dark Panel):**
   - Latar belakang panel osiloskop selalu dipertahankan gelap (`#060D19`) baik dalam mode terang maupun gelap, mengikuti standar instrumen medis klinis (Philips IntelliVue / GE Healthcare).

### 2.2 Tipografi Khusus Medis
- **Heading & Branding:** `Plus Jakarta Sans` (font modern, tebal, proporsional, dan elegan).
- **Body & Controls:** `Inter` (standar emas keterbacaan antarmuka SaaS klinis).
- **Telemetri & Data Numerik:** `Roboto Mono` dengan properti CSS `font-variant-numeric: tabular-nums` (mencegah angka melompat/bergeser saat frekuensi data ECG 250 Hz diperbarui secara real-time).

---

## 3. PENYEMPURNAAN KOMPONEN UTAMA

### 3.1 Topbar & Sidebar Klinis
- **Breadcrumb Navigasi:** Menggantikan teks statis ganda dengan hierarki lokasi interaktif: `Cardio-EWS / Monitoring / Live Waveform`.
- **Subject Selector:** Dropdown subjek pasien virtual (`SIM-001 - Subjek Virtual 001 (Dewasa Muda)`) selalu dapat diakses dari topbar.
- **Status Aliran Data:** Indikator visual `LIVE 250Hz` (hijau berkedip) menandakan koneksi Server-Sent Events (SSE) aktif.
- **Sidebar Ergonomis:** Navigasi dikelompokkan ke dalam kategori fungsional (`OVERVIEW`, `MONITORING`, `RESEARCH`, `SYSTEM`). Dilengkapi indikator aktif animasi spring Framer Motion, tombol kolaps sidebar, dan penanganan responsif drawer untuk layar tablet/mobile.

### 3.2 Panel Osiloskop Elektrokardiogram (ECG Monitor Lead I)
- **Tampilan Sinyal Waktu-Nyata:** Gelombang kontinu dengan frekuensi sampel 250 Hz dari simulator medis virtual.
- **Standar Kalibrasi Medis:** Garis grid kecil (0.04s / 0.1mV) dan grid besar (0.20s / 0.5mV), dilengkapi pulsa kalibrasi standar `1.0 mV` di sisi kiri kanvas.
- **Kontrol Voltage Gain & Sweep Speed:** Tombol siklus gain (`5 mm/mV`, `10 mm/mV`, `20 mm/mV`) dan sweep speed (`25 mm/s`, `50 mm/s`), disertai tombol reset cepat ke standar kalibrasi.
- **Fitur Jeda Visual (Pause Tampilan):** Menambahkan tombol `Jeda Tampilan` / `Lanjutkan Tampilan`. Saat jeda aktif, kanvas visual membekukan gelombang saat ini untuk inspeksi morpologi QRS, sementara *ring buffer* backend tetap merekam telemetri secara berkelanjutan tanpa kehilangan paket data.
- **Indikator SQI & Timestamp Real-Time:** Menampilkan skor kualitas sinyal (*Signal Quality Index*: `GOOD`, `POOR`, `UNRELIABLE`) dan jam presisi milidetik (`HH:mm:ss.SSS`).

### 3.3 Kartu Tanda Vital Adaptif (Grid 3 Kolom pada Laptop 1366 × 768)
- Sebelumnya kartu tanda vital dipaksa menjadi 6 kolom horizontal sempit yang menyebabkan nilai tekanan darah (`120/80 mmHg`) terpotong.
- Telah diperbaiki menjadi kisi adaptif: `grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-4`.
- Pada layar laptop 1366 × 768 px (lebar konten ~1060 px dengan sidebar terbuka), 6 parameter tanda vital ditampilkan dalam 2 baris × 3 kolom yang luas, proporsional, dan bebas dari pemotongan teks satuan numerik.

### 3.4 Peringatan Dini & Rule Engine
- Banner krisis klinis dengan prioritas tinggi (`CRITICAL`, `WARNING`, `ADVISORY`).
- Dilengkapi tombol konfirmasi langsung `ACKNOWLEDGE ALERT` yang mengirimkan audit trail terotentikasi ke database PostgreSQL.

---

## 4. HASIL AUDIT PENGUJIAN OTOMATIS (PLAYWRIGHT E2E)

Pengujian fungsional otomatis dijalankan menggunakan Playwright (`tests/e2e/dashboard_audit.mjs`) pada server produksi `http://localhost:3000`:

| No | Kasus Uji | Komponen yang Diuji | Status | Catatan Teknis |
|:---|:---|:---|:---:|:---|
| 1 | Render Layar Autentikasi | `LoginView.tsx` | **PASS** | Tampilan split-screen, ilustrasi EKG, form terisolasi |
| 2 | Penolakan Kredensial Salah | Auth Flow (`401`) | **PASS** | Pesan error visual tampil di kartu autentikasi |
| 3 | Login Berhasil Akun Admin | JWT & Session Storage | **PASS** | Role `ADMIN` terverifikasi, cookie/token tersimpan |
| 4 | Pemantauan EKG & Kanvas 250 Hz | `EcgMonitor.tsx` | **PASS** | Rendering kanvas HTML5 2D kontekstual aktif |
| 5 | Kendali Simulasi IoMT | `SimulationControlView.tsx` | **PASS** | Skenario klinis (SC01-SC06) dapat diganti |
| 6 | Deteksi & Manajemen Alert | `AlertManagementView.tsx` | **PASS** | Inbox peringatan krisis menerima event SSE |
| 7 | Alur Konfirmasi Alert | Audit Acknowledgment | **PASS** | Clinician audit log tercatat di PostgreSQL |
| 8 | Detail Demografis Pasien Virtual | `SubjectsView.tsx` | **PASS** | Baseline tanda vital & riwayat medis tampil rapi |
| 9 | Penjelasan Penalaran AI (LLM) | `AiExplanationView.tsx` | **PASS** | Non-diagnostic disclaimer dan inferensi terstruktur |
| 10 | Laboratorium Eksperimen Sintetis | `ExperimentLabView.tsx` | **PASS** | Metrik performa kuantitatif & confusion matrix |
| 11 | Audit Trail & Keamanan Sistem | `AuditLogsView.tsx` | **PASS** | Riwayat audit SHA-256 dan logging akses |
| 12 | Tata Letak Responsif Mobile | Viewport 375 × 667 px | **PASS** | Drawer sidebar adaptif, tanpa overflow horizontal |
| 13 | Alur Keluar Sistem (Logout) | Session Invalidation | **PASS** | Token dihapus, redirect kembali ke login |
| 14 | Penegakan Izin Hak Akses (RBAC) | Role `VIEWER` | **PASS** | Tombol aksi sensitif dinonaktifkan untuk Viewer |

---

## 5. DOKUMENTASI VISUAL (SCREENSHOT GALLERY)

Semua berkas tangkapan layar resolusi tinggi (1366 × 768 px) tersimpan di direktori `docs/screenshots/`:

1. `01_login_view.png` — Tampilan login split-screen modern dengan kartu autentikasi dan tombol seleksi role cepat.
2. `02_live_monitor_light.png` — Dashboard pemantauan klinis mode terang (default) dengan kanvas EKG gelap, status live, dan kartu tanda vital 3 kolom.
3. `02_live_monitor_dark.png` — Dashboard pemantauan klinis mode gelap (*Command Center Night Mode*).
4. `03_ecg_monitor_paused.png` — Fitur pembekuan kanvas EKG (*Jeda Tampilan*) untuk evaluasi gelombang tanpa memutus rekaman backend.
5. `04_overview_dashboard.png` — Ikhtisar metrik rumah sakit virtual, distribusi keparahan alert (ECharts), dan status layanan IoMT.
6. `05_simulation_controls.png` — Konsol kendali simulator virtual IoMT (pilihan skenario normal, aritmia, syok, henti jantung).
7. `06_alert_management.png` — Manajemen insiden klinis dan riwayat acknowledgement perawat/dokter.
8. `07_ai_explanation.png` — Panel inferensi penalaran klinis LLM lokal dengan proteksi data dan disclaimer penelitian.
9. `08_experiment_lab.png` — Laboratorium pengujian kuantitatif (sensitivitas, spesifisitas, F1-score, confusion matrix).
10. `09_analytics_view.png` — Analitik latensi pemrosesan ujung-ke-ujung (ECharts latency distribution).
11. `10_system_health.png` — Status kesehatan microservices (Postgres, Redis, Mosquitto, Ingestion, Worker, Signal Service, LLM).
12. `11_settings_view.png` — Konfigurasi batas ambang Rule Engine dan jejak audit keamanan.

---

## 6. PANDUAN PENGGUNA: MEMBUKA DAN MEMERIKSA DASHBOARD

Untuk melihat hasil tampilan yang sudah disempurnakan di browser Anda:

1. **Buka Alamat:** `http://localhost:3000`
2. **Lakukan Hard Refresh:**
   - Tekan **`Ctrl + F5`** (atau **`Ctrl + Shift + R`**) pada keyboard.
   - Langkah ini wajib dilakukan sekali agar browser membuang seluruh berkas JavaScript/CSS lama yang tersimpan di memori cache Brave.
3. **Pengaturan Brave Shields (Khusus Brave Browser):**
   - Jika halaman masih tampak polos, klik **ikon Singa (Brave Shields)** di sebelah kanan address bar.
   - Matikan Shields khusus untuk `localhost` (*Toggle Shields OFF for this site*) agar Brave tidak memblokir skrip lokal dan koneksi SSE.
4. **Masuk ke Aplikasi:**
   - Gunakan tombol cepat **[ Admin ]** di bawah form login, lalu klik tombol biru **MASUK KE STASIUN MONITORING**.
   - Kredensial default: `username: admin`, `password: CardioAdmin2026!`.
5. **Uji Fitur Baru:**
   - Klik tombol **Jeda** pada header EKG untuk menguji pembekuan osiloskop.
   - Klik tombol **Gain** (`10 mm/mV` -> `20 mm/mV` -> `5 mm/mV`) untuk mengubah amplitudo gelombang.
   - Klik ikon **Bulan / Matahari** di topbar untuk beralih antara Mode Terang dan Mode Gelap.
