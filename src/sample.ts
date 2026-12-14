import type { Item, Offer, Receipt } from "./domain.ts";

// Fictional USD prices and store offers for the interactive demo.
function product(name: string, brand: string, size: string, unitCents: number): Item {
  return { name, brand, size, unitCents, quantity: 1 };
}
const milk = product("Oat milk", "Oatly", "64 fl oz", 549);
const coffee = product("Coffee", "Verve", "12 oz", 1599);
const eggs = product("Eggs", "Vital Farms", "12 ct", 699);
const avocado = product("Avocados", "Hass", "1 each", 179);
const bread = product("Sourdough", "Tartine", "24 oz", 749);
const yogurt = product("Greek yogurt", "Fage", "32 oz", 649);
const berries = product("Blueberries", "Driscoll’s", "1 pint", 499);
const pasta = product("Pasta", "De Cecco", "16 oz", 349);
const otherMilk = product("Oat milk", "Chobani", "52 fl oz", 479);
const otherCoffee = product("Coffee", "Stumptown", "12 oz", 1499);

export const catalog: Item[] = [
  milk,
  coffee,
  eggs,
  avocado,
  bread,
  yogurt,
  berries,
  pasta,
  otherMilk,
  otherCoffee,
];

function offset(time: number, days: number): number {
  const date = new Date(time);
  return date.setDate(date.getDate() + days);
}

/** Stable IDs keep the sample ledger distinct from real register submissions. */
export function sampleReceipts(now: number): Receipt[] {
  const grove = "Grove Market";
  const orchard = "Orchard Foods";
  const coast = "Coast Co-op";
  const avocados = { ...avocado, quantity: 3 };
  const cartons = { ...milk, quantity: 2 };

  function trip(daysAgo: number, store: string, ...items: Item[]): Receipt {
    return {
      id: `cdfedac8-1d8e-41d1-99fa-${String(daysAgo).padStart(12, "0")}`,
      store,
      purchasedAt: offset(new Date(now).setHours(12, 0, 0, 0), -daysAgo),
      items: items.map((item) => ({ ...item })),
    };
  }
  return [
    trip(1, grove, coffee, eggs, berries, avocados),
    trip(3, coast, bread, yogurt),
    trip(6, grove, cartons, avocados, berries),
    trip(9, orchard, bread, eggs, pasta),
    trip(13, grove, cartons, yogurt, berries),
    trip(15, coast, coffee, bread, avocados),
    trip(17, orchard, eggs, pasta),
    trip(20, grove, cartons, avocados, berries),
    trip(22, coast, bread, yogurt),
    trip(25, orchard, eggs, pasta, berries),
    trip(27, grove, otherMilk, avocados, yogurt),
    trip(29, coast, otherCoffee, bread),
    trip(34, grove, cartons, eggs, yogurt, berries),
    trip(36, orchard, bread, avocados, pasta),
    trip(41, grove, cartons, berries, eggs, yogurt),
    trip(43, coast, coffee, bread, avocados),
    trip(48, grove, cartons, eggs, avocados),
    trip(50, orchard, bread, pasta, yogurt),
    trip(55, grove, otherMilk, berries, eggs),
    trip(57, coast, coffee, bread, avocados),
    trip(62, orchard, cartons, eggs, pasta, yogurt),
    trip(69, grove, cartons, eggs, berries),
    trip(71, coast, otherCoffee, bread, avocados),
  ];
}

/** Each store refreshes its sample circular on a fixed local weekday. */
export function offers(now: number): Offer[] {
  const today = new Date(now);
  const midnight = today.setHours(0, 0, 0, 0);
  const refreshDay = {
    "Grove Market": 1,
    "Orchard Foods": 2,
    "Coast Co-op": 3,
  };
  function deal(item: Item, discountCents: number, store: keyof typeof refreshDay): Offer {
    const elapsed = (today.getDay() - refreshDay[store] + 7) % 7;
    const startsAt = offset(midnight, -elapsed);
    return {
      id: `${item.brand}-${startsAt}`,
      name: item.name,
      brand: item.brand,
      size: item.size,
      store,
      discountCents,
      startsAt,
      expiresAt: offset(startsAt, 7),
    };
  }
  return [
    deal(milk, 150, "Grove Market"),
    deal(coffee, 300, "Coast Co-op"),
    deal(eggs, 100, "Orchard Foods"),
    deal(bread, 125, "Coast Co-op"),
    deal(berries, 100, "Grove Market"),
    deal(yogurt, 175, "Orchard Foods"),
  ];
}
