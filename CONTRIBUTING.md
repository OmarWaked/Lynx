# Developing Lynx

Use the Node version in `.nvmrc`. Run `npm ci` at the repository root. The lockfile covers the web app, register, relay and native Capacitor dependencies.

```sh
npm run lint
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e
```

Use `npx biome check --write` to format changes. For a firmware change, also run the [Uno build and host checks](firmware/README.md).

The [original chain icon](ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png) is the opaque 1024 × 1024 source. After installing Playwright Chromium, run `npm run icons` to regenerate the web, launch screen and Android assets.

Keep amounts in integer cents. Validate receipt changes in [the schema](src/domain.ts) and cover both delivery and failure cases. Run a checkout with sample history disabled and verify a second delivery of the same receipt cannot count twice. Never commit live receipts, checkout secrets, signing credentials, TLS keys or personal IDE state.
