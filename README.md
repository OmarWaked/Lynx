# Lynx

Show a one-time QR code at checkout. The register sends an itemized receipt, and the shopper’s phone confirms when it has saved the purchase. Lynx uses the history to find matching offers, show what you buy most often and estimate when you might need more.

## Try a checkout

Use Node 26 and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open [the checkout demo](http://127.0.0.1:5173). Choose **Scan shopper code**, then **Send receipt**. On a narrow screen, first choose **Try register**. Look for **Receipt saved** in the app and **Receipt delivered** at the register. Open **Pantry** and select **Oat milk** to see a preferred brand, pack size, quantity and estimated restock date.

Run `npm run demo` to build a self-contained demo at `dist/demo/Lynx.html`. It needs no server and handles both sides on one device.

## What the demo uses

- A React and TypeScript interface with Capacitor iOS and Android projects
- A [checkout relay](docs/protocol.md) and a camera, keyboard scanner or simulated QR reader
- Optional [Arduino Uno firmware](firmware/README.md) for a physical checkout button and confirmation light
- Local receipt storage, [purchase analysis and example offers](docs/insights.md)

Use sample data on a trusted network. Prices and deals are illustrative. The register does not take payments. Purchase intervals estimate repeat buying, not actual consumption.

[Contributing](CONTRIBUTING.md) · [MIT license](LICENSE)
