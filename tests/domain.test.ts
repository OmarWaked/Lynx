import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import {
  dayNumber,
  type Item,
  insights,
  matchedOffers,
  medianGap,
  type Offer,
  type Receipt,
  receiptSchema,
  receiptTotal,
  summarize,
} from "../src/domain.ts";
import { catalog, offers, sampleReceipts } from "../src/sample.ts";

const milk: Item = {
  name: "Oat milk",
  brand: "A",
  size: "1 L",
  unitCents: 450,
  quantity: 1,
};
const bread: Item = {
  name: "Bread",
  brand: "B",
  size: "1 loaf",
  unitCents: 700,
  quantity: 2,
};

// Use local dates so this sequence crosses a daylight saving boundary in Pacific time.
const day = (date: number, hour = 9) => new Date(2025, 2, date, hour).getTime();
function trip(purchasedAt: number, ...items: Item[]): Receipt {
  return { id: randomUUID(), purchasedAt, store: "Market", items };
}

test("validate receipts at the boundary and derive totals instead of trusting the till", () => {
  const sale = trip(day(4), milk, bread);
  assert.deepEqual(receiptSchema.parse({ ...sale, store: " Market " }), sale);
  assert.equal(receiptTotal(sale), 1850);
  for (const change of [
    { id: "foo" },
    { store: "  " },
    { store: "a".repeat(81) },
    { purchasedAt: 0 },
    { purchasedAt: Date.now() + 3600_000 },
    { items: [] },
    { items: Array(101).fill(milk) },
    { total: 100 },
  ]) {
    assert.equal(receiptSchema.safeParse({ ...sale, ...change }).success, false);
  }
  for (const change of [
    { quantity: 0 },
    { quantity: 1.5 },
    { quantity: 1000 },
    { unitCents: -1 },
    { unitCents: 19.95 },
    { unitCents: "500" },
    { unitCents: 10_000_000 },
    { name: " " },
    { name: "fake\nlabel" },
    { brand: "A\u202E123" },
    { size: "" },
  ]) {
    assert.equal(
      receiptSchema.safeParse({ ...sale, items: [{ ...milk, ...change }] }).success,
      false,
    );
  }
});

test("filter totals by the inclusive start of a period without erasing earlier preferences", () => {
  const alternate = { ...milk, brand: "C", size: "2 L" };
  const history = [trip(day(2), milk, bread), trip(day(16), alternate), trip(day(9), milk, milk)];
  assert.deepEqual(summarize(history), {
    spendCents: 3200,
    units: 6,
    trips: 3,
  });
  assert.deepEqual(summarize(history, day(9)), {
    spendCents: 1350,
    units: 3,
    trips: 2,
  });
  assert.deepEqual(insights(history, day(16)), [
    {
      name: "Oat milk",
      spendCents: 450,
      units: 1,
      trips: 1,
      brand: "A",
      size: "1 L",
      quantity: 1,
      intervalDays: 7,
      lastAt: day(16),
      nextAt: day(23),
    },
  ]);
  assert.deepEqual(insights(history, day(17)), []);
  assert.deepEqual(summarize([]), { spendCents: 0, units: 0, trips: 0 });
});

test("one day of purchases cannot establish cadence even with multiple receipts", () => {
  const [result] = insights([trip(day(9), milk), trip(day(9, 16), milk)]);
  assert.equal(result?.trips, 2);
  assert.equal(result?.intervalDays, null);
  assert.equal(result?.nextAt, null);
});

test("median uses distinct local dates and resists unusually long gaps", () => {
  const history = [1, 8, 15, 45].map((date) => trip(day(date), milk));
  history.push(trip(day(45, 16), milk));
  const [result] = insights(history);
  assert.equal(result?.intervalDays, 7);
  assert.equal(result?.nextAt, day(52, 16));
  assert.equal(insights([1, 8, 16].map((date) => trip(day(date), bread)))[0]?.intervalDays, 8);
});

test("combine split lines per trip, group normalized names, and break ties by recency", () => {
  const history = [
    trip(day(1), milk, milk, bread),
    trip(day(8), {
      ...milk,
      name: "OAT   MILK",
      brand: "C",
      size: "2 L",
      quantity: 3,
    }),
  ];
  const [first, second] = insights(history);
  assert.equal(first?.name, "OAT   MILK");
  assert.equal(first?.brand, "C");
  assert.equal(first?.size, "2 L");
  assert.equal(first?.quantity, 3);
  assert.equal(first?.units, 5);
  assert.equal(first?.trips, 2);
  assert.equal(second?.name, "Bread");
  assert.equal(insights(history.slice(0, 1)).find((i) => i.name === "Oat milk")?.quantity, 2);
});

test("offers match purchased variants across stores with inclusive start and exclusive end", () => {
  const deal: Offer = {
    id: "a",
    name: "OAT milk",
    brand: "a",
    size: "1  L",
    discountCents: 75,
    store: "Other shop",
    startsAt: day(1),
    expiresAt: day(8),
  };
  const circular = [
    deal,
    { ...deal, brand: "C" },
    { ...deal, size: "2 L" },
    { ...deal, name: "Milk" },
  ];
  const sales = [trip(day(0), milk, milk)];
  assert.deepEqual(matchedOffers(sales, circular, day(0)), []);
  assert.deepEqual(matchedOffers(sales, circular, day(1)), [deal]);
  assert.deepEqual(matchedOffers(sales, circular, day(8)), []);
  assert.deepEqual(matchedOffers([], circular, day(4)), []);
  assert.deepEqual(matchedOffers([trip(day(5), milk)], circular, day(4)), []);
});

test("demo ledger, catalog and active offers are reproducible and mutually consistent", () => {
  const now = day(15);
  const sales = sampleReceipts(now);
  assert.deepEqual(sampleReceipts(now), sales);
  assert.equal(new Set(sales.map((sale) => sale.id)).size, sales.length);
  for (const sale of sales) receiptSchema.parse(sale);
  receiptSchema.parse(trip(now, ...catalog));
  const deals = offers(now);
  assert.equal(new Set(deals.map((deal) => deal.id)).size, deals.length);
  assert.deepEqual(matchedOffers(sales, deals, now), deals);
  const oat = insights(sales).find((i) => i.name === "Oat milk");
  assert.equal(oat?.brand, "Oatly");
  assert.equal(oat?.quantity, 2);
  assert.equal(oat?.nextAt, day(16, 12));
});

test("a saved offer keeps the same identity through its advertised last day", () => {
  for (const offer of offers(day(8))) {
    assert.ok(offers(offer.expiresAt - 1).some((entry) => entry.id === offer.id));
    assert.ok(!offers(offer.expiresAt).some((entry) => entry.id === offer.id));
  }
});

test("run-out history counts distinct local dates across daylight savings", () => {
  assert.equal(medianGap([]), null);
  assert.equal(medianGap([dayNumber(day(8)), dayNumber(day(8, 20))]), null);
  assert.equal(medianGap([day(15), day(8), day(29), day(1), day(8, 20)].map(dayNumber)), 7);
});
