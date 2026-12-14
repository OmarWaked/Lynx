import { readFileSync } from "node:fs";
import jsQR from "jsqr";
import { PNG } from "pngjs";

// Verify an actual native render without logging the single-use code.
const { data, width, height } = PNG.sync.read(readFileSync(process.argv[2]));
const pixels = new Uint8ClampedArray(data.buffer, data.byteOffset, data.length);
const result = jsQR(pixels, width, height, { inversionAttempts: "dontInvert" });
if (!result || !/^lynx1_[a-f0-9]{32}$/.test(result.data)) {
  throw new Error("No readable Lynx pass on the native app screen.");
}
console.log("Decoded checkout pass on native screen.");
