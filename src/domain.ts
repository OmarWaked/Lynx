import { z } from "zod";

const label = (limit: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(limit)
    .refine(
      (value) => !/[\p{Cc}\p{Bidi_Control}]/u.test(value),
      "Labels cannot contain control characters",
    );

const itemSchema = z.strictObject({
  name: label(80),
  brand: label(60),
  size: label(40),
  quantity: z.int().min(1).max(999),
  unitCents: z.int().min(0).max(9_999_999),
});

export const receiptSchema = z.strictObject({
  id: z.uuid(),
  store: label(80),
  purchasedAt: z
    .int()
    .min(Date.UTC(2000, 0, 1))
    .refine((time) => time <= Date.now() + 5 * 60_000, "Purchase date is in the future"),
  items: z.array(itemSchema).min(1).max(100),
});

export type Item = z.infer<typeof itemSchema>;
export type Receipt = z.infer<typeof receiptSchema>;

export interface Offer {
  id: string;
  name: string;
  brand: string;
  size: string;
  store: string;
  discountCents: number;
  startsAt: number;
  expiresAt: number;
}

export interface Summary {
  spendCents: number;
  units: number;
  trips: number;
}

export interface Insight extends Summary {
  name: string;
  brand: string;
  size: string;
  quantity: number;
  intervalDays: number | null;
  nextAt: number | null;
  lastAt: number;
}

export function normalize(text: string): string {
  return text.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
}

export function receiptTotal({ items }: Pick<Receipt, "items">): number {
  return items.reduce((sum, item) => sum + item.quantity * item.unitCents, 0);
}

type Visit = Pick<Receipt, "purchasedAt" | "items">;

function units({ items }: Visit): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

/** Each receipt counts as one trip. The lower bound is inclusive. */
export function summarize(receipts: readonly Visit[], since = 0): Summary {
  const totals = { spendCents: 0, units: 0, trips: 0 };
  for (const visit of receipts) {
    if (visit.purchasedAt < since) continue;
    totals.trips++;
    totals.spendCents += receiptTotal(visit);
    totals.units += units(visit);
  }
  return totals;
}

// Count each choice only once per trip, even for split lines. Newest trip wins ties.
function favorite<T extends string | number>(choices: T[][]): T {
  const counts = new Map<T, number>();
  for (const trip of choices) {
    for (const choice of new Set(trip)) {
      counts.set(choice, (counts.get(choice) ?? 0) + 1);
    }
  }
  let best: T | undefined;
  let votes = 0;
  for (const [choice, count] of counts) {
    if (count > votes) {
      best = choice;
      votes = count;
    }
  }
  if (best === undefined) throw new Error("Missing purchase history");
  return best;
}

// Compare calendar days instead of 24-hour blocks, including across DST changes.
export function dayNumber(timestamp: number): number {
  const date = new Date(timestamp);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
}

export function medianGap(days: number[]): number | null {
  const dates = [...new Set(days)].sort((a, b) => b - a);
  const gaps: number[] = [];
  for (const [index, day] of dates.entries()) {
    const previous = dates[index - 1];
    if (previous !== undefined) gaps.push(previous - day);
  }
  gaps.sort((a, b) => a - b);
  const low = gaps[Math.floor((gaps.length - 1) / 2)];
  const high = gaps[Math.floor(gaps.length / 2)];
  return low === undefined || high === undefined ? null : Math.round((low + high) / 2);
}

/** Use all known trips for preferences and cadence, even when filtering recent totals. */
export function insights(receipts: readonly Receipt[], since = 0): Insight[] {
  const history = new Map<string, Visit[]>();
  const newestFirst = [...receipts].sort((a, b) => b.purchasedAt - a.purchasedAt);
  for (const { purchasedAt, items } of newestFirst) {
    const basket = new Map<string, Item[]>();
    for (const item of items) {
      const key = normalize(item.name);
      const lines = basket.get(key) ?? [];
      lines.push(item);
      basket.set(key, lines);
    }
    for (const [key, lines] of basket) {
      const visits = history.get(key) ?? [];
      visits.push({ purchasedAt, items: lines });
      history.set(key, visits);
    }
  }

  const results: Insight[] = [];
  for (const visits of history.values()) {
    const latest = visits[0];
    const name = latest?.items[0]?.name;
    if (!latest || !name || latest.purchasedAt < since) continue;

    const brandKey = favorite(visits.map((v) => v.items.map((i) => normalize(i.brand))));
    const brandLines = visits.map((v) => v.items.filter((i) => normalize(i.brand) === brandKey));
    const sizeKey = favorite(brandLines.map((lines) => lines.map((i) => normalize(i.size))));
    const variant = brandLines.flat().find((i) => normalize(i.size) === sizeKey);
    if (!variant) throw new Error("Missing preferred variant");

    const intervalDays = medianGap(visits.map((v) => dayNumber(v.purchasedAt)));
    const next = new Date(latest.purchasedAt);
    results.push({
      ...summarize(visits, since),
      name,
      brand: variant.brand,
      size: variant.size,
      quantity: favorite(visits.map((visit) => [units(visit)])),
      lastAt: latest.purchasedAt,
      intervalDays,
      nextAt: intervalDays === null ? null : next.setDate(next.getDate() + intervalDays),
    });
  }
  return results.sort((a, b) => b.spendCents - a.spendCents || b.lastAt - a.lastAt);
}

function variantKey(item: Pick<Item, "name" | "brand" | "size">): string {
  return JSON.stringify([item.name, item.brand, item.size].map(normalize));
}

/** Exact product, brand and pack-size matches at any store. Expiry is exclusive. */
export function matchedOffers(
  receipts: readonly Receipt[],
  offers: readonly Offer[],
  now: number,
): Offer[] {
  const bought = new Set<string>();
  for (const receipt of receipts) {
    if (receipt.purchasedAt <= now) {
      for (const item of receipt.items) bought.add(variantKey(item));
    }
  }
  return offers.filter(
    (offer) => offer.startsAt <= now && now < offer.expiresAt && bought.has(variantKey(offer)),
  );
}
