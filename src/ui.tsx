import { Sprout, Store, Waves, X } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import type { Item } from "./domain.ts";
import lynx from "./lynx.png";
import { Product } from "./Product.tsx";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const money = (cents: number) => usd.format(cents / 100);
export function shortDate(time: number) {
  return new Date(time).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
export function countLabel(count: number, noun = "item") {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

export function Brand() {
  return (
    <span className="brand">
      <img src={lynx} width="38" height="38" alt="" />
      Lynx
    </span>
  );
}

export function Merchant({ store }: { store: string }) {
  const Icon = store === "Grove Market" ? Sprout : store === "Coast Co-op" ? Waves : Store;
  return (
    <span className={`merchant ${Icon === Waves ? "ocean" : Icon === Store ? "ochre" : ""}`}>
      <Icon size={23} strokeWidth={2.1} />
    </span>
  );
}

export function Line({ item, children }: { item: Item; children?: ReactNode }) {
  return (
    <div className="line">
      <Product name={item.name} />
      <div className="grow">
        <strong>{item.name}</strong>
        <small>
          {item.brand} · {item.size}
        </small>
      </div>
      {children ?? <span className="muted">× {item.quantity}</span>}
      <strong className="price">{money(item.unitCents * item.quantity)}</strong>
    </div>
  );
}

export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={close}>
      <div className="spread">
        <h2>{title}</h2>
        <button type="button" className="icon" aria-label="Close" onClick={close}>
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
