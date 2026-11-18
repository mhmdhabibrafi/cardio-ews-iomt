# KEAMANAN, PELINDUNGAN DATA, DAN ISOLASI JARINGAN

## 1. Kebijakan Keamanan Data Medis Sintetis
- Seluruh identitas pasien dalam prototipe ini berstatus virtual (`SIM-001` hingga `SIM-005`).
- Tidak ada penyimpanan data identitas asli, NIK, atau rekam medis fisik.
- Banner penafian permanen ditampilkan di seluruh antarmuka web dashboard.

---

## 2. Model Autentikasi dan Kontrol Akses Berbasis Peran (RBAC)
Sistem menerapkan otentikasi JSON Web Token (JWT) dengan *hash* kata sandi berbasis algoritma **bcrypt / Argon2id**:

| Peran (Role) | Hak Akses dan Kewenangan |
|---|---|
| `ADMIN` | Akses penuh ke konfigurasi sistem, audit log, manajemen pengguna, dan aturan. |
| `RESEARCHER` | Menjalankan dan mengontrol simulasi, membuat eksperimen, dan mengunduh data analitik. |
| `VIEWER` | Pemantauan tampilan *Live Monitoring*, melihat grafik tren, dan membaca peringatan. |

---

## 3. Isolasi Jaringan Docker Compose (Network Segmentation)

Arsitektur Docker Compose menggunakan 6 jaringan terpisah untuk menerapkan prinsip *least privilege access*:

1. **`net_front` (Eksternal / DMZ)**:
   - Terhubung hanya ke container `dashboard`.
   - Mengisolasi pengguna publik dari jaringan internal backend dan database.

2. **`net_edge` (Edge IoMT Network)**:
   - Menghubungkan `simulator`, `mosquitto`, dan `ingestion`.
   - Mengisolasi lalu lintas telemetri perangkat medis dari jaringan aplikasi utama.

3. **`net_app` (Application Inter-Service Network)**:
   - Komunikasi internal antara `api`, `dashboard`, `ingestion`, `worker`, dan `signal-service`.

4. **`net_data` (Data Storage Network)**:
   - Menghubungkan `postgres`, `redis`, `api`, `ingestion`, dan `worker`.
   - Tidak memiliki port publik yang terekspos ke internet.

5. **`net_ai` (Strict Air-Gapped Network)**:
   - Dikonfigurasi dengan `internal: true`.
   - Menampung container `ollama` dan `llm-service`.
   - **Karakteristik Kritis**: Tidak memiliki rute gateway ke internet luar untuk mencegah kebocoran data (*data exfiltration*).

6. **`net_monitoring` (Observability Network)**:
   - Menghubungkan `prometheus`, `grafana`, dan metrik `api`.
