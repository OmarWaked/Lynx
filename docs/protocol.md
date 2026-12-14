# Checkout protocol

A pass pairs one shopper with one receipt. The QR contains only `lynx1_` and 32 random hexadecimal characters. Anyone with that value can submit the first basket. Keep the shopper's separate `secret` off the screen and out of the QR. The register gets a `ticket` that can only check delivery status.

```mermaid
sequenceDiagram
    participant App
    participant Relay
    participant Register
    App->>Relay: Request pass
    Relay-->>App: code, secret, expiresAt
    App-->>Register: Present code at checkout
    Register->>Relay: Submit code + itemized receipt
    Relay-->>Register: ticket
    App->>Relay: Poll inbox with secret
    Relay-->>App: receipt
    App->>App: Validate and save locally
    App->>Relay: Acknowledge secret + receipt ID
    Register->>Relay: Poll status with ticket
    Relay-->>Register: saved = true
```

## API

Send JSON by POST with `Content-Type: application/json`. All times are milliseconds since the Unix epoch. Both the [Node relay](../server/relay.ts) and the offline demo use the same [checkout logic](../server/checkout.ts). A single-page offline demo cannot exchange passes with other devices or tabs.

| Path | Body | Response |
| --- | --- | --- |
| `/api/passes` | `{}` | `{code, secret, expiresAt}` |
| `/api/checkout` | `{code, receipt}` | `{ticket}` |
| `/api/inbox` | `{secret}` | `{receipt}` or `{receipt: null}` before delivery and after acknowledgement |
| `/api/ack` | `{secret, id}` | `{saved: true}` |
| `/api/status` | `{ticket}` | `{saved: boolean}` |

The register creates a stable UUID per sale. Send one to 100 lines, whole package counts and integer US cents per package. See [the receipt schema](../src/domain.ts) for exact bounds. The example below totals $4.98.

```json
{
  "id": "0bfeaf05-9018-4e4f-aec2-626cb564d433",
  "store": "Green Market",
  "purchasedAt": 1767225600000,
  "items": [
    { "name": "Milk", "brand": "Farm", "size": "1 L", "quantity": 2, "unitCents": 249 }
  ]
}
```

## Retries and expiry

- The first valid checkout must arrive within five minutes. It starts a fresh five-minute window for delivery, acknowledgement and status checks.
- If checkout times out, resend the same code and unchanged receipt, including its original ID and timestamp. This returns the same ticket. A different receipt conflicts.
- The shopper must save by receipt ID before acknowledging. If saving fails, leave the receipt pending. Repeated inbox reads return the same receipt until acknowledgement. The relay drops the receipt body on acknowledgement and retains its digest and ID for retries. Repeating the same acknowledgement is safe.
- Treat only `saved: true` as confirmed. If the status window closes, check shopper history before resending. The app might have saved the receipt even if the response never reached the register.

Errors have shape `{"error": "…"}`. A malformed request returns 400, a conflicting checkout or mismatched acknowledgement 409 and an unknown or expired capability 410. Very large bodies return 413, unsupported media types 415 and capacity or rate limits 429.

## Local operation

`npm run dev` starts the relay on loopback port 8787 and proxies `/api` through Vite. For a separate client testing the API directly, run `npm run relay` instead. The standalone relay requires TLS outside loopback. Provide a certificate trusted by the client for the chosen host and keep its private key outside the repository.

```sh
LYNX_HOST=192.168.1.50 LYNX_PORT=8787 \
  LYNX_TLS_CERT=/path/to/cert.pem LYNX_TLS_KEY=/path/to/key.pem npm run relay
```

Use a trusted test network and sample data. The process holds up to 128 passes in memory. Restarting loses all in-flight deliveries. The Node API accepts 128 KiB per body and 1,200 POSTs per minute across all clients. The browser origin check permits same-host pages and the two native origins `capacitor://localhost` and `https://localhost`. A non-browser client can call the relay directly. Merchant authentication, payment verification, durable queues and user accounts are outside this demo.
