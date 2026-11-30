# Cardio-EWS ESP32 IoMT Hardware Node (`firmware/esp32-cardio-node`)

Firmware prototipe perangkat keras IoMT non-invasif berbasis **ESP32** untuk tugas akhir:  
*"Rancang Bangun Sistem Informasi Peringatan Dini Pasien Kardiovaskular Non-ICU Berbasis IoMT dengan Rule Engine dan Local LLM."*

> [!CAUTION]
> **PERINGATAN KESELAMATAN ELEKTRIKAL WAJIB:**  
> Ketika elektroda **AD8232** ditempelkan pada tubuh manusia, ESP32 **WAJIB ditenagai baterai Li-Po 3.7V / powerbank terisolasi**. **DILARANG KERAS** menghubungkan ESP32 ke charger listrik PLN 220V atau laptop yang sedang terhubung ke stopkontak untuk mencegah bahaya kebocoran arus listrik (*mains leakage*).

---

## 1. Daftar Komponen (Bill of Materials)

| No | Komponen | Jumlah | Fungsi | Estimasi Harga |
|---:|---|---:|---|---:|
| 1 | **ESP32 DevKit V1 (30/38 pin)** | 1 | Mikrokontroler Wi-Fi, ADC 12-bit, I2C, pengiriman JSON | ~Rp65.000 |
| 2 | **Modul ECG AD8232** (+ kabel 3-lead & elektroda) | 1 | Akuisisi sinyal ECG 1-sadapan (250 Hz) & deteksi `Lead-Off` | ~Rp55.000 |
| 3 | **Modul Sensor MAX30102** | 1 | Pengukuran optik SpO2 (%) & detak jantung (PPG) | ~Rp35.000 |
| 4 | **Sensor Suhu MLX90614** *(atau MAX30205)* | 1 | Pengukuran suhu kulit/tubuh (°C) | ~Rp60.000 |
| 5 | **OLED 0.96" I2C (SSD1306)** | 1 | Layar status lokal (HR, SpO2, Suhu, Wi-Fi, Lead-Off) | ~Rp30.000 |
| 6 | **Baterai Li-Po 3.7V 1000mAh + Modul TP4056 + Sakelar** | 1 set | Catu daya portabel terisolasi & aman | ~Rp40.000 |
| 7 | **Casing 3D-Print / Akrilik + Kabel Jumper** | 1 set | Kemasan prototipe rapi (~10 × 6 × 2,5 cm) | ~Rp30.000 |

---

## 2. Skema Wiring Pin-per-Pin (ESP32)

| Modul / Sensor | Pin Modul | Pin ESP32 | Keterangan |
|---|---|---|---|
| **AD8232 (ECG)** | `3.3V` / `GND` | `3V3` / `GND` | Tegangan kerja 3.3V |
| **AD8232 (ECG)** | `OUTPUT` | `GPIO 34` | ADC1_CH6 (aman dipakai bersamaan dengan Wi-Fi) |
| **AD8232 (ECG)** | `LO+` | `GPIO 32` | Deteksi elektroda positif lepas |
| **AD8232 (ECG)** | `LO-` | `GPIO 33` | Deteksi elektroda negatif lepas |
| **MAX30102 (SpO2)** | `VIN` / `GND` | `3V3` / `GND` | Bus I2C (Alamat default `0x57`) |
| **MAX30102 (SpO2)** | `SDA` / `SCL` | `GPIO 21` / `GPIO 22` | I2C paralel |
| **MLX90614 (Suhu)** | `VIN` / `GND` | `3V3` / `GND` | Bus I2C (Alamat default `0x5A`) |
| **MLX90614 (Suhu)** | `SDA` / `SCL` | `GPIO 21` / `GPIO 22` | I2C paralel |
| **OLED SSD1306** | `VCC` / `GND` | `3V3` / `GND` | Bus I2C (Alamat default `0x3C`) |
| **OLED SSD1306** | `SDA` / `SCL` | `GPIO 21` / `GPIO 22` | I2C paralel |

---

## 3. Pustaka Arduino IDE yang Diperlukan

Instal pustaka berikut melalui **Arduino IDE -> Library Manager**:
1. `ArduinoJson` (v6.x) by Benoit Blanchon
2. `SparkFun MAX3010x Pulse and Proximity Sensor Library`
3. `Adafruit MLX90614 Library`
4. `Adafruit SSD1306` & `Adafruit GFX Library`

---

## 4. Cara Menjalankan dengan Server Cardio-EWS

1. Pastikan server lokal **Cardio-EWS** aktif (`Signal Service :8001`, `Fastify API :4000`, `Dashboard :3000`).
2. Cek IP LAN laptop Anda (`ipconfig` di Windows), lalu ubah `WIFI_SSID`, `WIFI_PASSWORD`, dan `API_BASE_URL` di [cardio_ews_node.ino](file:///d:/TA/firmware/esp32-cardio-node/cardio_ews_node.ino).
3. Flash firmware ke ESP32 melalui USB -> **cabut USB** -> nyalakan ESP32 menggunakan **baterai Li-Po**.
4. Buka Dashboard (`http://localhost:3000`), pilih subjek `SIM-001` (`DEV-ECG-001`), dan amati gelombang ECG 250 Hz serta tanda vital asli mengalir real-time melalui **Signal Service -> Rule Engine -> Dashboard**!
