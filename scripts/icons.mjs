import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

// The original opaque, sRGB iOS artwork is the master for all platforms.
const ios = "ios/App/App/Assets.xcassets";
const android = "android/app/src/main/res";
const icon = await readFile(`${ios}/AppIcon.appiconset/AppIcon-512@2x.png`, "base64");
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent(`<img src="data:image/png;base64,${icon}" alt="">`);
  async function exportIcon(path, size, scale = 1, radius = 0, foreground = false) {
    const url = await page.evaluate(
      async ({ size, scale, radius, foreground }) => {
        const source = document.images[0];
        await source.decode();
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext("2d");
        ctx.roundRect(0, 0, size, size, radius * size);
        ctx.clip();
        ctx.imageSmoothingQuality = "high";
        const edge = Math.round(size * scale);
        const inset = (size - edge) / 2;
        ctx.drawImage(source, 0, 0, 1, 1, 0, 0, size, size);
        ctx.drawImage(source, inset, inset, edge, edge);
        if (foreground) {
          // Extract the white stroke so Android can supply the mask and background.
          const pixels = ctx.getImageData(0, 0, size, size);
          const base = pixels.data[0];
          for (let i = 0; i < pixels.data.length; i += 4) {
            pixels.data[i + 3] = ((pixels.data[i] - base) * 255) / (255 - base);
            pixels.data.fill(255, i, i + 3);
          }
          ctx.putImageData(pixels, 0, 0);
        }
        return canvas.toDataURL();
      },
      { size, scale, radius, foreground },
    );
    await writeFile(path, Buffer.from(url.split(",")[1], "base64"));
  }
  await exportIcon("src/lynx.png", 144, 1, 0.23);
  await exportIcon(`${ios}/Splash.imageset/lynx.png`, 1536, 0.22);
  const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [name, factor] of Object.entries(densities)) {
    const dir = `${android}/mipmap-${name}`;
    await exportIcon(`${dir}/ic_launcher.png`, 48 * factor);
    await exportIcon(`${dir}/ic_launcher_round.png`, 48 * factor, 0.95, 0.5);
    await exportIcon(`${dir}/ic_launcher_foreground.png`, 108 * factor, 0.61, 0, true);
  }
} finally {
  await browser.close();
}
