# METODOLOGI PEMROSESAN SINYAL ELEKTROKARDIOGRAM (ECG)

## 1. Spesifikasi Teknis Sinyal
- **Sadapan**: 1 Sadapan (Lead I).
- **Frekuensi Sampling (Fs)**: 250 Hz (default, dapat dikonfigurasi).
- **Format Amplitudo**: Millivolt (mV).
- **Panjang Segmen**: 2.0 – 5.0 detik per segmen streaming.

---

## 2. Pipeline Pemfilteran Digital (Filtering Pipeline)

Sinyal ECG mentah mengalami serangkaian tahapan pemfilteran menggunakan `scipy.signal`:

### A. Bandpass Filtering (0.5 – 40.0 Hz)
- **Tipe Filter**: Butterworth IIR orde 3 dua arah (*zero-phase forward-backward filter* via `scipy.signal.filtfilt`).
- **Frekuensi Cutoff Bawah**: 0.5 Hz untuk mengeliminasi pergeseran garis dasar (*baseline wander*) akibat pergerakan dinding dada saat respirasi.
- **Frekuensi Cutoff Atas**: 40.0 Hz untuk menekan bising elektromiogram (EMG) frekuensi tinggi dan interferensi radio.

### B. Powerline Notch Filter (50 Hz)
- **Tipe Filter**: Digital IIR Notch filter dengan faktor kualitas $Q = 30$.
- **Fungsi**: Meredam dengung jaringan listrik frekuensi jala-jala 50 Hz.

---

## 3. Deteksi Gelombang R-Peak (Algoritma Pan-Tompkins)

Deteksi puncak QRS dilakukan melalui langkah algoritma klasik Pan & Tompkins (1985):
1. **Diferensiasi Derivatif**: $y[n] = \frac{1}{8} (2x[n] + x[n-1] - x[n-3] - 2x[n-4])$ untuk menonjolkan kemiringan tajam gelombang R.
2. **Pengkuadratan Amplitudo (Squaring)**: $y[n] = (x[n])^2$ guna menghasilkan nilai positif dan memperbesar respons puncak R.
3. **Integrasi Jendela Bergerak (Moving Window Integration)**: Jendela integrasi selebar 120 ms ($N = 0.12 \times F_s$) untuk merangkum energi kompleks QRS.
4. **Penentuan Puncak & Refinemen Titik Maksimum**: Pencarian puncak pada radius 60 ms dari sinyal asli yang telah difilter.

---

## 4. Ekstraksi Metrik Variabilitas Denyut Jantung (HRV)

Dari deret indeks R-peak $\{r_1, r_2, \dots, r_k\}$, dihitung:
- **Interval RR**: $RR_i = \frac{r_{i+1} - r_i}{F_s} \times 1000 \text{ ms}$
- **Rata-rata Interval RR ($RR_{\text{mean}}$)**: $\frac{1}{K} \sum_{i=1}^K RR_i$
- **Estimasi Heart Rate ($HR$)**: $\text{HR} = \frac{60000}{RR_{\text{mean}}} \text{ bpm}$
- **Standar Deviasi Interval RR (SDNN)**: $\sqrt{\frac{1}{K-1} \sum_{i=1}^K (RR_i - RR_{\text{mean}})^2}$
- **Root Mean Square of Successive Differences (RMSSD)**: $\sqrt{\frac{1}{K-1} \sum_{i=1}^{K-1} (RR_{i+1} - RR_i)^2}$

---

## 5. Penilaian Kualitas Sinyal (Signal Quality Index / SQI)

Kualitas sinyal diklasifikasikan ke dalam 4 tingkatan:
1. **Lead-Off / Datar**: Terdeteksi jika standar deviasi $\sigma < 0.035\text{ mV}$ atau rentang puncak-ke-puncak $< 0.08\text{ mV}$. Kualitas ditetapkan sebagai `unreliable` dan status `leadOff = true`.
2. **Kurtosis SQI ($kSQI$)**: Kurtosis dihitung dari momen ke-4 sinyal:
   $$kSQI = \frac{\frac{1}{N}\sum_{i=1}^N (x_i - \bar{x})^4}{\sigma^4}$$
   - $kSQI > 5.0$ dan $\sigma < 0.6 \implies \text{good}$
   - $kSQI > 3.0$ dan $\sigma < 0.9 \implies \text{fair}$
   - $kSQI > 2.0 \implies \text{poor}$
   - $kSQI \le 2.0 \implies \text{unreliable}$
