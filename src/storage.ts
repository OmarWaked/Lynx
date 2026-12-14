import { type DBSchema, openDB } from "idb";
import { normalize, type Receipt } from "./domain.ts";

interface Vault extends DBSchema {
  receipts: { key: string; value: Receipt };
  clipped: { key: string; value: string };
  runouts: { key: [string, number]; value: { product: string; day: number } };
}
const database = openDB<Vault>("lynx-checkout", 2, {
  upgrade(db, version) {
    if (version < 1) {
      db.createObjectStore("receipts", { keyPath: "id" });
      db.createObjectStore("clipped");
    }
    if (version < 2) db.createObjectStore("runouts", { keyPath: ["product", "day"] });
  },
});

export async function loadHistory() {
  const db = await database;
  return {
    purchases: await db.getAll("receipts"),
    clipped: await db.getAll("clipped"),
    runouts: await db.getAll("runouts"),
  };
}

// The same delivery can arrive more than once after an interrupted ACK.
export async function saveReceipt(receipt: Receipt) {
  const db = await database;
  const tx = db.transaction("receipts", "readwrite");
  const existing = await tx.store.get(receipt.id);
  if (!existing) await tx.store.add(receipt);
  await tx.done;
  if (existing && JSON.stringify(existing) !== JSON.stringify(receipt)) {
    throw new Error("Receipt ID conflict");
  }
}

export async function clip(id: string, save: boolean) {
  const db = await database;
  if (save) await db.put("clipped", id, id);
  else await db.delete("clipped", id);
}
export async function removeReceipt(id: string) {
  await (await database).delete("receipts", id);
}

// One observation per product and local calendar date across all brands.
export async function markRunout(name: string, day: number, record: boolean) {
  const db = await database;
  const product = normalize(name);
  if (record) await db.put("runouts", { product, day });
  else await db.delete("runouts", [product, day]);
}
