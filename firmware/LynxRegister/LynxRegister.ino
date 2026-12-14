// Lynx checkout key for Arduino Uno R3. The USB host owns the basket and scan.
#include <string.h>

constexpr uint8_t buttonPin = 2;
constexpr uint32_t debounceMs = 35;
constexpr uint32_t helloMs = 2000;
constexpr uint32_t timeoutMs = 8000;

enum State { Idle, Ready, Pending, Saved, Error };
State state = Idle;
uint32_t lastReply = 0;
uint32_t lastHello = 0;
uint32_t changedAt = 0;
bool sampled = false;
bool pressed = false;

void readStatus(char byteIn, uint32_t now) {
  static char line[24];
  static uint8_t length = 0;
  if (byteIn != '\n') {
    // A truncated frame is longer than any command. Never parse its tail.
    if (length < sizeof(line) - 1) line[length++] = byteIn ? byteIn : '?';
    return;
  }

  if (length && line[length - 1] == '\r') --length;
  line[length] = '\0';
  length = 0;
  if (strcmp(line, "LYNX/1 IDLE") == 0) state = Idle;
  else if (strcmp(line, "LYNX/1 READY") == 0) state = Ready;
  else if (strcmp(line, "LYNX/1 PENDING") == 0) state = Pending;
  else if (strcmp(line, "LYNX/1 SAVED") == 0) state = Saved;
  else if (strcmp(line, "LYNX/1 ERROR") == 0) state = Error;
  else return;
  lastReply = now;
}

void readButton(uint32_t now) {
  const bool down = digitalRead(buttonPin) == LOW;
  if (sampled != down) {
    sampled = down;
    changedAt = now;
  }
  if (pressed == sampled || now - changedAt < debounceMs) return;
  pressed = sampled;
  if (pressed && state == Ready) {
    state = Pending;
    Serial.println("LYNX/1 CHECKOUT");
  }
}

bool ledOn(uint32_t now) {
  switch (state) {
    case Ready: return now % 1000 < 500;
    case Pending: return now % 250 < 125;
    case Saved: return true;
    case Error: return now % 1600 < 100 || (now % 1600 >= 200 && now % 1600 < 300);
    default: return false;
  }
}

void setup() {
  pinMode(buttonPin, INPUT_PULLUP);
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.begin(115200);
  Serial.println("LYNX/1 HELLO");
}

void loop() {
  const uint32_t now = millis();
  while (Serial.available()) readStatus(Serial.read(), now);
  // Renew the state on every HELLO so a tab crash cannot leave a stale light.
  if (now - lastHello >= helloMs) {
    lastHello = now;
    Serial.println("LYNX/1 HELLO");
  }
  if (now - lastReply >= timeoutMs) state = Idle;
  readButton(now);
  digitalWrite(LED_BUILTIN, ledOn(now) ? HIGH : LOW);
}
