import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { connectSerial, serialSupported } from "../src/serial.ts";

function fakeBoard(t: TestContext) {
  let controller: ReadableStreamDefaultController<Uint8Array>;
  const replies: string[] = [];
  const port = {
    readable: new ReadableStream<Uint8Array>({
      start(c) {
        controller = c;
      },
    }),
    writable: new WritableStream<Uint8Array>({
      write(bytes) {
        replies.push(new TextDecoder().decode(bytes));
      },
    }),
    async open(options: { baudRate: number }) {
      assert.equal(options.baudRate, 115200);
    },
    close: t.mock.fn(async () => {}),
  };
  Object.defineProperty(navigator, "serial", {
    configurable: true,
    value: { requestPort: async () => port },
  });
  t.after(() => {
    Reflect.deleteProperty(navigator, "serial");
  });
  return {
    send: (text: string) => controller.enqueue(new TextEncoder().encode(text)),
    unplug: () => controller.error(new Error("Unplugged")),
    port,
    replies,
  };
}

test("USB button arms once, forwards no data and reports saved only on app confirmation", async (t) => {
  const board = fakeBoard(t);
  const checkout = t.mock.fn();
  const disconnect = t.mock.fn();
  assert.equal(serialSupported(), true);
  board.send("booting\nLYNX/1 CHECKOUT\r\nLYNX/1 HEL");
  board.send("LO\r\n");
  const connection = await connectSerial(checkout, disconnect);
  board.send("LYNX/1 CHECKOUT\n");
  await setImmediate();
  assert.equal(checkout.mock.callCount(), 0);
  connection.signal("ready");
  board.send(`${"X".repeat(64)}LYNX/1 CHECKOUT\nLYNX/2 CHECKOUT\nLYNX/1 CHECK`);
  await setImmediate();
  assert.equal(checkout.mock.callCount(), 0);
  board.send("OUT\r\nLYNX/1 CHECKOUT\nLYNX/1 HELLO\n");
  await setImmediate();
  assert.equal(checkout.mock.callCount(), 1);
  assert.deepEqual(board.replies, [
    "LYNX/1 IDLE\n",
    "LYNX/1 READY\n",
    "LYNX/1 PENDING\n",
    "LYNX/1 PENDING\n",
  ]);
  connection.signal("saved");
  board.send("LYNX/1 CHECKOUT\n");
  await setImmediate();
  assert.equal(board.replies.at(-1), "LYNX/1 SAVED\n");
  assert.equal(checkout.mock.callCount(), 1);
  connection.signal("ready");
  board.send("LYNX/1 CHECKOUT\n");
  await setImmediate();
  assert.equal(checkout.mock.callCount(), 2);
  connection.signal("error");
  await connection.close();
  await connection.close();
  assert.deepEqual(board.replies.slice(-2), ["LYNX/1 ERROR\n", "LYNX/1 IDLE\n"]);
  assert.equal(disconnect.mock.callCount(), 0);
  assert.equal(board.port.close.mock.callCount(), 1);
  assert.ok(!board.port.readable.locked && !board.port.writable.locked);
});

test("USB removal disarms the port and notifies the register once", async (t) => {
  const board = fakeBoard(t);
  const disconnect = t.mock.fn();
  board.send("LYNX/1 HELLO\n");
  const connection = await connectSerial(t.mock.fn(), disconnect);
  board.unplug();
  await setImmediate();
  await connection.close();
  assert.equal(disconnect.mock.callCount(), 1);
  assert.equal(board.port.close.mock.callCount(), 1);
});

test("a port that never identifies itself gets no writes and is released", async (t) => {
  const board = fakeBoard(t);
  board.send("LYNX/2 HELLO\n");
  const connected = connectSerial(t.mock.fn(), t.mock.fn());
  await setImmediate();
  board.unplug();
  await assert.rejects(connected);
  assert.deepEqual(board.replies, []);
  assert.equal(board.port.close.mock.callCount(), 1);
});

test("a silent board times out without leaving its streams locked", async (t) => {
  const board = fakeBoard(t);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const result = assert.rejects(connectSerial(t.mock.fn(), t.mock.fn()), /No Lynx handshake/);
  await setImmediate();
  t.mock.timers.tick(6000);
  await result;
  assert.deepEqual(board.replies, []);
  assert.equal(board.port.close.mock.callCount(), 1);
  assert.ok(!board.port.readable.locked && !board.port.writable.locked);
});
