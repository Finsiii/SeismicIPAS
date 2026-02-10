#ifndef CONFIG_H
#define CONFIG_H

// --- WiFi Configuration ---
const char* WIFI_SSID = "finnsyde";
const char* WIFI_PASS = "pinoahay";

// --- Server Configuration ---
// Local IP for low latency (<10ms)
const char* SERVER_URL = "http://192.168.102.7:3000/api/data"; 

// --- Sensor Configuration ---
#define MPU_ADDR 0x68
const float THRESHOLD_WARN = 1.55;
const float THRESHOLD_ALERT = 2.1;

// --- Timing Configuration ---
const int HEARTBEAT_INTERVAL = 100; // 10Hz
const int BURST_DEBOUNCE = 50;      // 20Hz Max Burst
const int HTTP_TIMEOUT = 200;       // Fail fast in ms

#endif
