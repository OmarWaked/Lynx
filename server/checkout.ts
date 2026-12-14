import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";
import { z } from "zod";
import { type Receipt, receiptSchema } from "../src/domain.ts";

const scanWindow = 5 * 60_000;
const deliveryWindow = 5 * 60_000;
const capacity = 128;

const capability = z.string().regex(/^[a-f0-9]{64}$/);
const pass = z.strictObject({});
const checkout = z.strictObject({
  code: z.string().regex(/^lynx1_[a-f0-9]{32}$/),
  receipt: receiptSchema,
});
const inbox = z.strictObject({ secret: capability });
const ack = inbox.extend({ id: z.uuid() });
const status = z.strictObject({ ticket: capability });

type Delivery = {
  ticket: string;
  id: string;
  digest: string;
  // Clear the body on acknowledgement. Keep the digest for exact checkout retries.
  receipt: Receipt | null;
};

type Pass = {
  secret: string;
  expiresAt: number;
  delivery?: Delivery;
};

export class RelayError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function token(bytes: number) {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(bytes)));
}

function expired(): never {
  throw new RelayError(410, "Unknown or expired checkout. Request a new code.");
}

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) throw new RelayError(400, "Invalid request or receipt.");
  return result.data;
}

// One process, one bounded set of passes. No awaits between lookup and mutation.
export function createCheckout(now: () => number) {
  const passes = new Map<string, Pass>();

  function prune() {
    const time = now();
    for (const [code, entry] of passes) {
      if (time >= entry.expiresAt) passes.delete(code);
    }
  }

  function bySecret(secret: string) {
    for (const entry of passes.values()) {
      if (entry.secret === secret) return entry;
    }
    return expired();
  }

  function dispatch(path: string, body: unknown) {
    prune();
    switch (path) {
      case "/api/passes": {
        parse(pass, body);
        if (passes.size >= capacity) throw new RelayError(429, "Relay is full. Try again later.");
        const code = `lynx1_${token(16)}`;
        const secret = token(32);
        const expiresAt = now() + scanWindow;
        passes.set(code, { secret, expiresAt });
        return { code, secret, expiresAt };
      }
      case "/api/checkout": {
        const { code, receipt } = parse(checkout, body);
        const entry = passes.get(code);
        if (!entry) return expired();
        const digest = bytesToHex(sha256(new TextEncoder().encode(JSON.stringify(receipt))));
        if (entry.delivery) {
          if (entry.delivery.digest !== digest) throw new RelayError(409, "Code already used.");
          return { ticket: entry.delivery.ticket };
        }
        const ticket = token(32);
        entry.delivery = { id: receipt.id, digest, ticket, receipt };
        entry.expiresAt = now() + deliveryWindow;
        return { ticket };
      }
      case "/api/inbox": {
        const { secret } = parse(inbox, body);
        return { receipt: bySecret(secret).delivery?.receipt ?? null };
      }
      case "/api/ack": {
        const { secret, id } = parse(ack, body);
        const { delivery } = bySecret(secret);
        if (delivery?.id !== id) throw new RelayError(409, "No matching delivery.");
        delivery.receipt = null;
        return { saved: true };
      }
      case "/api/status": {
        const { ticket } = parse(status, body);
        for (const { delivery } of passes.values()) {
          if (delivery?.ticket === ticket) return { saved: delivery.receipt === null };
        }
        return expired();
      }
      default:
        throw new RelayError(404, "Unknown endpoint.");
    }
  }

  return { dispatch, prune };
}
