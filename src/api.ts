import { Capacitor } from "@capacitor/core";
import { z } from "zod";
import { createCheckout, RelayError } from "../server/checkout.ts";
import { type Receipt, receiptSchema } from "./domain.ts";

export const native = Capacitor.isNativePlatform();
export const origin = native ? (localStorage.getItem("lynx.relay") ?? "") : "";
if (origin && (new URL(origin).origin !== origin || !origin.startsWith("https://"))) {
  throw new Error("VITE_RELAY_URL must be a trusted HTTPS origin");
}
export const standalone = import.meta.env.MODE === "portable" || (native && !origin);
const local = standalone ? createCheckout(Date.now) : null;
const token = z.string().regex(/^[a-f0-9]{64}$/);
export const codePattern = /^lynx1_[a-f0-9]{32}$/;
const passSchema = z.object({
  code: z.string().regex(codePattern),
  secret: token,
  expiresAt: z.number(),
});
export type Pass = z.infer<typeof passSchema>;
export { RelayError };

async function post<T>(path: string, body: object, schema: z.ZodType<T>) {
  const url = `/api/${path}`;
  if (local) return schema.parse(local.dispatch(url, body));
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(origin + url, {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
    });
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new RelayError(response.status, data?.error || "Relay unavailable.");
    }
    return schema.parse(await response.json());
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  issue: () => post("passes", {}, passSchema),
  inbox: (secret: string) =>
    post("inbox", { secret }, z.object({ receipt: receiptSchema.nullable() })),
  ack: (secret: string, id: string) =>
    post("ack", { secret, id }, z.object({ saved: z.literal(true) })),
  send: (code: string, receipt: Receipt) =>
    post("checkout", { code, receipt }, z.object({ ticket: token })),
  status: (ticket: string) => post("status", { ticket }, z.object({ saved: z.boolean() })),
};
