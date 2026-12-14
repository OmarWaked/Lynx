import { readFileSync } from "node:fs";
import { createRelay } from "./relay.ts";

const host = process.env.LYNX_HOST ?? "127.0.0.1";
const port = Number(process.env.LYNX_PORT ?? 8787);
const { LYNX_TLS_CERT: cert, LYNX_TLS_KEY: key } = process.env;
if (Boolean(cert) !== Boolean(key)) throw new Error("Set both LYNX_TLS_CERT and LYNX_TLS_KEY.");
const tls = cert && key ? { cert: readFileSync(cert), key: readFileSync(key) } : undefined;
if (!tls && !["localhost", "127.0.0.1", "::1"].includes(host)) {
  throw new Error("Set LYNX_TLS_CERT and LYNX_TLS_KEY to listen outside loopback.");
}
const relay = createRelay(tls ? { tls } : {});
relay.listen(port, host, () => {
  console.log(`Lynx relay on ${tls ? "https" : "http"}://${host}:${port}`);
});
