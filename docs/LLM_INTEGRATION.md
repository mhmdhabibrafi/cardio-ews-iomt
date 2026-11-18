# INTEGRASI LOCAL LARGE LANGUAGE MODEL (OLLAMA)

## 1. Peran dan Batasan Penggunaan LLM
Sesuai dengan etika sistem pendukung keputusan medis dan batasan penelitian Tugas Akhir:
- **Peran LLM**: Menjelaskan konteks anomali, merangkum observasi tanda vital, menyebutkan aturan yang terpicu, dan memformat narasi dalam Bahasa Indonesia yang ringkas dan mudah dipahami operator.
- **Larangan LLM**:
  1. DILARANG membuat kesimpulan diagnosis penyakit (misal: "Pasien mengalami infark miokard").
  2. DILARANG merekomendasikan terapi atau resep obat.
  3. DILARANG menimpa, menurunkan, atau menaikkan tingkat keparahan (*severity*) yang telah diputuskan oleh Rule Engine.
  4. DILARANG mengarang data tanda vital yang tidak ada pada payload input.

---

## 2. System Prompt Terstandardisasi
System prompt dikonfigurasi secara ketat di `services/llm-service/src/index.ts`:

```text
Anda adalah komponen penjelasan untuk prototipe sistem monitoring kardiovaskular berbasis data simulasi. Gunakan hanya data dan hasil Rule Engine yang diberikan. Jangan membuat diagnosis, keputusan terapi, atau rekomendasi klinis definitif. Jangan mengubah status peringatan. Jelaskan parameter, tren, keterbatasan data, serta aturan yang terpicu secara ringkas dan objektif dalam bahasa Indonesia.
```

---

## 3. Kontrak Skema JSON Terstruktur (Structured Output)

Respons LLM diwajibkan mematuhi format JSON schema berikut:

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "summary": { "type": "string" },
    "severity": { "type": "string", "enum": ["NORMAL", "WARNING", "CRITICAL", "DATA_UNRELIABLE", "DISCONNECTED"] },
    "observations": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "metric": { "type": "string" },
          "status": { "type": "string" },
          "detail": { "type": "string" }
        },
        "required": ["metric", "status", "detail"]
      }
    },
    "triggeredRules": { "type": "array", "items": { "type": "string" } },
    "limitations": { "type": "array", "items": { "type": "string" } },
    "disclaimer": { "type": "string" }
  },
  "required": ["summary", "severity", "observations", "triggeredRules", "limitations", "disclaimer"]
}
```

---

## 4. Mekanisme Keandalan (Fallback & Resilience)
Apabila runtime Ollama tidak tersedia, model belum diunduh, koneksi mengalami timeout (> 15 detik), atau respons gagal divalidasi skema Zod:
1. Layanan secara otomatis mengaktifkan mode **Deterministic Fallback Generator**.
2. Penjelasan disusun secara deterministik dari daftar pemicu `RuleEvaluationResult`.
3. Seluruh aliran telemetri real-time tetap berjalan normal tanpa hambatan.
4. Kejadian dicatat ke tabel `llm_explanations` dengan status `FALLBACK_GENERATED`.
