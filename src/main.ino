#include <Wire.h>
#include <MPU9250_WE.h>
#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <math.h>
#include "config.h"

MPU9250_WE imu = MPU9250_WE(MPU_ADDR);

// ===== BUZZER =====
// D1 (GPIO 5) -> SCL
// D2 (GPIO 4) -> SDA
// D5 (GPIO 14) -> BUZZER
#define BUZZER_PIN 14 
#define BUZZER_ACTIVE_HIGH 1   

float maxMag = 0;
float sendAx = 0, sendAy = 0, sendAz = 0;
float sendTemp = 0;
String maxLevel = "NORMAL";
bool latchedAlarm = false;
unsigned long lastSend = 0;

// helper: bunyiin buzzer singkat (aktif buzzer)
void beepMs(int ms) {
  digitalWrite(BUZZER_PIN, BUZZER_ACTIVE_HIGH ? HIGH : LOW);
  delay(ms);
  digitalWrite(BUZZER_PIN, BUZZER_ACTIVE_HIGH ? LOW : HIGH);
}

void setup() {
  Serial.begin(115200);
  Wire.begin(); // ESP8266: SDA=D2 (GPIO4), SCL=D1 (GPIO5)
  Wire.setClock(100000);

  // ===== BUZZER NYA =====
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, BUZZER_ACTIVE_HIGH ? LOW : HIGH); // pastiin mati dulu

  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("WiFi");
  while(WiFi.status() != WL_CONNECTED) {
    Serial.print(".");
    delay(500);
  }
  Serial.println(" OK");

  if(!imu.init()){
    Serial.println("MPU Error");
  }

  imu.setAccRange(MPU9250_ACC_RANGE_4G);
  imu.setGyrRange(MPU9250_GYRO_RANGE_500);
  imu.enableAccDLPF(true);
  imu.setAccDLPF(MPU9250_DLPF_4);
}

void sendData(bool immediate) {
    if(WiFi.status() == WL_CONNECTED){
      HTTPClient http;
      http.begin(SERVER_URL);
      http.setReuse(true);
      http.setTimeout(HTTP_TIMEOUT);
      http.addHeader("Content-Type", "application/json");

      if (maxMag == 0) maxMag = imu.getGValues().x;

      String json = "{";
      json += "\"ax\":" + String(sendAx, 3) + ",";
      json += "\"ay\":" + String(sendAy, 3) + ",";
      json += "\"az\":" + String(sendAz, 3) + ",";
      json += "\"mag\":" + String(maxMag, 3) + ",";
      json += "\"temp\":" + String(sendTemp, 1) + ",";
      json += "\"level\":\"" + maxLevel + "\",";
      json += "\"alarm\":" + String(latchedAlarm ? "true" : "false") + ",";
      json += "\"event\":\"" + String(immediate ? "INSTANT" : "HEARTBEAT") + "\",";
      json += "\"uptime_s\":" + String(millis()/1000);
      json += "}";

      http.POST(json);
      http.end();
    }

    maxMag = 0;
    maxLevel = "NORMAL";
    latchedAlarm = false;
    lastSend = millis();
}

void loop() {
  xyzFloat acc = imu.getGValues();
  float temp = imu.getTemperature();

  float ax = acc.x;
  float ay = acc.y;
  float az = acc.z;
  float mag = sqrt(ax*ax + ay*ay + az*az);

  if (mag > maxMag) {
    maxMag = mag;
    sendAx = ax;
    sendAy = ay;
    sendAz = az;
    sendTemp = temp;

    if (maxMag > THRESHOLD_ALERT) {
      maxLevel = "ALERT";
      latchedAlarm = true;
    } else if (maxMag > THRESHOLD_WARN && maxLevel != "ALERT") {
      maxLevel = "WARN";
    }
  }

  bool isTrigger = (mag > THRESHOLD_WARN);
  bool canSend = (millis() - lastSend > BURST_DEBOUNCE);

  // ===== BUZZER LOGIC =====
  // - WARN: beep pendek
  // - ALERT: beep lebih panjang
  if (isTrigger && canSend) {
    if (mag > THRESHOLD_ALERT) beepMs(250);
    else beepMs(80);

    sendData(true);
  }
  else if (millis() - lastSend > HEARTBEAT_INTERVAL) {
    sendData(false);
  }

  delay(10);
}
