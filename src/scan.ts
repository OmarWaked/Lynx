import { codePattern } from "./api.ts";

// Decode pixels on both paths so the simulator also checks QR readability.
export async function decode(source: HTMLVideoElement | HTMLCanvasElement) {
  const { default: jsQR } = await import("jsqr");
  const video = source instanceof HTMLVideoElement;
  const width = video ? source.videoWidth : source.width;
  const height = video ? source.videoHeight : source.height;
  if (!width || !height) return;
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 900 / Math.max(width, height));
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext("2d");
  if (!context) return;
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const frame = context.getImageData(0, 0, canvas.width, canvas.height);
  const result = jsQR(frame.data, frame.width, frame.height, { inversionAttempts: "dontInvert" });
  if (result && codePattern.test(result.data)) return result.data;
}
