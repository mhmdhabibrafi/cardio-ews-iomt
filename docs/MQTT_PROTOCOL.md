# SPESIFIKASI PROTOKOL TELEMETRI MQTT

## 1. Topologi Topik Berversi
Semua pesan telemetri menggunakan prefix `cardio/v1/`:

- **Tanda Vital**: `cardio/v1/devices/{deviceId}/vitals`
- **Segmen ECG**: `cardio/v1/devices/{deviceId}/ecg`
- **Status Perangkat**: `cardio/v1/devices/{deviceId}/status`
- **Kendali Simulasi**: `cardio/v1/simulation/control`

---

## 2. Struktur Envelope Pesan Standar

Setiap pesan telemetri yang dikirimkan wajib dibungkus dalam amplop standar:

```json
{
  "schemaVersion": "1.0",
  "messageId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "deviceId": "DEV-ECG-001",
  "subjectId": "SIM-001",
  "simulationSessionId": "f9e8d7c6-b5a4-3210-fedc-ba0987654321",
  "timestamp": "2026-03-31T08:30:00.000Z",
  "sequenceNumber": 1042,
  "payload": { ... }
}
```

---

## 3. Spesifikasi Payload Telemetri

### A. Payload Tanda Vital (`vitals`)
```json
{
  "heartRate": 75,
  "spO2": 98,
  "respiratoryRate": 16,
  "systolicBp": 120,
  "diastolicBp": 80,
  "bodyTemperature": 36.8,
  "signalQuality": "good",
  "deviceStatus": "ONLINE"
}
```

### B. Payload Segmen ECG (`ecg`)
```json
{
  "samplingRate": 250,
  "amplitudeUnit": "mV",
  "sampleCount": 500,
  "samples": [0.02, 0.05, 0.12, 1.25, -0.21, 0.04, ...],
  "leadStatus": "ATTACHED",
  "signalQuality": "good",
  "durationSeconds": 2.0
}
```

### C. Payload Status Perangkat (`status`)
```json
{
  "status": "ONLINE",
  "leadStatus": "ATTACHED",
  "batteryLevelPercent": 95,
  "uptimeSeconds": 3600,
  "firmwareVersion": "v1.0.0-sim"
}
```

---

## 4. Parameter Keamanan Broker
- **Kredensial**: Username `cardio_simulator` dan password terlindungi pada `mosquitto_passwd`.
- **Enkripsi**: TLS v1.2 pada port 8883 dengan verifikasi sertifikat CA.
- **QoS**: QoS 1 (At least once delivery) untuk menjamin penerimaan data telemetri.
- **Last Will and Testament (LWT)**: Menerbitkan status `OFFLINE` otomatis ke topik `status` jika koneksi terputus tak terduga.
