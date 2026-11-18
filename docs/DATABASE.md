# DOKUMENTASI STRUKTUR BASIS DATA POSTGRESQL

## 1. ERD Ringkas dan Hubungan Entitas
```mermaid
erDiagram
    users ||--o{ audit_logs : generates
    roles ||--o{ users : has
    subjects ||--o{ simulation_sessions : participates
    subjects ||--o{ vital_readings : records
    subjects ||--o{ ecg_segments : streams
    subjects ||--o{ alerts : receives
    devices ||--o{ simulation_sessions : uses
    devices ||--o{ vital_readings : transmits
    devices ||--o{ ecg_segments : transmits
    simulation_sessions ||--o{ vital_readings : aggregates
    simulation_sessions ||--o{ ecg_segments : aggregates
    simulation_sessions ||--o{ alerts : triggers
    ecg_segments ||--o{ signal_features : analyzes
    alerts ||--o{ llm_explanations : explains
    experiment_runs ||--o{ experiment_results : produces
```

---

## 2. Definisi Tabel Utama

1. **`roles`**: Menyimpan peran RBAC (`ADMIN`, `RESEARCHER`, `VIEWER`).
2. **`users`**: Akun pengguna, hash password (bcrypt/Argon2id), dan role.
3. **`subjects`**: Profil pasien virtual (`SIM-001` s/d `SIM-005`) dengan parameter baseline fisiologis.
4. **`devices`**: Perangkat medis virtual (`DEV-ECG-001` s/d `DEV-ECG-005`), level baterai, dan waktu *last seen*.
5. **`simulation_sessions`**: Riwayat sesi simulasi aktif, parameter kecepatan, noise, dan random seed.
6. **`vital_readings`**: Data deret waktu tanda vital (HR, SpO2, RR, SBP, DBP, Temp, SQI, timestamp UTC). Memiliki indeks majemuk pada `(subject_id, timestamp DESC)` dan `uq_vital_seq (device_id, sequence_number)` untuk idempotensi.
7. **`ecg_segments`**: Segmen sinyal ECG (sampling rate 250 Hz, durasi, status sadapan, array float voltase dalam JSONB, dan checksum).
8. **`signal_features`**: Fitur hasil ekstraksi Python Signal Service (indeks R-peak, interval RR, HR, RMSSD, SDNN, dan SQI).
9. **`rule_versions`**: Definisi aturan berversi (misal: `1.0.0`) dalam JSONB untuk auditabilitas keputusan medis.
10. **`alerts`**: Peringatan klinis (NORMAL, WARNING, CRITICAL, DATA_UNRELIABLE, DISCONNECTED) beserta status acknowledgment.
11. **`llm_explanations`**: Catatan audit hasil inferensi Ollama (modelName, latencyMs, inputHash, outputJson, validationStatus).
12. **`audit_logs`**: Jejak audit seluruh aktivitas login, penghentian simulasi, dan perubahan data.
13. **`experiment_runs` & `experiment_results`**: Pengujian formal laboratorium penelitian Tugas Akhir.
14. **`system_events`**: Catatan status kesehatan infrastruktur mikroservis.
