// Host harness. Advance the sketch's clock and exercise the exact code uploaded to the board.
#include <cassert>
#include <cstdint>
#include <iostream>
#include <string>

enum { LOW = 0, HIGH = 1, INPUT_PULLUP, OUTPUT, LED_BUILTIN = 13 };
uint32_t clockMs = 0;
bool down = false;
bool light = false;
uint32_t millis() { return clockMs; }
void pinMode(int pin, int mode) {
  assert((pin == 2 && mode == INPUT_PULLUP) || (pin == LED_BUILTIN && mode == OUTPUT));
}
int digitalRead(int pin) {
  assert(pin == 2);
  return down ? LOW : HIGH;
}
void digitalWrite(int pin, int value) {
  assert(pin == LED_BUILTIN);
  light = value == HIGH;
}

struct Usb {
  std::string input;
  std::string output;
  void begin(int rate) { assert(rate == 115200); }
  bool available() { return !input.empty(); }
  char read() {
    char ch = input[0];
    input.erase(0, 1);
    return ch;
  }
  void println(const char* frame) {
    output += frame;
    output += "\r\n";
  }
} Serial;

#include "LynxRegister/LynxRegister.ino"

void tick(uint32_t time, bool button, const std::string& input = "") {
  clockMs = time;
  down = button;
  Serial.input = input;
  loop();
}

int main() {
  setup();
  assert(Serial.output == "LYNX/1 HELLO\r\n");
  Serial.output.clear();

  // An invalid suffix, a short bounce and a held button must not trigger a sale.
  tick(0, true, std::string(50, 'x') + "LYNX/1 READY\n");
  tick(40, true);
  tick(50, true, "LYNX/1 RE");
  tick(60, true, "ADY\r\n");
  assert(light && state == Ready && Serial.output.empty());
  tick(100, false);
  tick(140, false);
  tick(150, true);
  tick(160, false);
  tick(170, true);
  tick(204, true);
  assert(Serial.output.empty());
  tick(205, true);
  tick(400, true);
  tick(500, false);
  tick(550, false);
  tick(600, true);
  tick(650, true);
  assert(Serial.output == "LYNX/1 CHECKOUT\r\n" && state == Pending);

  Serial.output.clear();
  tick(750, false, "LYNX/1 PENDING\n");
  assert(light);
  tick(900, false, "LYNX/2 SAVED\n");
  assert(!light);
  tick(950, false, "LYNX/1 SAVED\n");
  assert(light);
  tick(2000, false);
  assert(light && Serial.output == "LYNX/1 HELLO\r\n");
  tick(3200, false, "LYNX/1 ERROR\n");
  assert(light);
  tick(3300, false);
  assert(!light);
  tick(3400, false);
  assert(light);

  tick(UINT32_MAX - 10, false, "LYNX/1 READY\n");
  tick(20, false);
  assert(state == Ready);
  tick(8000, false);
  assert(!light && state == Idle);
  std::cout << "Lynx register sketch tests passed\n";
}
