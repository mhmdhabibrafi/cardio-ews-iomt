# METODOLOGI DAN METRIK EVALUASI PENELITIAN TUGAS AKHIR

## 1. Definisi Ground Truth dan Klasifikasi Deteksi
Setiap skenario simulasi memiliki status *Ground Truth* apriori:
- **Kondisi Normal**: Skenario SC01.
- **Kondisi Anomali (Positif)**: Skenario SC02 – SC09.

Matriks Konfusi didefinisikan sebagai:
- **True Positive (TP)**: Skenario anomali yang berhasil dideteksi sebagai `WARNING` atau `CRITICAL` oleh Rule Engine.
- **False Positive (FP)**: Skenario normal yang keliru dideteksi sebagai peringatan anomali.
- **True Negative (TN)**: Skenario normal yang konsisten dinilai sebagai `NORMAL`.
- **False Negative (FN)**: Skenario anomali yang gagal terdeteksi dan tetap dianggap `NORMAL`.

$$\text{Precision} = \frac{\text{TP}}{\text{TP} + \text{FP}}$$
$$\text{Recall} = \frac{\text{TP}}{\text{TP} + \text{FN}}$$
$$\text{F1-Score} = 2 \times \frac{\text{Precision} \times \text{Recall}}{\text{Precision} + \text{Recall}}$$

---

## 2. Metrik Kinerja Sistem dan Latensi Telemetri

Sistem mengukur metrik kuantitatif teknis secara otomatis:

1. **Detection Latency ($T_{\text{det}}$)**:
   $$T_{\text{det}} = t_{\text{alert\_generated}} - t_{\text{abnormal\_onset}}$$
   Waktu yang dibutuhkan dari saat anomali mulai dihasilkan oleh generator simulasi hingga peringatan terbit di backend.

2. **Ingestion & Processing Latency**:
   Waktu transit dari penerimaan pesan MQTT di Ingestion Service hingga selesainya ekstraksi fitur oleh Python Signal Service dan evaluasi Rule Engine.

3. **Message Packet Loss Rate**:
   $$\text{Packet Loss} = \frac{N_{\text{expected}} - N_{\text{received}}}{N_{\text{expected}}} \times 100\%$$

4. **P95 Latency**:
   Persentil ke-95 dari latensi respons API Fastify pada beban konkurensi.

5. **LLM Validation Success Rate**:
   Persentase keluaran inferensi Ollama yang lolos validasi skema Zod pada percobaan pertama tanpa memerlukan *fallback*.
