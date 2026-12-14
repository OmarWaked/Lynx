import {
  ArrowLeft,
  ArrowRight,
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  QrCode,
  ReceiptText,
  Search,
  Settings2,
  TicketPercent,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { native, standalone } from "./api.ts";
import { matchedOffers, type Receipt, receiptTotal, summarize } from "./domain.ts";
import { Deals, Pantry } from "./Pantry.tsx";
import { PassCard } from "./PassCard.tsx";
import { RelaySettings } from "./RelaySettings.tsx";
import { offers, sampleReceipts } from "./sample.ts";
import { clip, loadHistory, markRunout, removeReceipt } from "./storage.ts";
import { Brand, countLabel, Line, Merchant, Modal, money, shortDate } from "./ui.tsx";
import { usePass } from "./usePass.ts";

const tabs = [
  ["Pass", QrCode],
  ["Receipts", ReceiptText],
  ["Pantry", ChartNoAxesColumn],
  ["Deals", TicketPercent],
] as const;
type Tab = (typeof tabs)[number][0];
type View = Tab | "Detail";
export interface ShopperProps {
  scanning: boolean;
  showRegister: () => void;
  scanIndex: number;
  onDelivery: () => void;
  demo: boolean;
}

function ReceiptLink({
  receipt,
  open,
  sample,
}: {
  receipt: Receipt;
  open: () => void;
  sample: boolean;
}) {
  return (
    <button type="button" className="row receipt-link" onClick={open}>
      <Merchant store={receipt.store} />
      <span className="grow">
        <strong>{receipt.store}</strong>
        <small>
          {shortDate(receipt.purchasedAt)} · {countLabel(summarize([receipt]).units)}
          {sample ? " · Sample" : ""}
        </small>
      </span>
      <strong>{money(receiptTotal(receipt))}</strong>
      <ChevronRight size={16} />
    </button>
  );
}

export function Shopper({ scanning, showRegister, scanIndex, onDelivery, demo }: ShopperProps) {
  const [tab, setTab] = useState<Tab>("Pass");
  const [detail, setDetail] = useState<Receipt>();
  const [fresh, setFresh] = useState(false);
  const [panel, setPanel] = useState<"settings" | "delete">();
  const [dealReceipt, setDealReceipt] = useState<Receipt>();
  const [query, setQuery] = useState("");
  const [now, setNow] = useState(Date.now);
  const [samples, setSamples] = useState(
    () =>
      localStorage.getItem("lynx.samples") === "true" ||
      (localStorage.getItem("lynx.samples") === null && demo),
  );
  const [history, setHistory] = useState<Awaited<ReturnType<typeof loadHistory>>>();
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      setHistory(await loadHistory());
      setError("");
    } catch {
      setError("Could not open purchases on this device. Check storage access.");
    }
  }, []);
  const scroll = useRef<HTMLDivElement>(null);
  const view: View = detail ? "Detail" : tab;
  const navigate = useCallback((next: Tab, receipt?: Receipt, received = false) => {
    setDetail(receipt);
    setDealReceipt(undefined);
    setFresh(received);
    setTab(next);
    setPanel(undefined);
    setNow(Date.now());
    if (scroll.current) scroll.current.scrollTop = 0;
  }, []);
  useEffect(() => {
    void refresh();
    const update = () => {
      setNow(Date.now());
      void refresh();
    };
    window.addEventListener("focus", update);
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      window.removeEventListener("focus", update);
      clearInterval(timer);
    };
  }, [refresh]);

  useEffect(() => {
    if (scanIndex > 0) navigate("Pass");
  }, [scanIndex, navigate]);
  const delivered = useCallback(
    (receipt: Receipt) => {
      void refresh();
      navigate("Receipts", receipt, true);
      onDelivery();
    },
    [navigate, refresh, onDelivery],
  );
  const { pass, problem, reconnect } = usePass(!!history, delivered);
  const receipts = [...(history?.purchases ?? []), ...(samples ? sampleReceipts(now) : [])].sort(
    (a, b) => b.purchasedAt - a.purchasedAt,
  );
  const latest = receipts[0];
  const matches = matchedOffers(receipts, offers(now), now);
  const savings = detail ? matchedOffers([detail], offers(now), now).length : 0;
  const saved = history?.clipped ?? [];
  const isSample = (receipt: Receipt) => !history?.purchases.some((p) => p.id === receipt.id);
  const shown = receipts.filter((r) =>
    [r.store, ...r.items.flatMap((i) => [i.name, i.brand])].some((value) =>
      value.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );
  async function modify(action: Promise<unknown>) {
    try {
      await action;
      await refresh();
    } catch {
      setError("Changes couldn’t be saved. Check storage space.");
    }
  }

  return (
    <section className="phone" aria-label="Shopper app">
      <div className="screen">
        <div className="phone-top spread">
          {detail ? (
            <button type="button" className="link" onClick={() => navigate(tab)}>
              <ArrowLeft size={19} />
              {tab}
            </button>
          ) : tab === "Pass" ? (
            <Brand />
          ) : (
            <h2>{tab}</h2>
          )}
          <button
            type="button"
            className="icon"
            aria-label="Shopper settings"
            onClick={() => setPanel("settings")}
          >
            <Settings2 size={19} />
          </button>
        </div>
        <div ref={scroll} className="pages">
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {problem && (
            <p role="alert" className="error">
              {problem}{" "}
              <button type="button" className="link" onClick={reconnect}>
                Retry
              </button>
            </p>
          )}
          {detail ? (
            <>
              {fresh && (
                <div className="success-strip" role="status">
                  <Check size={17} /> Receipt saved
                </div>
              )}
              <div className="ticket">
                <Merchant store={detail.store} />
                <h2>{detail.store}</h2>
                <small>
                  {new Date(detail.purchasedAt).toLocaleString("en-US", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </small>
                <div className="lines">
                  {detail.items.map((item, i) => (
                    <Line key={item.name + String(i)} item={item} />
                  ))}
                </div>
                <div className="spread total">
                  <b>Total</b>
                  <b>{money(receiptTotal(detail))}</b>
                </div>
              </div>
              {savings > 0 && (
                <button
                  type="button"
                  className="primary accent"
                  onClick={() => {
                    navigate("Deals");
                    setDealReceipt(detail);
                  }}
                >
                  {countLabel(savings, "matching deal")}
                  <ArrowRight size={18} />
                </button>
              )}
              {!isSample(detail) && (
                <button type="button" className="link remove" onClick={() => setPanel("delete")}>
                  <Trash2 size={15} />
                  Delete receipt
                </button>
              )}
            </>
          ) : null}
          {view === "Pass" && (
            <>
              <PassCard pass={pass} scanning={scanning} />
              <div className="spread latest">
                <h3>Latest receipt</h3>
                <button type="button" className="link" onClick={() => navigate("Receipts")}>
                  View all <ArrowRight size={15} />
                </button>
              </div>
              {latest ? (
                <ReceiptLink
                  receipt={latest}
                  open={() => navigate("Pass", latest)}
                  sample={isSample(latest)}
                />
              ) : (
                <p className="note">Your first receipt will appear here after checkout.</p>
              )}
              {matches.length > 0 && (
                <button type="button" className="deal-link row" onClick={() => navigate("Deals")}>
                  <TicketPercent size={19} />
                  {countLabel(matches.length, "deal")} for your usuals
                  <ChevronRight size={16} />
                </button>
              )}
              {native && (
                <button type="button" className="link center" onClick={showRegister}>
                  Try the register <ArrowRight size={16} />
                </button>
              )}
            </>
          )}
          {view === "Receipts" && (
            <>
              <label className="search">
                <Search size={18} />
                <input
                  type="search"
                  placeholder="Search stores, items or brands"
                  aria-label="Search receipts"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <div className="spread latest">
                <h3>{countLabel(shown.length, "receipt")}</h3>
                <strong>{money(summarize(shown).spendCents)}</strong>
              </div>
              {shown.map((r) => (
                <ReceiptLink
                  key={r.id}
                  receipt={r}
                  open={() => navigate("Receipts", r)}
                  sample={isSample(r)}
                />
              ))}
              {!shown.length && (
                <p>
                  {query
                    ? "No receipts match your search."
                    : "Show your pass at checkout to start your history."}
                </p>
              )}
            </>
          )}
          {view === "Pantry" && (
            <Pantry
              receipts={receipts}
              now={now}
              runouts={history?.runouts ?? []}
              onMark={(name, day, record) => modify(markRunout(name, day, record))}
            />
          )}
          {view === "Deals" && (
            <Deals
              receiptDeals={
                dealReceipt ? matchedOffers([dealReceipt], offers(now), now) : undefined
              }
              deals={matches}
              clipped={saved}
              onClip={(id) => modify(clip(id, !saved.includes(id)))}
            />
          )}
        </div>
        <nav className="phone-tabs" aria-label="Shopper">
          {tabs.map(([name, Icon]) => (
            <button
              type="button"
              key={name}
              aria-current={tab === name ? "page" : undefined}
              onClick={() => navigate(name)}
            >
              <Icon size={22} />
              {name}
            </button>
          ))}
        </nav>
      </div>
      {panel === "settings" && (
        <Modal title="Shopper settings" close={() => setPanel(undefined)}>
          <h3>{standalone ? "On-device demo" : "Register relay"}</h3>
          <p>
            {standalone
              ? "This pass works with the built-in simulator on this device."
              : "Your code accepts one checkout for five minutes. Keep Lynx open until the register confirms delivery."}
          </p>
          <p>
            Purchases stay in this app’s local storage. Clearing app data removes them. Deals use a
            sample weekly circular.
          </p>
          <label className="row toggle">
            <input
              type="checkbox"
              checked={samples}
              onChange={(e) => {
                localStorage.setItem("lynx.samples", String(e.target.checked));
                setSamples(e.target.checked);
                navigate("Pass");
              }}
            />
            Include sample purchases
          </label>
          <button
            type="button"
            className="primary"
            onClick={() => {
              setPanel(undefined);
              showRegister();
            }}
          >
            Open register
          </button>
          {native && <RelaySettings />}
        </Modal>
      )}
      {panel === "delete" && detail && (
        <Modal title="Delete this receipt?" close={() => setPanel(undefined)}>
          <p>This removes the purchase and its items from your history on this device.</p>
          <button
            type="button"
            className="primary"
            onClick={() => {
              void modify(removeReceipt(detail.id));
              navigate("Receipts");
            }}
          >
            Delete permanently
          </button>
        </Modal>
      )}
    </section>
  );
}
