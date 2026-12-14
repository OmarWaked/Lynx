export type RegisterState = "idle" | "ready" | "pending" | "saved" | "error";

export interface SerialConnection {
  signal: (state: RegisterState) => void;
  close: () => Promise<void>;
}

// Only the register browser uses Web Serial. Mobile clients need no USB plugin.
interface Port {
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
}

function serial() {
  return (globalThis.navigator as { serial?: { requestPort(): Promise<Port> } } | undefined)
    ?.serial;
}

export function serialSupported(): boolean {
  return typeof serial()?.requestPort === "function";
}

// USB packets can split a line anywhere. Cap the buffer and discard overlong
// frames in their entirety so a suffix can never masquerade as a button press.
async function* lines(reader: ReadableStreamDefaultReader<Uint8Array>) {
  let line = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) return;
    for (const byte of value) {
      if (byte === 10) {
        if (line.length < 24) yield line.replace(/\r$/, "");
        line = "";
      } else if (line.length < 24) {
        line += String.fromCharCode(byte);
      }
    }
  }
}

/** Call from a user gesture. The board sees state changes only, never receipt data. */
export async function connectSerial(
  onCheckout: () => void,
  onDisconnect: () => void,
): Promise<SerialConnection> {
  const usb = serial();
  if (!usb)
    throw new Error("Open the register in a browser with Web Serial on localhost or HTTPS.");
  const port = await usb.requestPort();
  await port.open({ baudRate: 115200 });
  if (!port.readable || !port.writable) {
    await port.close();
    throw new Error("The serial port is unavailable.");
  }
  const reader = port.readable.getReader();
  const writer = port.writable.getWriter();
  const frames = lines(reader);
  const cancel = () => reader.cancel().catch(() => {});
  const release = async () => {
    reader.releaseLock();
    writer.releaseLock();
    await port.close().catch(() => {}); // The cable may already be unplugged.
  };

  // Opening the port can reboot an Uno. Wait for the sketch before writing.
  const timeout = setTimeout(cancel, 6000);
  try {
    let frame = await frames.next();
    while (!frame.done && frame.value !== "LYNX/1 HELLO") frame = await frames.next();
    if (frame.done) throw new Error("No Lynx handshake. Check the port and firmware.");
  } catch (error) {
    await release();
    throw error;
  } finally {
    clearTimeout(timeout);
  }

  const encoder = new TextEncoder();
  let state: RegisterState = "idle";
  let closing = false;
  function signal(next: RegisterState) {
    if (closing) return;
    state = next;
    void writer.write(encoder.encode(`LYNX/1 ${next.toUpperCase()}\n`)).catch(cancel);
  }

  async function listen() {
    try {
      signal("idle");
      for await (const line of frames) {
        if (closing) break;
        if (line === "LYNX/1 HELLO") signal(state);
        if (line === "LYNX/1 CHECKOUT" && state === "ready") {
          signal("pending"); // Disarm before calling the UI, even for a burst of identical frames.
          onCheckout();
        }
      }
    } catch {
      // Treat read failures as a disconnect. The operator can select the port again.
    } finally {
      const unexpected = !closing;
      closing = true;
      await release();
      if (unexpected) onDisconnect();
    }
  }

  const finished = listen();
  return {
    signal,
    async close() {
      if (!closing) {
        signal("idle");
        closing = true;
        await cancel();
      }
      await finished;
    },
  };
}
