import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { type TestContext, test } from "node:test";
import { createRelay } from "../server/relay.ts";
import type { Receipt } from "../src/domain.ts";

const receipt: Receipt = {
  id: randomUUID(),
  purchasedAt: Date.now(),
  store: "Green Market",
  items: [{ name: "Milk", brand: "Farm", size: "1 L", quantity: 2, unitCents: 249 }],
};

type Pass = { code: string; secret: string; expiresAt: number };

async function setup(t: TestContext) {
  let clock = Date.now();
  const server = createRelay({ now: () => clock });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    await once(server, "close");
  });
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  const base = `http://127.0.0.1:${addr.port}/api/`;

  async function post<T = unknown>(path: string, body: unknown, expected = 200) {
    const res = await fetch(base + path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(res.status, expected);
    assert.equal(res.headers.get("cache-control"), "no-store");
    const json = await res.json();
    if (expected !== 200) assert.equal(typeof json.error, "string");
    return json as T;
  }

  return {
    base,
    post,
    issue: () => post<Pass>("passes", {}),
    advance: (ms: number) => {
      clock += ms;
    },
  };
}

test("only the shopper can receive and acknowledge a receipt", async (t) => {
  const { post, issue } = await setup(t);
  const { code, secret } = await issue();
  const other = await issue();
  assert.match(code, /^lynx1_[a-f0-9]{32}$/);
  assert.notEqual(code, other.code);
  assert.deepEqual(await post("inbox", { secret }), { receipt: null });
  await post("ack", { secret, id: receipt.id }, 409);

  const result = await post<{ ticket: string }>("checkout", { code, receipt });
  const { ticket } = result;
  assert.deepEqual(Object.keys(result), ["ticket"]);
  assert.notEqual(secret, ticket);
  assert.deepEqual(await post("status", { ticket }), { saved: false });
  assert.deepEqual(await post("inbox", { secret: other.secret }), {
    receipt: null,
  });
  await post("inbox", { secret: ticket }, 410);
  await post("status", { ticket: secret }, 410);
  await post("ack", { secret: ticket, id: receipt.id }, 410);
  await post("ack", { secret, id: randomUUID() }, 409);
  assert.deepEqual(await post("inbox", { secret }), { receipt });
  assert.deepEqual(await post("inbox", { secret }), { receipt });

  for (let attempt = 0; attempt < 2; attempt++) {
    assert.deepEqual(await post("ack", { secret, id: receipt.id }), {
      saved: true,
    });
    assert.deepEqual(await post("status", { ticket }), { saved: true });
  }
  assert.deepEqual(await post("inbox", { secret }), { receipt: null });
  assert.deepEqual(await post("checkout", { code, receipt }), { ticket });
  await post("checkout", { code, receipt: { ...receipt, store: "Changed" } }, 409);
});

test("concurrent identical checkouts share one ticket and reject a different receipt", async (t) => {
  const { issue, post } = await setup(t);
  const { code, secret } = await issue();
  const checkout = () => post("checkout", { code, receipt });
  const [a, b] = await Promise.all([checkout(), checkout()]);
  assert.deepEqual(a, b);
  await post("checkout", { code, receipt: { ...receipt, id: randomUUID() } }, 409);
  assert.deepEqual(await post("inbox", { secret }), { receipt });
});

test("scan deadline and delivery deadline are independent and retries cannot extend them", async (t) => {
  const { issue, advance, post } = await setup(t);
  const { code, secret } = await issue();
  const unused = await issue();
  advance(299_999);
  const { ticket } = await post<{ ticket: string }>("checkout", {
    code,
    receipt,
  });
  advance(1);
  await post("checkout", { code: unused.code, receipt }, 410);
  await post("inbox", { secret: unused.secret }, 410);
  advance(299_998);
  assert.deepEqual(await post("checkout", { code, receipt }), { ticket });
  assert.deepEqual(await post("inbox", { secret }), { receipt });
  advance(1);
  await post("checkout", { code, receipt }, 410);
  await post("inbox", { secret }, 410);
  await post("ack", { secret, id: receipt.id }, 410);
  await post("status", { ticket }, 410);
});

test("invalid or oversized input fails before consuming the pass", async (t) => {
  const { issue, base, post } = await setup(t);
  const { code } = await issue();
  await post("checkout", { code, receipt: { ...receipt, items: [] } }, 400);
  await post("checkout", { code, receipt, extra: "unexpected" }, 400);
  await post("checkout", { code, receipt: { ...receipt, store: "x".repeat(128 * 1024) } }, 413);
  await post("unknown", {}, 404);
  const malformed = await fetch(`${base}checkout`, {
    method: "POST",
    body: "{",
    headers: { "content-type": "application/json" },
  });
  assert.equal(malformed.status, 400);
  const wrongType = await fetch(`${base}checkout`, {
    method: "POST",
    body: JSON.stringify({ code, receipt }),
  });
  assert.equal(wrongType.status, 415);
  await post("checkout", { code, receipt });
});

test("CORS preflight only reflects the native app origins", async (t) => {
  const { base } = await setup(t);
  for (const origin of [
    "capacitor://localhost",
    "https://localhost",
    "https://untrusted.example",
  ]) {
    const allowed = !origin.includes("untrusted");
    const res = await fetch(`${base}passes`, {
      method: "OPTIONS",
      headers: { origin, "access-control-request-method": "POST" },
    });
    assert.equal(res.status, allowed ? 204 : 403);
    assert.equal(res.headers.get("access-control-allow-origin"), allowed ? origin : null);
    const post = await fetch(`${base}passes`, {
      method: "POST",
      headers: { origin },
    });
    assert.equal(post.status, allowed ? 200 : 403);
  }
  const local = await fetch(`${base}passes`, {
    method: "POST",
    headers: { origin: new URL(base).origin },
  });
  assert.equal(local.status, 200);
});

test("capacity limits never evict a pending receipt", async (t) => {
  const { post, issue, advance } = await setup(t);
  const { code, secret } = await issue();
  await post("checkout", { code, receipt });
  for (let i = 1; i < 128; i++) await issue();
  await post("passes", {}, 429);
  assert.deepEqual(await post("inbox", { secret }), { receipt });
  advance(300_000);
  await issue();
});
