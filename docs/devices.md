# Running Lynx on devices

Use Node 26 and run `npm ci` in the repository root. The mobile projects both use `com.waked.Lynx`. The commands below build the app and sync the local Capacitor packages before opening the native IDE. Run `npm run sync` after changing the shared source.

| Target | Toolchain | Start |
| --- | --- | --- |
| iOS 16 or later | Xcode 27 or later with an iOS simulator runtime | `npm run ios`, select the App scheme and an iPhone simulator, then Run. Choose your own signing team for a physical phone. |
| Android API 26 or later | Android Studio, JDK 21, SDK platform 37 and build tools 37.0.0, updated System WebView | `npm run android`, wait for Gradle sync, select an emulator or device and run the app. |

The native projects use the [Capacitor 9 toolchain](https://capacitorjs.com/docs/updating/9-0). For a debug APK without opening Android Studio, set `ANDROID_HOME` and `JAVA_HOME`, then run

```sh
npm run sync
(cd android && ./gradlew :app:assembleDebug)
```

The APK is at `android/app/build/outputs/apk/debug/app-debug.apk`. The iOS simulator build runs in Simulator on a Mac. Installing on an iPhone requires a signed device build.

## Test on one device

The native app starts with a built-in register. Choose **Try the register** or open it from shopper settings. Scan the on-screen pass, send the sale and check the receipt. Both sides use [the same checkout logic](../server/checkout.ts) in app memory. No camera or network access is required. Closing the process ends pending sessions. Completed purchases stay in app storage.

## Connect two devices

Use a trusted development network and a TLS certificate valid for the computer’s LAN address or DNS name. Both devices must trust the certificate. Keep the key outside the repository and never expose the Vite development server to the public internet.

1. Substitute your computer’s LAN address and certificate paths below. Start the app and relay together.

   ```sh
   LYNX_DEV_HOST=192.168.1.50 \
     LYNX_DEV_CERT=/path/to/cert.pem LYNX_DEV_KEY=/path/to/key.pem npm run dev
   ```

2. Open `https://192.168.1.50:5173/#register` in the register browser. It proxies requests to the loopback relay. For a desktop-only test, use two browser windows at `http://127.0.0.1:5173/#register` and `http://127.0.0.1:5173/#shopper` with the default `npm run dev`.
3. On the phone, open `https://192.168.1.50:5173/#shopper` in a browser. Or open **Shopper settings** in the native app, enter `https://192.168.1.50:5173` under **Trusted relay URL** and choose **Apply and restart**. On Android, check **Relay is on my local network** for a LAN connection. Grant local network access if prompted. [Android 17](https://developer.android.com/privacy-and-security/local-network-permission) requires permission for this connection. Clear the URL and apply again to return to the built-in demo.
4. Keep the phone awake on **Pass**. Choose **Scan with camera** on the register and frame the code. Alternatively, choose **Enter code**, focus the field and use a USB keyboard-mode QR scanner, or paste the phone’s copied code.
5. Check the basket. Select **Send receipt** or use the [Arduino button](../firmware/README.md). Check that the amounts match and that **Receipt delivered** appears only after **Receipt saved**.

## Troubleshooting

- **No pass** — Check that the phone can open the HTTPS origin in its browser without certificate warnings. Verify the port, network permissions and relay process. The loopback address on a phone points to the phone itself.
- **Expired code** — The shopper app replaces unused codes after five minutes. Scan the new one. The register can read a code before it knows if the relay will accept it.
- **Waiting for shopper** — Keep the app open, restore network access and check storage space. If the register offers a retry, it resends the same transaction. After an expired confirmation, check receipt history before starting a new sale.
- **Missing history** — Check the device, browser profile and origin. Browser storage is separate from the native app. Clear app or site data only if you intend to erase local purchases, saved deals and run-out entries.
