#include <Wire.h>
#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClient.h>
#include <math.h>
#include "config.h"

#define BUZZER_PIN 14  // D5
#define MPU_ADDR 0x68

float maxMag = 0;
float sendAx = 0, sendAy = 0, sendAz = 0;
String maxLevel = "NORMAL";
bool latchedAlarm = false;
unsigned long lastSend = 0;
unsigned long buzzerOffAt = 0;

float emaMag = 1.0;           
const float EMA_ALPHA = 0.3;  

unsigned long lastWifiCheck = 0;
const unsigned long WIFI_CHECK_INTERVAL = 10000;  

void setup() {
  Serial.begin(115200);
  delay(100);
  Serial.println("\n╔══════════════════════════════╗");
  Serial.println("║    IPAS Seismic Watch v2.0   ║");
  Serial.println("║    ESP8266 + MPU6050         ║");
  Serial.println("╚══════════════════════════════╝");

  // BUZZER - ACTIVE LOW (+ ke VCC, - ke D5)
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, HIGH);  // MATI

  // WiFi
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.persistent(true);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("[WiFi] Connecting");
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 40) {
    Serial.print(".");
    delay(500);
    attempts++;
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println(" OK!");
    Serial.print("[WiFi] IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println(" FAILED (will retry in loop)");
  }

  Wire.begin(4, 5);
  Wire.setClock(100000);
  
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x6B);
  Wire.write(0);
  Wire.endTransmission(true);
  
  Serial.println("[MPU] Initialized");
  Serial.println("─────────────────────────────────────────");
  Serial.println("  MAG(g)  │ EMA(g) │ TEMP(°C) │  LEVEL  ");
  Serial.println("─────────────────────────────────────────");
  delay(1000);
}

void readAccel(float &ax, float &ay, float &az) {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3B);
  Wire.endTransmission(false);
  Wire.requestFrom((uint8_t)MPU_ADDR, (size_t)6, true);
  
  int16_t rawX = Wire.read() << 8 | Wire.read();
  int16_t rawY = Wire.read() << 8 | Wire.read();
  int16_t rawZ = Wire.read() << 8 | Wire.read();
  
  ax = rawX / 16384.0;
  ay = rawY / 16384.0;
  az = rawZ / 16384.0;
}

float readTemperature() {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x41);
  Wire.endTransmission(false);
  Wire.requestFrom((uint8_t)MPU_ADDR, (size_t)2, true);
  
  int16_t rawTemp = Wire.read() << 8 | Wire.read();
  // MPU6500 formula: Temperature in °C = (TEMP_OUT / 340.0) + 36.53
  return (rawTemp / 340.0) + 36.53;
}

void reconnectWiFi() {
  if (millis() - lastWifiCheck < WIFI_CHECK_INTERVAL) return;
  lastWifiCheck = millis();
  
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[WiFi] Disconnected! Reconnecting...");
    WiFi.disconnect();
    WiFi.begin(WIFI_SSID, WIFI_PASS);
    delay(1000);
    if (WiFi.status() == WL_CONNECTED) {
      Serial.println("[WiFi] Reconnected!");
    }
  }
}

void sendData(bool instant) {
  if (WiFi.status() != WL_CONNECTED) return;
  
  float temp = readTemperature();
  unsigned long uptimeSec = millis() / 1000;
  
  WiFiClient client;
  HTTPClient http;
  http.begin(client, SERVER_URL);
  http.setTimeout(HTTP_TIMEOUT);
  http.addHeader("Content-Type", "application/json");

  String json = "{";
  json += "\"ax\":" + String(sendAx, 3) + ",";
  json += "\"ay\":" + String(sendAy, 3) + ",";
  json += "\"az\":" + String(sendAz, 3) + ",";
  json += "\"mag\":" + String(maxMag, 3) + ",";
  json += "\"mag_ema\":" + String(emaMag, 3) + ",";
  json += "\"temp\":" + String(temp, 1) + ",";
  json += "\"level\":\"" + maxLevel + "\",";
  json += "\"alarm\":" + String(latchedAlarm ? "true" : "false") + ",";
  json += "\"uptime_s\":" + String(uptimeSec) + ",";
  json += "\"event\":\"" + String(instant ? "INSTANT" : "HEARTBEAT") + "\"";
  json += "}";

  int code = http.POST(json);
  if (code > 0) {
  } else {
    Serial.println("[HTTP] Error: " + String(code));
  }
  http.end();

  maxMag = 0;
  maxLevel = "NORMAL";
  latchedAlarm = false;
  lastSend = millis();
}

void loop() {
  reconnectWiFi();
  
  float ax, ay, az;
  readAccel(ax, ay, az);
  float mag = sqrt(ax*ax + ay*ay + az*az);

  emaMag = EMA_ALPHA * mag + (1.0 - EMA_ALPHA) * emaMag;

  Serial.printf("  %6.3f  │ %5.3f  │  %5.1f   │ ", mag, emaMag, readTemperature());

  if (mag > maxMag) {
    maxMag = mag;
    sendAx = ax;
    sendAy = ay;
    sendAz = az;

    if (mag > THRESHOLD_ALERT) {
      maxLevel = "ALERT";
      latchedAlarm = true;
      buzzerOffAt = millis() + 10000;
      Serial.println("⚠ ALERT!");
    } else if (mag > THRESHOLD_WARN) {
      maxLevel = "WARN";
      Serial.println("! WARN");
    } else {
      Serial.println("  NORMAL");
    }
  } else {
    Serial.println("  NORMAL");
  }

  // BUZZER - Active LOW (LOW = BUNYI, HIGH = MATI)
  if (millis() < buzzerOffAt) {
    digitalWrite(BUZZER_PIN, LOW);
  } else {
    digitalWrite(BUZZER_PIN, HIGH);
  }

  bool shouldSend = (mag > THRESHOLD_WARN);
  bool canSend = (millis() - lastSend > BURST_DEBOUNCE);

  if (shouldSend && canSend) {
    sendData(true);
  } else if (millis() - lastSend > HEARTBEAT_INTERVAL) {
    sendData(false);
  }

  delay(50);
}
