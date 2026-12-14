import { Bookmark, Check, ChevronDown, ShoppingBasket } from "lucide-react";
import { useState } from "react";
import { insights, type Offer, type Receipt, summarize } from "./domain.ts";
import { Product } from "./Product.tsx";
import { countLabel, money, shortDate } from "./ui.tsx";

export function Pantry({ receipts, now }: { receipts: Receipt[]; now: number }) {
  const [days, setDays] = useState(30);
  const [expanded, setExpanded] = useState<string>();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const since = days === 0 ? 0 : start.setDate(start.getDate() - days + 1);
  const totals = summarize(receipts, since);
  const items = insights(receipts, since);
  return (
    <>
      <div className="period">
        {[7, 30, 90, 0].map((d) => (
          <button type="button" key={d} aria-pressed={days === d} onClick={() => setDays(d)}>
            {d ? `${d} days` : "All time"}
          </button>
        ))}
      </div>
      <section className="totals">
        <div>
          <small>Spent</small>
          <b>{money(totals.spendCents)}</b>
        </div>
        <div>
          <small>Trips</small>
          <b>{totals.trips}</b>
        </div>
        <div>
          <small>Items</small>
          <b>{totals.units}</b>
        </div>
      </section>
      <h3>Buying patterns</h3>
      {items.length === 0 && <p>No purchases in this period.</p>}
      {items.map((item) => {
        const open = expanded === item.name;
        const due = item.nextAt;
        return (
          <section key={item.name} className="pattern">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setExpanded(open ? undefined : item.name)}
              className="row"
            >
              <Product name={item.name} size={42} />
              <span className="grow">
                <strong>{item.name}</strong>
                <small>
                  {item.intervalDays
                    ? `Every ${countLabel(item.intervalDays, "day")}`
                    : "One purchase day"}
                </small>
              </span>
              <span className="right">
                <strong>{money(item.spendCents)}</strong>
                <small>{countLabel(item.units, "unit")}</small>
              </span>
              <ChevronDown size={16} />
            </button>
            {open && (
              <div className="stats">
                <div className="spread">
                  <span>Preferred brand</span>
                  <b>{item.brand}</b>
                </div>
                <div className="spread">
                  <span>Usual size</span>
                  <b>{item.size}</b>
                </div>
                <div className="spread">
                  <span>Units per trip</span>
                  <b>{item.quantity}</b>
                </div>
                <div className="spread">
                  <span>Last purchase</span>
                  <b>{shortDate(item.lastAt)}</b>
                </div>
                <div className="spread">
                  <span>Estimated restock</span>
                  <b>{due ? shortDate(due) : "Need another date"}</b>
                </div>
              </div>
            )}
          </section>
        );
      })}
      <p className="note">
        Totals use the selected period. Usual purchases and restock dates use all trips. Timing
        reflects repeat purchases and can’t measure what’s left at home.
      </p>
    </>
  );
}

export function Deals({
  deals,
  clipped,
  onClip,
}: {
  deals: Offer[];
  clipped: string[];
  onClip: (id: string) => void;
}) {
  const [savedOnly, setSavedOnly] = useState(false);
  const visible = deals.filter((d) => !savedOnly || clipped.includes(d.id));
  return (
    <>
      <div className="period">
        <button type="button" aria-pressed={!savedOnly} onClick={() => setSavedOnly(false)}>
          Matched
        </button>
        <button type="button" aria-pressed={savedOnly} onClick={() => setSavedOnly(true)}>
          Saved
        </button>
      </div>
      <p className="note">
        Sample deals for brands and sizes you’ve bought. For demonstration only.
      </p>
      {!visible.length && (
        <div className="empty">
          <ShoppingBasket />
          <p>{savedOnly ? "Save a deal to find it here." : "No matching deals yet."}</p>
        </div>
      )}
      {visible.map((deal) => {
        const saved = clipped.includes(deal.id);
        return (
          <section className="offer" key={deal.id}>
            <div className="row">
              <Product name={deal.name} size={57} />
              <span className="grow">
                <strong>{money(deal.discountCents)} off</strong>
                <span>{deal.name}</span>
                <small>
                  {deal.brand} · {deal.size}
                </small>
              </span>
              <button
                type="button"
                className="icon"
                aria-pressed={saved}
                aria-label={(saved ? "Unsave " : "Save ") + deal.name}
                onClick={() => onClip(deal.id)}
              >
                {saved ? <Check /> : <Bookmark size={19} />}
              </button>
            </div>
            <div className="spread">
              <span>{deal.store}</span>Through {shortDate(deal.expiresAt - 1)}
            </div>
          </section>
        );
      })}
    </>
  );
}
