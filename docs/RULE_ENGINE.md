# SPESIFIKASI DAN ARSITEKTUR RULE ENGINE

## 1. Prinsip Desain Rule Engine
1. **Deterministik & Auditabel**: Seluruh keputusan tingkat keparahan (*severity*) dihitung murni melalui logika aturan terstruktur.
2. **Independensi Mutlak dari LLM**: Model bahasa lokal (LLM) **dilarang keras** mengubah, menimpa, atau menentukan *severity* alarm.
3. **Pemisahan Konfigurasi dan Kode Sumber**: Aturan didefinisikan dalam format JSON berversi (`rules/cardio_rules_v1.json`).

---

## 2. Kategori Tingkat Keparahan (Severity Levels)

| Severity | Definisi Klinis Simulasi | Respons Antarmuka |
|---|---|---|
| `NORMAL` | Seluruh tanda vital dan parameter ECG dalam batas normal. | Aksen Hijau / Emerald, pemantauan rutin. |
| `WARNING` | Terjadi deviasi tanda vital sedang yang berpotensi memburuk. | Aksen Kuning / Amber, notifikasi waspada. |
| `CRITICAL` | Ketidakstabilan hemodinamik parah atau kombinasi dekompensasi akut. | Aksen Merah / Rose berkedip, bunyi alarm, prioritas utama. |
| `DATA_UNRELIABLE` | Sinyal ECG terdegradasi parah atau elektroda sadapan terlepas (*Lead-off*). | Alarm denyut jantung disupresi untuk mencegah alarm palsu. |
| `DISCONNECTED` | Perangkat telemetri terputus dari jaringan MQTT/backend. | Status offline, penanda waktu terakhir terdeteksi. |

---

## 3. Mekanisme Pengendalian Alarm Tingkat Lanjut

### A. Quality Gating (Penyaringan Kualitas Sinyal)
Sebelum mengevaluasi denyut jantung, Rule Engine memeriksa status `leadOff` dan `signalQuality`. Apabila kualitas sinyal tergolong `unreliable` atau elektroda terlepas, sistem secara otomatis:
- Menetapkan status `DATA_UNRELIABLE`.
- Mensupresi alarm takikardia atau bradikardia yang berpotensi merupakan artefak bising.

### B. Evaluasi Parameter Majemuk (Compound Evaluation)
Beberapa kondisi klinis memerlukan evaluasi simultan:
- **Tachycardia with Desaturation**: $\text{HR} > 100\text{ bpm} \land \text{SpO2} < 92\% \implies \text{CRITICAL}$.
- **Hypotension with Tachypnea**: $\text{SBP} < 90\text{ mmHg} \land \text{RR} > 24\text{ rpm} \implies \text{CRITICAL}$.

### C. Persistensi Durasi (Persistence Duration)
Untuk menghindari alarm palsu sesaat (*transient spike*), setiap aturan memiliki parameter `durationSeconds`. Kondisi abnormal harus bertahan sekurang-kurangnya selama durasi tersebut pada jendela observasi sebelum memicu peringatan.

### D. Histeresis & Alert Cooldown (Anti-Flapping)
- **Histeresis**: Menggunakan batas toleransi 3% untuk mencegah fluktuasi alarm di sekitar ambang batas.
- **Cooldown**: Setelah suatu peringatan terpicu, sistem menerapkan jeda (*cooldown*) 15 detik untuk menghindari banjir duplikasi alarm, kecuali apabila terjadi eskalasi keparahan (misalnya dari `WARNING` melonjak ke `CRITICAL`).
