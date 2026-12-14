import { expect, type Page, test } from "@playwright/test";
import jsQR from "jsqr";

// Simulate a separate scanner reading the displayed image, without copying
// application state, cookies or the shopper's private inbox secret.
async function readPass(shopper: Page) {
  const canvas = shopper.locator("canvas");
  await expect(canvas).toBeVisible();
  const { pixels, width, height } = await canvas.evaluate((element: HTMLCanvasElement) => {
    const context = element.getContext("2d");
    if (!context) throw new Error("Missing QR canvas context");
    const { data, width, height } = context.getImageData(0, 0, element.width, element.height);
    // Avoid sending hundreds of thousands of JSON numbers over Playwright.
    let raw = "";
    for (let i = 0; i < data.length; i += 16384) {
      raw += String.fromCharCode(...data.subarray(i, i + 16384));
    }
    return { pixels: btoa(raw), width, height };
  });
  const code = jsQR(new Uint8ClampedArray(Buffer.from(pixels, "base64")), width, height)?.data;
  if (!code) throw new Error("Unreadable pass");
  expect(code).toMatch(/^lynx1_[a-f0-9]{32}$/);
  return code;
}

test("two devices recover a dropped acknowledgement with one saved receipt", async ({
  browser,
  page: shopper,
}) => {
  const register = await browser.newPage();
  try {
    await shopper.setViewportSize({ width: 390, height: 844 });
    await shopper.goto("/#shopper");
    await register.goto(new URL("/#register", shopper.url()).href);
    const code = await readPass(shopper);

    let drop = true;
    const acknowledged: string[] = [];
    await shopper.route("**/api/ack", async (route) => {
      acknowledged.push(route.request().postDataJSON().id);
      if (drop) await route.abort();
      else await route.continue();
    });

    await register.getByRole("button", { name: "Increase Oat milk Oatly" }).click();
    await register.getByRole("button", { name: "Enter code" }).click();
    const input = register.getByRole("textbox", { name: "Shopper code" });
    const use = register.getByRole("button", { name: "Use code" });
    await input.fill("invalid");
    await expect(use).toBeDisabled();
    await input.fill(code);
    await use.click();
    await register.getByRole("button", { name: /Send receipt.*\$37\.54/ }).click();

    await expect(shopper.getByRole("alert")).toContainText("Retrying confirmation");
    await expect(shopper.getByText("Receipt saved", { exact: true })).toBeVisible();
    await expect(shopper.getByText("$37.54", { exact: true })).toBeVisible();
    await expect(register.getByRole("button", { name: /Waiting for shopper/ })).toBeDisabled();

    drop = false;
    await shopper.reload();
    await expect(register.getByRole("heading", { name: "Receipt delivered" })).toBeVisible();
    expect(acknowledged.length).toBeGreaterThanOrEqual(2);
    expect(new Set(acknowledged).size).toBe(1);
    expect(await readPass(shopper)).not.toBe(code);

    await shopper.getByRole("button", { name: "Receipts" }).click();
    await expect(shopper.getByRole("heading", { name: "1 receipt", exact: true })).toBeVisible();
    await shopper.getByRole("button", { name: /Grove Market.*6 items.*\$37\.54/ }).click();
    await shopper.getByRole("button", { name: "3 matching deals" }).click();
    await shopper.getByRole("button", { name: "Save Oat milk", exact: true }).click();
    await expect(shopper.getByRole("button", { name: "Unsave Oat milk" })).toBeVisible();
    await shopper.getByRole("button", { name: "Pantry" }).click();
    await shopper.getByRole("button", { name: /Oat milk.*2 units/ }).click();
    await expect(shopper.getByText("Oatly", { exact: true })).toBeVisible();
    await expect(shopper.getByText("Need another date")).toBeVisible();
  } finally {
    await register.close();
  }
});

declare global {
  interface Window {
    recordFrame: (frame: string) => Promise<void>;
  }
}

test("simulated USB checkout waits for storage recovery and disarms duplicate presses", async ({
  page,
}) => {
  const states: string[] = [];
  const requests: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path === "/api/checkout" || path === "/api/ack") requests.push(path);
  });
  await page.exposeFunction("recordFrame", (frame: string) => {
    states.push(frame);
  });
  await page.addInitScript(() => {
    const encoder = new TextEncoder();
    const port = {
      open: async () => {},
      close: async () => {},
      readable: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(encoder.encode("LYNX/1 HELLO\r\n"));
          window.addEventListener("press", () => {
            controller.enqueue(encoder.encode("LYNX/1 CHECKOUT\nLYNX/1 CHECKOUT\n"));
          });
        },
      }),
      writable: new WritableStream<Uint8Array>({
        write: (bytes) => window.recordFrame(new TextDecoder().decode(bytes).trim()),
      }),
    };
    Object.defineProperty(navigator, "serial", {
      value: { requestPort: async () => port },
    });

    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = () => {
      throw new DOMException("Storage full", "QuotaExceededError");
    };
    window.addEventListener("recover-storage", () => {
      IDBObjectStore.prototype.add = add;
    });
  });

  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Arduino connection" }).click();
  await page.getByRole("button", { name: "Connect via USB" }).click();
  await page.getByRole("button", { name: "Scan shopper code" }).click();
  await expect.poll(() => states.at(-1)).toBe("LYNX/1 READY");
  await page.evaluate(() => window.dispatchEvent(new Event("press")));
  await expect(page.getByRole("alert")).toContainText("Could not save");
  expect(requests).toEqual(["/api/checkout"]);
  expect(states.at(-1)).toBe("LYNX/1 PENDING");
  expect(states).not.toContain("LYNX/1 SAVED");

  await page.evaluate(() => window.dispatchEvent(new Event("recover-storage")));
  await expect(page.getByRole("heading", { name: "Receipt delivered" })).toBeVisible({
    timeout: 10_000,
  });
  await expect.poll(() => states.at(-1)).toBe("LYNX/1 SAVED");
  expect(requests).toEqual(["/api/checkout", "/api/ack"]);
});

test("the camera scanner decodes live video and releases its stream", async ({ page }) => {
  await page.goto("/");
  const code = await readPass(page);
  const stream = await page.locator("canvas").evaluateHandle((qr: HTMLCanvasElement) => {
    const camera = document.createElement("canvas");
    camera.width = 640;
    camera.height = 480;
    const context = camera.getContext("2d");
    if (!context) throw new Error("Missing camera canvas context");
    const video = camera.captureStream(15);
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        async getUserMedia() {
          const timer = setInterval(() => {
            if (!video.active) return clearInterval(timer);
            context.fillStyle = "white";
            context.fillRect(0, 0, 640, 480);
            context.drawImage(qr, 176, 96, 288, 288);
          }, 70);
          return video;
        },
      },
    });
    return video;
  });
  await page.getByRole("button", { name: "Use camera" }).click();
  await expect(page.getByText(`Code scanned · …${code.slice(-4)}`)).toBeVisible();
  await expect.poll(() => stream.evaluate((video) => video.active)).toBe(false);
});
