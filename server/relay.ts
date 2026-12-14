import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { createServer as createSecureServer } from "node:https";
import { createCheckout, RelayError } from "./checkout.ts";

const maxBytes = 128 * 1024;
const nativeOrigins = new Set(["capacitor://localhost", "https://localhost"]);

function checkOrigin(req: IncomingMessage, res: ServerResponse) {
  const { host, origin } = req.headers;
  if (!origin) return;
  if (nativeOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "POST");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return;
  }
  // The Vite proxy preserves the web host. Never reflect arbitrary origins.
  if (origin !== `http://${host}` && origin !== `https://${host}`) {
    throw new RelayError(403, "Origin not allowed.");
  }
}

async function readBody(req: IncomingMessage) {
  const tooLarge = new RelayError(413, "Request too large.");
  if (Number(req.headers["content-length"]) > maxBytes) throw tooLarge;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBytes) throw tooLarge;
    chunks.push(chunk);
  }
  if (!size && req.url === "/api/passes") return {};
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] ?? "")) {
    throw new RelayError(415, "Expected application/json.");
  }
  try {
    return JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)),
    ) as unknown;
  } catch {
    throw new RelayError(400, "Invalid JSON.");
  }
}

interface Options {
  now?: () => number;
  tls?: { cert: Buffer; key: Buffer };
}

export function createRelay({ now = Date.now, tls }: Options = {}) {
  const { dispatch, prune } = createCheckout(now);
  let requests = 0;
  let windowStart = now();

  async function handle(req: IncomingMessage, res: ServerResponse) {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Vary", "Origin");
    res.setHeader("Content-Type", "application/json");
    try {
      checkOrigin(req, res);
      if (req.method === "OPTIONS") {
        res.writeHead(204).end();
        return;
      }
      if (req.method !== "POST") {
        res.setHeader("Allow", "POST, OPTIONS");
        throw new RelayError(405, "Expected POST.");
      }
      if (now() - windowStart >= 60_000) {
        windowStart = now();
        requests = 0;
      }
      if (++requests > 1200) throw new RelayError(429, "Too many requests. Try again later.");
      const result = dispatch(req.url ?? "", await readBody(req));
      res.end(JSON.stringify(result));
    } catch (error) {
      if (!req.complete) {
        res.setHeader("Connection", "close");
        req.resume();
      }
      const failure = error instanceof RelayError ? error : new RelayError(500, "Relay error.");
      res.writeHead(failure.status).end(JSON.stringify({ error: failure.message }));
    }
  }

  const limits = {
    requestTimeout: 10_000,
    headersTimeout: 5_000,
    connectionsCheckingInterval: 1000,
  };
  const server = tls
    ? createSecureServer({ ...limits, ...tls }, handle)
    : createServer(limits, handle);
  server.maxConnections = 64;
  const sweep = setInterval(prune, 15_000).unref();
  server.on("close", () => clearInterval(sweep));
  return server;
}
