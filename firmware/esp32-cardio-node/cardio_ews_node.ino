/*
 * ============================================================================
 * Cardio-EWS IoMT Hardware Node Firmware (ESP32)
 * ============================================================================
 * Judul TA:
 * "Rancang Bangun Sistem Informasi Peringatan Dini Pasien Kardiovaskular
 *  Non-ICU Berbasis IoMT dengan Rule Engine dan Local LLM"
 *
 * Sensor Hardware:
 *   1. AD8232   : 1-Lead ECG (250 Hz via ADC GPIO34, Lead-Off LO+ 32 / LO- 33)
 *   2. MAX30102 : Optical SpO2 (%) & Heart Rate (I2C SDA=21, SCL=22)
 *   3. MLX90614 : Non-contact Body/Skin Temperature (I2C SDA=21, SCL=22)
 *   4. SSD1306  : 0.96" OLED Local Status Display (I2C SDA=21, SCL=22)
 *
 * PERINGATAN KESELAMATAN ELEKTRIKAL WAJIB:
 *   Saat elektroda AD8232 ditempelkan ke tubuh manusia, ESP32 WAJIB ditenagai
 *   baterai Li-Po 3.7V / powerbank terisolasi. DILARANG KERAS menghubungkan
 *   ESP32 ke adaptor listrik PLN 220V atau laptop yang sedang di-charge.
 *
 * Protokol Pengiriman:
 *   Mengirim payload JSON berformat Cardio-EWS Envelope v1.0 ke Backend API
 *   (/internal/telemetry/ecg & /internal/telemetry/vitals) dan/atau MQTT.
 * ============================================================================
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <ArduinoJson.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <Adafruit_MLX90614.h>
#include "MAX30105.h"
#include "spo2_algorithm.h"

// ============================================================================
// 1. KONFIGURASI JARINGAN & IDENTITAS NODE (SESUAIKAN DENGAN LOKAL ANDA)
// ============================================================================
const char* WIFI_SSID            = "NAMA_WIFI_ANDA";
const char* WIFI_PASSWORD        = "PASSWORD_WIFI_ANDA";
const char* API_BASE_URL         = "http://192.168.1.15:4000"; // IP Laptop server Cardio-EWS
const char* INTERNAL_TOKEN       = "";                         // Isi jika INTERNAL_SERVICE_TOKEN aktif

const char* DEVICE_ID            = "DEV-ECG-001";
const char* SUBJECT_ID           = "SIM-001";
const char* SESSION_ID           = "00000000-0000-4000-8000-00000000e532";

// ============================================================================
// 2. PEMETAAN PIN ESP32
// ============================================================================
#define PIN_ECG_OUT       34   // ADC1_CH6 (input-only, bebas konflik Wi-Fi)
#define PIN_ECG_LO_PLUS   32   // AD8232 Lead-Off Positive
#define PIN_ECG_LO_MINUS  33   // AD8232 Lead-Off Negative
#define PIN_I2C_SDA       21
#define PIN_I2C_SCL       22

// ============================================================================
// 3. PARAMETER SAMPLING ECG (250 Hz -> 500 sampel per segmen 2 detik)
// ============================================================================
#define ECG_SAMPLING_HZ        250
#define ECG_SAMPLE_PERIOD_US   4000   // 1,000,000 us / 250 Hz = 4,000 us
#define ECG_SEGMENT_SAMPLES    500    // 2.0 detik * 250 Hz

float ecgBuffer[ECG_SEGMENT_SAMPLES];
int ecgIndex = 0;
unsigned long lastEcgMicros = 0;
unsigned long lastVitalsMillis = 0;
unsigned long seqNumber = 0;

// ============================================================================
// 4. OBJEK SENSOR & LAYAR OLED
// ============================================================================
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
Adafruit_SSD1306 oled(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);
Adafruit_MLX90614 mlx = Adafruit_MLX90614();
MAX30105 particleSensor;

bool oledReady = false;
bool mlxReady = false;
bool max30102Ready = false;

// Nilai tanda vital terakhir
int   currentHr       = 75;
int   currentSpo2     = 98;
int   currentRr       = 16;    // Estimasi laju napas baseline / EDR
int   currentSbp      = 120;   // Nilai terakhir NIBP intermiten
int   currentDbp      = 80;
float currentTemp     = 36.7;
bool  leadOffDetected = false;

// Helper menghasilkan UUID v4 sederhana untuk messageId
String generatePseudoUuid() {
  char buf[37];
  snprintf(
    buf, sizeof(buf),
    "%08lx-%04x-4%03x-%04x-%012llx",
    (unsigned long)esp_random(),
    (unsigned int)(esp_random() & 0xFFFF),
    (unsigned int)(esp_random() & 0x0FFF),
    (unsigned int)(0x8000 | (esp_random() & 0x3FFF)),
    ((unsigned long long)esp_random() << 16) | (esp_random() & 0xFFFF)
  );
  return String(buf);
}

// ============================================================================
// 5. KONVERSI ADC AD8232 KE MILIVOLT (-1.5 mV s/d +1.5 mV)
// ============================================================================
float readEcgMillivolts() {
  int raw = analogRead(PIN_ECG_OUT);           // 0 .. 4095 (12-bit ESP32 ADC)
  float normalized = ((float)raw - 2048.0f) / 2048.0f; // -1.0 .. +1.0
  return normalized * 1.5f;                    // Skala tipikal Lead I mV
}

// ============================================================================
// 6. BACA SENSOR SpO2 (MAX30102) & SUHU (MLX90614)
// ============================================================================
void updateVitalSensors() {
  // 1. Cek Lead-Off AD8232
  leadOffDetected = (digitalRead(PIN_ECG_LO_PLUS) == HIGH) || (digitalRead(PIN_ECG_LO_MINUS) == HIGH);

  // 2. Baca suhu kulit/objek dari MLX90614
  if (mlxReady) {
    double tObj = mlx.readObjectTempC();
    if (!isnan(tObj) && tObj > 30.0 && tObj < 43.0) {
      currentTemp = roundf((float)tObj * 10.0f) / 10.0f;
    }
  }

  // 3. Baca MAX30102 (deteksi jari hadir via IR > 50,000)
  if (max30102Ready) {
    long irValue = particleSensor.getIR();
    if (irValue > 50000) {
      // Ambil 25 sampel cepat untuk estimasi rasio Red/IR (SpO2 sederhana)
      uint32_t redSum = 0, irSum = 0;
      const int n = 25;
      for (int i = 0; i < n; i++) {
        redSum += particleSensor.getRed();
        irSum  += particleSensor.getIR();
        delay(4);
      }
      if (irSum > 0) {
        float ratio = (float)redSum / (float)irSum;
        int estSpo2 = constrain((int)roundf(110.0f - 18.0f * ratio), 80, 100);
        currentSpo2 = estSpo2;
      }
    }
  }
}

// ============================================================================
// 7. UPDATE LAYAR OLED MINI DI PERANGKAT
// ============================================================================
void updateOledDisplay() {
  if (!oledReady) return;
  oled.clearDisplay();
  oled.setTextColor(SSD1306_WHITE);

  oled.setTextSize(1);
  oled.setCursor(0, 0);
  oled.print("CARDIO-EWS ");
  oled.println(WiFi.status() == WL_CONNECTED ? "[WIFI OK]" : "[OFFLINE]");
  oled.drawLine(0, 10, 127, 10, SSD1306_WHITE);

  oled.setCursor(0, 16);
  oled.printf("HR  : %d bpm\n", currentHr);
  oled.setCursor(0, 28);
  oled.printf("SpO2: %d %%\n", currentSpo2);
  oled.setCursor(0, 40);
  oled.printf("Temp: %.1f C\n", currentTemp);
  oled.setCursor(0, 52);
  oled.print(leadOffDetected ? "ECG : LEAD OFF!" : "ECG : 250Hz OK");

  oled.display();
}

// ============================================================================
// 8. KIRIM TELEMETRI KE BACKEND CARDIO-EWS (FORMAT ENVELOPE v1.0)
// ============================================================================
void postJsonToApi(const String& endpoint, const String& payload) {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  http.begin(String(API_BASE_URL) + endpoint);
  http.addHeader("Content-Type", "application/json");
  if (strlen(INTERNAL_TOKEN) > 0) {
    http.addHeader("X-Internal-Token", INTERNAL_TOKEN);
  }
  http.setTimeout(1500);
  int code = http.POST(payload);
  if (code > 0) {
    Serial.printf("[ESP32] POST %s -> HTTP %d\n", endpoint.c_str(), code);
  } else {
    Serial.printf("[ESP32] POST %s gagal: %s\n", endpoint.c_str(), http.errorToString(code).c_str());
  }
  http.end();
}

void sendVitalsTelemetry() {
  seqNumber++;
  StaticJsonDocument<768> doc;
  JsonObject env = doc.createNestedObject("envelope");
  env["schemaVersion"]       = "1.0";
  env["messageId"]           = generatePseudoUuid();
  env["deviceId"]            = DEVICE_ID;
  env["subjectId"]           = SUBJECT_ID;
  env["simulationSessionId"] = SESSION_ID;
  env["timestamp"]           = "2026-11-30T00:00:00Z";
  env["sequenceNumber"]      = seqNumber;

  JsonObject p = env.createNestedObject("payload");
  p["heartRate"]       = currentHr;
  p["spO2"]            = currentSpo2;
  p["respiratoryRate"] = currentRr;
  p["systolicBp"]      = currentSbp;
  p["diastolicBp"]     = currentDbp;
  p["bodyTemperature"] = currentTemp;
  p["signalQuality"]   = leadOffDetected ? "unreliable" : "good";
  p["deviceStatus"]    = "ONLINE";

  String body;
  serializeJson(doc, body);
  postJsonToApi("/internal/telemetry/vitals", body);
}

void sendEcgSegmentTelemetry() {
  seqNumber++;
  DynamicJsonDocument doc(16384);
  JsonObject env = doc.createNestedObject("envelope");
  env["schemaVersion"]       = "1.0";
  env["messageId"]           = generatePseudoUuid();
  env["deviceId"]            = DEVICE_ID;
  env["subjectId"]           = SUBJECT_ID;
  env["simulationSessionId"] = SESSION_ID;
  env["timestamp"]           = "2026-11-30T00:00:00Z";
  env["sequenceNumber"]      = seqNumber;

  JsonObject p = env.createNestedObject("payload");
  p["samplingRate"]    = ECG_SAMPLING_HZ;
  p["amplitudeUnit"]   = "mV";
  p["sampleCount"]     = ECG_SEGMENT_SAMPLES;
  p["leadStatus"]      = leadOffDetected ? "DISCONNECTED" : "ATTACHED";
  p["signalQuality"]   = leadOffDetected ? "unreliable" : "good";
  p["durationSeconds"] = 2.0;

  JsonArray samples = p.createNestedArray("samples");
  for (int i = 0; i < ECG_SEGMENT_SAMPLES; i++) {
    samples.add(roundf(ecgBuffer[i] * 10000.0f) / 10000.0f);
  }

  String body;
  serializeJson(doc, body);
  postJsonToApi("/internal/telemetry/ecg", body);
}

// ============================================================================
// 9. SETUP & LOOP UTAMA
// ============================================================================
void setup() {
  Serial.begin(115200);
  Serial.println("\n[Cardio-EWS Node] Inisialisasi ESP32 IoMT Prototype...");

  pinMode(PIN_ECG_LO_PLUS, INPUT);
  pinMode(PIN_ECG_LO_MINUS, INPUT);
  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);

  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL);

  // Init OLED
  if (oled.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    oledReady = true;
    oled.clearDisplay();
    oled.setTextSize(1);
    oled.setTextColor(SSD1306_WHITE);
    oled.setCursor(0, 20);
    oled.println("Cardio-EWS Node");
    oled.println("Connecting WiFi...");
    oled.display();
  }

  // Init MLX90614 (Suhu)
  mlxReady = mlx.begin();
  Serial.printf("[Sensor] MLX90614: %s\n", mlxReady ? "OK" : "NOT FOUND");

  // Init MAX30102 (SpO2)
  if (particleSensor.begin(Wire, I2C_SPEED_FAST)) {
    particleSensor.setup(0x1F, 4, 2, 100, 411, 4096);
    max30102Ready = true;
    Serial.println("[Sensor] MAX30102: OK");
  } else {
    Serial.println("[Sensor] MAX30102: NOT FOUND");
  }

  // Connect Wi-Fi
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("[WiFi] Menghubungkan");
  int retries = 0;
  while (WiFi.status() != WL_CONNECTED && retries < 25) {
    delay(400);
    Serial.print(".");
    retries++;
  }
  Serial.println(WiFi.status() == WL_CONNECTED ? " TERHUBUNG!" : " GAGAL (Mode Lokal)");
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("[WiFi] IP ESP32: ");
    Serial.println(WiFi.localIP());
  }

  lastEcgMicros = micros();
  lastVitalsMillis = millis();
}

void loop() {
  unsigned long nowMicros = micros();

  // 1. Sampling ECG 250 Hz (setiap 4000 us)
  if (nowMicros - lastEcgMicros >= ECG_SAMPLE_PERIOD_US) {
    lastEcgMicros += ECG_SAMPLE_PERIOD_US;

    bool lo = (digitalRead(PIN_ECG_LO_PLUS) == HIGH) || (digitalRead(PIN_ECG_LO_MINUS) == HIGH);
    ecgBuffer[ecgIndex++] = lo ? 0.0f : readEcgMillivolts();

    if (ecgIndex >= ECG_SEGMENT_SAMPLES) {
      ecgIndex = 0;
      sendEcgSegmentTelemetry();
    }
  }

  // 2. Baca tanda vital & update OLED setiap 1 detik
  unsigned long nowMillis = millis();
  if (nowMillis - lastVitalsMillis >= 1000) {
    lastVitalsMillis = nowMillis;
    updateVitalSensors();
    updateOledDisplay();
    sendVitalsTelemetry();
  }
}
