# A physical checkout key

Press a button to send the register's current basket. The **L** light on the Arduino goes solid when the shopper's app confirms that it saved the receipt. The browser handles the scan, amounts and network connection. Only short status messages cross the Arduino cable.

## Wire and upload

Use an [Arduino Uno R3](https://docs.arduino.cc/hardware/uno-rev3/), a USB data cable, a normally open momentary button and two jumpers. Disconnect USB while wiring. Connect **D2** to one switch contact and **GND** to the other. The sketch enables the internal pull-up. On a four-leg tactile switch, use contacts that connect only when pressed.

```text
Shopper QR ──► register browser ◄── USB ──► Uno R3
               camera or scanner            D2 ── pushbutton ── GND
                                             L ── built-in status LED
```

Reconnect USB. In Arduino IDE, open [LynxRegister.ino](LynxRegister/LynxRegister.ino), choose Arduino Uno and its port, then upload. Or run these commands with [Arduino CLI](https://arduino.github.io/arduino-cli/latest/installation/) from the repository root.

```sh
arduino-cli core update-index
arduino-cli core install arduino:avr@1.8.8
arduino-cli compile --fqbn arduino:avr:uno firmware/LynxRegister
arduino-cli board list
# Set PORT to the Uno port printed by the last command.
arduino-cli upload --fqbn arduino:avr:uno --port "$PORT" firmware/LynxRegister
```

## Verify a round trip

1. Close the Arduino Serial Monitor. Run the [Lynx demo](../README.md) in a desktop browser with [Web Serial](https://developer.chrome.com/docs/capabilities/serial), such as Chrome on localhost or HTTPS. Keep the shopper view open and use the same relay on both sides.
2. Connect the board from the register and select its USB port. The sketch may restart. Allow six seconds for the handshake.
3. Fill the basket. Scan the shopper's checkout pass, use **Copy code** and paste it into the register, or aim a USB 2D keyboard scanner at the QR with the code field focused. The scanner plugs into the computer separately.
4. When **L** blinks slowly, press and release the button. The light should blink faster and then stay on. Confirm that the shopper's newest receipt has the same total and quantities. A second press should leave the receipt count unchanged.
5. For a failure case, use an expired pass. Check the register's error and verify that the board never shows a solid success light. Scan a fresh pass to try again.

| Light | Browser status | Meaning |
| --- | --- | --- |
| Off | `IDLE` | Waiting for a basket and pass, or disconnected |
| Slow blink | `READY` | Checkout armed |
| Fast blink | `PENDING` | Waiting for the shopper's acknowledgement |
| Solid | `SAVED` | Shopper confirmed storage |
| Two short flashes | `ERROR` | Inspect the register before retrying |

## USB protocol

Use 115200 baud, 8 data bits, no parity and 1 stop bit. Each ASCII line starts with `LYNX/1 ` and ends with LF or CRLF. The Uno sends `LYNX/1 HELLO` at boot and every two seconds. The [browser driver](../src/serial.ts) replies with the current status, for example `LYNX/1 READY`, and pushes changes immediately. After eight seconds without a valid reply the board disarms and turns the light off.

A press held for 35 ms while armed emits `LYNX/1 CHECKOUT` once. Both sides disarm before submitting. The register can send `SAVED` only after the app's acknowledgement. No response to a press means the operator should check the register before retrying. The sketch never resends a checkout automatically.

To isolate a wiring problem, disconnect the browser and use Serial Monitor at 115200 baud with **Newline** enabled. Send `LYNX/1 READY`, then press within eight seconds and look for `LYNX/1 CHECKOUT`. Send `LYNX/1 SAVED` to check the light. These manual messages test the board alone.

## Test without a board

The C++ harness includes the actual sketch and substitutes a clock, button, LED and serial port. The TypeScript tests simulate the browser's USB streams.

```sh
c++ -std=c++11 -Wall -Wextra -Werror firmware/test.cpp -o /tmp/lynx-register-test
/tmp/lynx-register-test
npx tsx --test tests/serial.test.ts
```
