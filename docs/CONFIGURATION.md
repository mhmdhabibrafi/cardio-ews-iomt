# PANDUAN KONFIGURASI ENVIRONMENT

Seluruh konfigurasi sistem diatur melalui berkas `.env` di direktori *root*:

| Variabel | Tipe | Nilai Default | Deskripsi |
|---|---|---|---|
| `NODE_ENV` | String | `development` | Lingkungan eksekusi (`development`, `production`, `test`). |
| `POSTGRES_HOST` | String | `localhost` / `postgres` | Alamat host PostgreSQL. |
| `POSTGRES_PORT` | Number | `5432` | Port layanan PostgreSQL. |
| `POSTGRES_DB` | String | `cardio_ews` | Nama database. |
| `POSTGRES_USER` | String | `cardio_admin` | Pengguna database. |
| `POSTGRES_PASSWORD` | String | `cardio_secure_dev_pass_2026` | Kata sandi database pengembangan. |
| `REDIS_HOST` | String | `localhost` / `redis` | Alamat host Redis BullMQ. |
| `REDIS_PORT` | Number | `6379` | Port layanan Redis. |
| `MQTT_BROKER_HOST` | String | `localhost` / `mosquitto` | Alamat host broker Eclipse Mosquitto. |
| `MQTT_BROKER_PORT` | Number | `1883` | Port broker MQTT plaintext. |
| `MQTT_BROKER_TLS_PORT` | Number | `8883` | Port broker MQTT dengan TLS v1.2. |
| `API_PORT` | Number | `4000` | Port listen server Fastify API. |
| `API_JWT_SECRET` | String | `super_secret_jwt_key_...` | Kunci rahasia penandatanganan token JWT (minimal 32 karakter). |
| `SIGNAL_SERVICE_PORT` | Number | `8001` | Port layanan pemrosesan sinyal FastAPI Python. |
| `LLM_ENABLED` | Boolean | `false` | Status aktivasi inferensi Ollama (`true` / `false`). |
| `OLLAMA_BASE_URL` | String | `http://127.0.0.1:11434` | URL endpoint lokal runtime Ollama. |
| `OLLAMA_MODEL` | String | `llama3.2:3b` | Nama model bahasa yang digunakan. |
| `LLM_TIMEOUT_MS` | Number | `15000` | Batas waktu tunggu inferensi LLM dalam milidetik sebelum fallback. |
