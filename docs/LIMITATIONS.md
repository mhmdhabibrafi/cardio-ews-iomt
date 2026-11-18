# BATASAN SISTEM DAN KLAIM PENELITIAN (LIMITATIONS)

Dokumen ini mendokumentasikan secara transparan seluruh batasan teknis dan akademis prototipe Cardio-EWS:

---

## 1. Batasan Data dan Validasi Klinis
1. **Bukan Perangkat Medis Terdaftar**: Cardio-EWS adalah prototipe penelitian akademik untuk Tugas Akhir S1 Sistem Informasi dan **TIDAK** ditujukan atau disertifikasi untuk diagnosis klinis pada manusia.
2. **Data Sintetis Virtual**: Seluruh sinyal ECG dan tanda vital dihasilkan melalui pemodelan matematika simulasi. Sistem belum diuji atau divalidasi pada subjek manusia sungguhan di lingkungan rumah sakit.
3. **Ambang Batas Simulasi**: Nilai ambang batas (*thresholds*) yang digunakan pada Rule Engine v1.0 ditujukan untuk pengujian fungsional perangkat lunak, bukan sebagai panduan triase resmi.

---

## 2. Batasan Ekstraksi Sinyal
1. **Konfigurasi Satu Sadapan**: Analisis dilakukan pada ECG 1 Sadapan (Lead I), yang memiliki keterbatasan inheren dibandingkan 12-lead ECG diagnostik standar rumah sakit (tidak dapat mendiagnosis iskemia regional atau elevasi segmen ST multiaxis).
2. **Ketergantungan Kualitas Sinyal**: Pada artefak bising ekstrim (misal: artefak gerak otot berat tanpa filter grounding fisik), akurasi detektor puncak gelombang R mengalami degradasi terukur, yang secara sadar ditangani melalui penetapan status `DATA_UNRELIABLE`.

---

## 3. Batasan Inferensi Model Bahasa Lokal (LLM)
1. **Non-Diagnostik**: LLM lokal hanya bertindak sebagai narator data terstruktur dan dibatasi oleh system prompt ketat agar tidak memberikan opini diagnosis definitif.
2. **Kebutuhan Komputasi Host**: Model 3B parameter membutuhkan alokasi memori RAM/VRAM sekitar 2.5 – 4.0 GB. Pada perangkat keras terbatas tanpa akselerasi GPU, latensi inferensi dapat mencapai 2 – 5 detik per ringkasan.

---

## 4. Batasan Infrastruktur Host Saat Ini
1. **Host Docker Engine**: Mesin pengembangan Windows saat ini tidak memiliki daemon Docker Desktop dalam PATH sistem. Oleh karena itu, pengujian containerized diverifikasi melalui validasi sintaks Dockerfile dan Compose, sementara pengujian end-to-end langsung dijalankan melalui Dual-Run Native Engine.
