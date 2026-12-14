<h1><img src="src/lynx.png" width="42" height="42" align="absmiddle" alt=""> Lynx</h1>

**One scan at checkout puts the whole receipt on your phone.** Show your Lynx pass, let the cashier scan it and watch the register confirm that the app saved every item. Your receipts become a searchable shopping history with brand preferences, estimated restock dates and deals on the sizes you actually buy.

![The Lynx register reads a shopper QR, sends a grocery receipt, and waits for confirmation. The shopper then saves a matching offer and checks how often they buy oat milk.](docs/checkout.gif)

[Checkout guide](https://github.com/OmarWaked/Lynx/wiki) · [Device setup](docs/devices.md) · [Arduino register](firmware/README.md)

## Try the checkout

With [Node 26](https://nodejs.org/en/download) and npm installed, run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [the checkout demo](http://127.0.0.1:5173). On a phone, tap **Try register** to switch sides.

1. Increase **Oat milk** to two cartons. The six-item basket totals **$37.54**.
2. Choose **Scan shopper code**. The register decodes the QR image displayed by the app. Choose **Send receipt**.
3. Look for **Receipt saved** on the phone and **Receipt delivered** on the register. A network response alone won’t trigger that confirmation.
4. Open **3 matching deals** and save the Oatly offer. Under **Pantry**, expand **Oat milk** to see the usual brand, size and quantity. The sample shopper typically buys two 64 fl oz cartons every seven days.
5. Tap **I ran out today** to record an observation. After two different dates, Lynx can show how often you ran out alongside how often you bought more.

For a **single-file demo**, run `npm run demo` and open `dist/demo/Lynx.html` in a desktop browser. It runs both sides on the same device without a server. The checkout demo includes 23 sample trips. Turn off **Include sample purchases** in shopper settings to see only the receipts you’ve collected.

## Choose a setup

| To try | Start here |
| --- | --- |
| iPhone or Android app | [Run the native projects](docs/devices.md) with `npm run ios` or `npm run android`. Both include an on-device register. |
| Separate phone and register | [Connect to the same HTTPS relay](docs/devices.md#connect-two-devices). Use a camera, a USB 2D scanner or a pasted code. |
| A physical checkout key | [Wire an Arduino Uno R3](firmware/README.md). Press the button to send the basket. The light stays on once the app confirms storage. |
| A different point of sale | [Send an itemized receipt](docs/protocol.md) with the five-endpoint JSON API. |
| Purchase and deal logic | [See how Lynx calculates preferences and intervals](docs/insights.md). |

## Scope and privacy

Lynx is a working checkout prototype. **Prices and coupons are examples.** The register neither takes payments nor redeems offers. The app compares purchased products, brands and pack sizes with a sample weekly circular. Restock estimates describe repeat buying. They cannot measure what remains in a household.

Each QR contains a random, single-use code valid for five minutes. Anyone who has it can submit the first basket. Receipts stay in the shopper’s local IndexedDB after delivery. The relay holds pending receipts in memory for up to five minutes after submission and drops their contents on confirmation. Use a trusted test network and sample purchases. There is no merchant authentication, account sync or migration from the earlier Firebase project.

[Development and tests](CONTRIBUTING.md) · [MIT license](LICENSE)
