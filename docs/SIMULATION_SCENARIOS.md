# SPESIFIKASI 10 SKENARIO SIMULASI IoMT

Dokumen ini mendefinisikan trajektori fisiologis sintetis untuk 10 skenario klinis wajib yang didukung oleh simulator `services/simulator`.

---

### SC01. Normal Physiological State
- **Tujuan**: Memvalidasi kestabilan sistem pada subjek dengan parameter hemodinamik normal.
- **Trajektori Parameter**:
  - Heart Rate: 72 – 78 bpm (dengan Respiratory Sinus Arrhythmia halus).
  - SpO2: 97 – 99%.
  - Respiratory Rate: 14 – 18 rpm.
  - Blood Pressure: 118/78 – 122/82 mmHg.
  - Body Temp: 36.6 – 37.0 °C.
  - ECG Noise: Minimal (< 5%).
- **Ground Truth Expected**: `NORMAL`.

---

### SC02. Tachycardia (Takikardia Fisiologis / Patologis)
- **Tujuan**: Memvalidasi deteksi ambang batas denyut jantung tinggi bertahap.
- **Trajektori Parameter**:
  - Heart Rate: Meningkat bertahap dari 75 bpm menuju 130 bpm dalam rentang waktu 30 detik.
  - SpO2: 96 – 98% (stabil).
  - Respiratory Rate: 16 – 20 rpm.
  - Blood Pressure: 125/82 mmHg.
- **Ground Truth Expected**: `WARNING` (apabila HR > 100 bpm) dan `CRITICAL` (apabila HR >= 140 bpm).

---

### SC03. Bradycardia (Bradikardia Bertahap)
- **Tujuan**: Memvalidasi deteksi penurunan denyut jantung di bawah batas aman.
- **Trajektori Parameter**:
  - Heart Rate: Menurun dari baseline (75 bpm) menuju 42 bpm dalam waktu 30 detik.
  - SpO2: 95 – 97%.
  - Blood Pressure: 105/68 mmHg.
- **Ground Truth Expected**: `WARNING` (apabila HR < 50 bpm) dan `CRITICAL` (apabila HR <= 40 bpm).

---

### SC04. Tachycardia with Desaturation (Distres Pernapasan / Hipoksemia Akut)
- **Tujuan**: Memvalidasi evaluasi aturan majemuk (*compound rule*) di mana takikardia dan hipoksemia terjadi serentak.
- **Trajektori Parameter**:
  - Heart Rate: Meningkat dari 75 bpm menuju 125 bpm dalam 25 detik.
  - SpO2: Menurun dari 98% menuju 86% dalam 25 detik.
  - Respiratory Rate: Meningkat menuju 26 rpm.
- **Ground Truth Expected**: `CRITICAL` (terpicu oleh `RULE_COMPOUND_TACHY_DESAT`).

---

### SC05. Irregular Rhythm (Aritmia & Variabilitas RR Tinggi)
- **Tujuan**: Memverifikasi bahwa simulator menghasilkan variasi interval antar R-peak yang tidak teratur, bukan sekadar mengubah angka HR statis.
- **Trajektori Parameter**:
  - Jitter Interval RR: +/- 40% deviasi dinamis.
  - Heart Rate Efektif: 85 – 100 bpm fluktuatif.
  - Signal Quality: `good` atau `fair`.
- **Ground Truth Expected**: `WARNING`.

---

### SC06. Hypotension with Tachypnea (Syok Hipovolemik / Hemodinamik)
- **Tujuan**: Memvalidasi respons sistem terhadap kolaps tekanan darah disertai kompensasi takipnea.
- **Trajektori Parameter**:
  - Systolic BP: Menurun dari 120 mmHg menuju 82 mmHg (< 90 mmHg).
  - Diastolic BP: Menurun menuju 52 mmHg.
  - Respiratory Rate: Meningkat dari 16 rpm menuju 28 rpm (> 24 rpm).
  - Heart Rate: Mengalami kompensasi takikardia ringan (+10 bpm).
- **Ground Truth Expected**: `CRITICAL` (terpicu oleh `RULE_COMPOUND_HYPOTENSION_TACHYPNEA`).

---

### SC07. Poor ECG Quality / Motion Artifact / Lead-Off
- **Tujuan**: Menguji mekanisme *Quality Gating* agar sistem tidak memicu alarm takikardia/bradikardia palsu akibat degradasi sinyal.
- **Trajektori Parameter**:
  - Noise Level: > 70% artefak gerak (*motion artifact*) dan interferensi frekuensi tinggi.
  - Lead Status: Berganti antara `ATTACHED` dan `DISCONNECTED` (flatline).
  - Signal Quality Index: `unreliable`.
- **Ground Truth Expected**: `DATA_UNRELIABLE` (alarm denyut jantung disupresi).

---

### SC08. Network Disturbance (Gangguan Jaringan Telemetri)
- **Tujuan**: Menguji ketahanan pipeline terhadap latensi, kehilangan paket data, dan kondisi offline.
- **Trajektori Parameter**:
  - Jitter Latensi: Disimulasikan hingga 2000 ms.
  - Packet Drop: Simulasikan kehilangan paket 30%.
  - Device Connection: `OFFLINE` pada detik ke-15 hingga detik ke-35.
- **Ground Truth Expected**: `DISCONNECTED` selama periode *dropout*.

---

### SC09. Progressive Deterioration (Perburukan Progresif Multisistem)
- **Tujuan**: Mengukur latensi deteksi sistem terhadap perburukan bertahap dari kondisi normal menuju kritis.
- **Trajektori Parameter**:
  - Detik 0 – 15: Fase stabil (Normal).
  - Detik 15 – 40: Muncul takikardia progresif (HR -> 115 bpm).
  - Detik 40 – 70: Timbul desaturasi (SpO2 -> 86%) dan hipotensi (SBP -> 84 mmHg).
  - Detik 70+: Ketidakstabilan hemodinamik kritis menyeluruh.
- **Ground Truth Expected**: Transisi `NORMAL` -> `WARNING` -> `CRITICAL`.

---

### SC10. Clinical Recovery (Pemulihan Parameter Fisiologis)
- **Tujuan**: Menguji kemampuan histeresis dan pemulihan status ke `NORMAL` tanpa osilasi alarm (*flapping*).
- **Trajektori Parameter**:
  - Berawal dari kondisi abnormal (HR 125 bpm, SpO2 89%, SBP 88 mmHg).
  - Berangsur-angsur kembali menuju baseline normal (HR 75, SpO2 98, SBP 120) dalam rentang 40 detik.
- **Ground Truth Expected**: Transisi `CRITICAL` -> `WARNING` -> `NORMAL`.
