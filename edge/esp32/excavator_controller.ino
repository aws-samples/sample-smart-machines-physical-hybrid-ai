#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <Wire.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_BMP280.h>

// =========================
// WIFI
// =========================
const char* ssid = "Luis iPhone";
const char* password = "<hotspot_password>";

// =========================
// AWS IOT
// =========================
const char* endpoint = "a2tqj03hti0y8k-ats.iot.us-east-1.amazonaws.com";
const int port = 8883;

const char* motorTopic = "motor/cmd";
const char* baroTopic = "sensor/barometer";
const char* potTopic = "sensor/potentiometer";

// =========================
// CERTS — stored separately, not in version control
// =========================
static const char* rootCA = R"EOF(
// PASTE ROOT CA HERE
)EOF";

static const char* deviceCert = R"EOF(
// PASTE DEVICE CERTIFICATE HERE
)EOF";

static const char* privateKey = R"EOF(
// PASTE PRIVATE KEY HERE
)EOF";

// =========================
// MOTOR PINS
// =========================
const int L1 = 18;
const int L2 = 19;
const int R1 = 21;
const int R2 = 22;

const int ROT1 = 23;
const int ROT2 = 25;

const int ARM1 = 26;
const int ARM2 = 27;

// =========================
// INPUTS
// =========================
const int BUTTON_PIN = 14;
const int POT_PIN = 35;

// =========================
// STATUS LEDS
// =========================
const int RED_LED = 32;
const int GREEN_LED = 33;

// =========================
// LED BAR
// =========================
int ledPins[5] = {4, 5, 12, 13, 2};

// =========================
// BMP280 (I2C)
// =========================
const int BMP_SDA = 16;
const int BMP_SCL = 17;
Adafruit_BMP280 bmp;

// =========================
// STATE
// =========================
bool emergency = false;
bool bmpOk = false;

WiFiClientSecure net;
PubSubClient client(net);

// =========================
// MOTOR CONTROL
// =========================
void motor(int a, int b, const String& cmd) {
  if (cmd == "f") {
    digitalWrite(a, HIGH);
    digitalWrite(b, LOW);
  } else if (cmd == "r") {
    digitalWrite(a, LOW);
    digitalWrite(b, HIGH);
  } else {
    digitalWrite(a, LOW);
    digitalWrite(b, LOW);
  }
}

// =========================
// MOVEMENTS
// =========================
void forward() { motor(L1, L2, "f"); delay(80); motor(R1, R2, "f"); }
void backward() { motor(L1, L2, "r"); delay(80); motor(R1, R2, "r"); }
void turnLeft() { motor(L1, L2, "r"); delay(80); motor(R1, R2, "f"); }
void turnRight() { motor(L1, L2, "f"); delay(80); motor(R1, R2, "r"); }
void rotateLeft() { motor(ROT1, ROT2, "f"); }
void rotateRight() { motor(ROT1, ROT2, "r"); }
void armUp() { motor(ARM1, ARM2, "f"); }
void armDown() { motor(ARM1, ARM2, "r"); }

void stopAll() {
  motor(L1, L2, "s");
  motor(R1, R2, "s");
  motor(ROT1, ROT2, "s");
  motor(ARM1, ARM2, "s");
}

// =========================
// EMERGENCY
// =========================
void triggerEmergency() {
  stopAll();
  emergency = true;
  digitalWrite(RED_LED, HIGH);
  digitalWrite(GREEN_LED, LOW);
}

// =========================
// MQTT CALLBACK
// =========================
void callback(char* topic, byte* payload, unsigned int length) {
  String msg;
  for (unsigned int i = 0; i < length; i++) {
    msg += (char)payload[i];
  }
  msg.trim();

  if (emergency) {
    emergency = false;
    digitalWrite(RED_LED, LOW);
    digitalWrite(GREEN_LED, HIGH);
  }

  if (msg == "f") forward();
  else if (msg == "b") backward();
  else if (msg == "l") turnLeft();
  else if (msg == "r") turnRight();
  else if (msg == "rotl") rotateLeft();
  else if (msg == "rotr") rotateRight();
  else if (msg == "armu") armUp();
  else if (msg == "armd") armDown();
  else if (msg == "s") stopAll();
}

// =========================
// WIFI
// =========================
void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("WiFi connected. IP: ");
  Serial.println(WiFi.localIP());
}

// =========================
// AWS MQTT
// =========================
void connectAWS() {
  net.setCACert(rootCA);
  net.setCertificate(deviceCert);
  net.setPrivateKey(privateKey);

  client.setServer(endpoint, port);
  client.setCallback(callback);

  while (!client.connected()) {
    Serial.print("Connecting to AWS IoT...");
    if (client.connect("excavator")) {
      Serial.println("connected");
      client.subscribe(motorTopic);
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" retrying in 2s");
      delay(2000);
    }
  }
}

// =========================
// SENSOR PUBLISH
// =========================
void publishBarometer() {
  if (!bmpOk) {
    Serial.println("BMP not initialized");
    return;
  }
  if (!client.connected()) return;

  float temperature = bmp.readTemperature();
  float pressurePa = bmp.readPressure();
  float pressurehPa = pressurePa / 100.0f;
  float altitude = bmp.readAltitude(1013.25);

  String payload = "{";
  payload += "\"temperature\":" + String(temperature, 2) + ",";
  payload += "\"pressure_pa\":" + String(pressurePa, 2) + ",";
  payload += "\"pressure_hpa\":" + String(pressurehPa, 2) + ",";
  payload += "\"altitude_m\":" + String(altitude, 2);
  payload += "}";

  if (client.publish(baroTopic, payload.c_str())) {
    Serial.print("Published to ");
    Serial.print(baroTopic);
    Serial.print(": ");
    Serial.println(payload);
  } else {
    Serial.println("Failed to publish barometer");
  }
}

void publishPotentiometer(int raw, int level) {
  if (!client.connected()) return;

  String payload = "{";
  payload += "\"level\":" + String(level) + ",";
  payload += "\"raw\":" + String(raw);
  payload += "}";

  if (client.publish(potTopic, payload.c_str())) {
    Serial.print("Published to ");
    Serial.print(potTopic);
    Serial.print(": ");
    Serial.println(payload);
  } else {
    Serial.println("Failed to publish potentiometer");
  }
}

// =========================
// SETUP
// =========================
void setup() {
  Serial.begin(115200);
  delay(1000);

  pinMode(L1, OUTPUT);
  pinMode(L2, OUTPUT);
  pinMode(R1, OUTPUT);
  pinMode(R2, OUTPUT);
  pinMode(ROT1, OUTPUT);
  pinMode(ROT2, OUTPUT);
  pinMode(ARM1, OUTPUT);
  pinMode(ARM2, OUTPUT);

  pinMode(BUTTON_PIN, INPUT_PULLUP);

  pinMode(RED_LED, OUTPUT);
  pinMode(GREEN_LED, OUTPUT);

  for (int i = 0; i < 5; i++) {
    pinMode(ledPins[i], OUTPUT);
    digitalWrite(ledPins[i], LOW);
  }

  digitalWrite(GREEN_LED, HIGH);
  digitalWrite(RED_LED, LOW);

  stopAll();

  Wire.begin(BMP_SDA, BMP_SCL);
  Wire.setClock(100000);

  bmpOk = bmp.begin(0x76);
  if (!bmpOk) {
    bmpOk = bmp.begin(0x77);
  }

  if (bmpOk) {
    Serial.println("BMP280 detected");
  } else {
    Serial.println("BMP280 not detected");
  }

  connectWiFi();
  connectAWS();
}

// =========================
// LOOP
// =========================
void loop() {
  static unsigned long lastButton = 0;
  static unsigned long lastSensorPublish = 0;

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi lost. Reconnecting...");
    connectWiFi();
  }

  if (!client.connected()) {
    connectAWS();
  }
  client.loop();

  if (digitalRead(BUTTON_PIN) == LOW) {
    unsigned long now = millis();
    if (now - lastButton > 300) {
      triggerEmergency();
      lastButton = now;
    }
  }

  int raw = analogRead(POT_PIN);

  static float smooth = 0;
  smooth = smooth * 0.7f + raw * 0.3f;

  int level = 0;
  if (smooth > 700) level = 1;
  if (smooth > 1400) level = 2;
  if (smooth > 2100) level = 3;
  if (smooth > 2800) level = 4;
  if (smooth > 3400) level = 5;

  for (int i = 0; i < 5; i++) {
    digitalWrite(ledPins[i], i < level ? HIGH : LOW);
  }

  if (millis() - lastSensorPublish >= 3000) {
    publishBarometer();
    publishPotentiometer(raw, level);
    lastSensorPublish = millis();
  }
}
