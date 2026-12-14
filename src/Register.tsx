import {
  Camera,
  Check,
  CircleCheck,
  Keyboard,
  LoaderCircle,
  Minus,
  Plus,
  ScanLine,
  Trash2,
  Usb,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, native, RelayError, standalone } from "./api.ts";
import { type Item, type Receipt, receiptTotal } from "./domain.ts";
import { Product } from "./Product.tsx";
import { Scanner } from "./Scanner.tsx";
import { catalog } from "./sample.ts";
import {
  connectSerial,
  type RegisterState,
  type SerialConnection,
  serialSupported,
} from "./serial.ts";
import { countLabel, Line, Merchant, Modal, money } from "./ui.tsx";

type RegisterProps = {
  scan?: () => Promise<string | undefined>;
  scanning: boolean;
  showShopper: () => void;
};
type Sale = { receipt: Receipt; code: string };
const sampleBasket = () =>
  catalog.slice(0, 4).map((item) => ({ ...item, quantity: item.name === "Avocados" ? 2 : 1 }));
const store = "Grove Market";

export function Register({ scan, scanning, showShopper }: RegisterProps) {
  const [items, setItems] = useState(sampleBasket);
  const [code, setCode] = useState("");
  const [sale, setSale] = useState<Sale>();
  const [panel, setPanel] = useState<"add" | "camera" | "manual" | "usb">();
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState("");
  const [notice, setNotice] = useState("");
  const [usb, setUsb] = useState<SerialConnection>();
  const [usbInfo, setUsbInfo] = useState("");
  const [connecting, setConnecting] = useState(false);

  const total = receiptTotal({ items });
  const units = items.reduce((n, item) => n + item.quantity, 0);
  const accept = useCallback((next: string) => {
    setPanel(undefined);
    setCode(next);
    setProblem("");
  }, []);
  async function readApp() {
    setProblem("");
    try {
      const result = await scan?.();
      if (result) {
        accept(result);
        return;
      }
    } catch {
      /* An unloaded QR is safe to scan again. */
    }
    setProblem("No readable pass yet. Check the shopper screen and scan again.");
  }
  function change(index: number, delta: number) {
    setItems((list) =>
      list
        .map((item, i) => (i === index ? { ...item, quantity: item.quantity + delta } : item))
        .filter((i) => i.quantity > 0),
    );
  }
  function add(item: Item) {
    const index = items.findIndex(
      (i) => i.brand === item.brand && i.name === item.name && i.size === item.size,
    );
    if (index < 0) setItems((list) => [...list, { ...item }]);
    else if ((items[index]?.quantity ?? 0) < 999) change(index, 1);
    setPanel(undefined);
  }

  const submit = useCallback(() => {
    if (!code || !items.length || sale) return;
    setProblem("");
    setPanel(undefined);
    setSale({ code, receipt: { id: crypto.randomUUID(), store, purchasedAt: Date.now(), items } });
  }, [code, items, sale]);
  const currentSubmit = useRef(submit);
  useEffect(() => {
    currentSubmit.current = submit;
  }, [submit]);
  const state: RegisterState = saved
    ? "saved"
    : problem
      ? "error"
      : sale
        ? "pending"
        : code && units
          ? "ready"
          : "idle";
  useEffect(() => {
    usb?.signal(state);
  }, [usb, state]);
  useEffect(
    () => () => {
      void usb?.close();
    },
    [usb],
  );
  async function toggleHardware() {
    if (usb) {
      setUsb(undefined);
      return;
    }
    setConnecting(true);
    setUsbInfo("");
    try {
      const connection = await connectSerial(
        () => currentSubmit.current(),
        () => {
          setUsb(undefined);
          setUsbInfo("Board disconnected.");
        },
      );
      setUsb(connection);
      setPanel(undefined);
    } catch (error) {
      setUsbInfo(error instanceof Error ? error.message : "Unable to open serial port.");
    } finally {
      setConnecting(false);
    }
  }

  // A retry always sends the original basket, ID and timestamp. A ticket alone
  // is never a successful checkout. Wait for the shopper's durable-write ACK.
  useEffect(() => {
    if (!sale) return;
    const transaction = sale;
    let stopped = false;
    let timer: number;
    let ticket: string | undefined;
    const started = Date.now();
    async function deliver() {
      try {
        ticket ??= (await api.send(transaction.code, transaction.receipt)).ticket;
        if (stopped) return;
        const result = await api.status(ticket);
        if (stopped) return;
        if (result.saved) {
          setSaved(true);
          setNotice("");
          return;
        }
        if (Date.now() - started > 10000) setNotice("Open the shopper app to finish delivery.");
        timer = window.setTimeout(deliver, 450);
      } catch (error) {
        if (stopped) return;
        if (error instanceof RelayError && [400, 409, 410].includes(error.status)) {
          setProblem(
            ticket
              ? "Confirmation expired. Check shopper history before trying again."
              : error.message,
          );
          setSale(undefined);
          setCode("");
          setNotice("");
        } else {
          setProblem("Connection interrupted. Retry this same sale to check delivery.");
        }
      }
    }
    void deliver();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [sale]);
  function reset() {
    setSaved(false);
    setSale(undefined);
    setCode("");
    setItems(sampleBasket());
    setProblem("");
    setNotice("");
    showShopper();
  }
  return (
    <section className="register" aria-label="Register simulator">
      <div className="merchant-header row">
        <Merchant store={store} />
        <div className="grow">
          <h2>{store}</h2>
          <small>Register 01 · Simulator</small>
        </div>
        {!native && (
          <button
            type="button"
            className="subtle"
            aria-label="Arduino connection"
            onClick={() => setPanel("usb")}
          >
            <Usb size={17} />
            {usb ? "Connected" : "Arduino"}
            {usb && <Check size={14} />}
          </button>
        )}
      </div>
      {usbInfo && !panel && <p className="error">{usbInfo}</p>}
      {saved ? (
        <section className="complete">
          <div className="seal">
            <CircleCheck strokeWidth={1.5} size={45} />
          </div>
          <h2>Receipt delivered</h2>
          <p role="status">Shopper confirmed it’s saved.</p>
          <div className="recap">
            <div>
              {items.map((i) => (
                <Product key={i.brand} name={i.name} size={50} />
              ))}
            </div>
            <strong>
              {countLabel(units)} · {money(total)}
            </strong>
          </div>
          <button type="button" className="primary" onClick={reset}>
            New sale
          </button>
        </section>
      ) : (
        <>
          <div className="spread basket-title">
            <h3>
              Basket <span>{units}</span>
            </h3>
            <button
              type="button"
              className="link"
              disabled={!!sale}
              onClick={() => setPanel("add")}
            >
              <Plus size={17} />
              Add item
            </button>
          </div>
          <div className="basket">
            {items.map((item, i) => (
              <Line key={item.brand} item={item}>
                <div className="stepper">
                  <button
                    type="button"
                    disabled={!!sale}
                    aria-label={`${(item.quantity === 1 ? "Remove " : "Decrease ") + item.name} ${item.brand}`}
                    onClick={() => change(i, -1)}
                  >
                    {item.quantity === 1 ? <Trash2 size={14} /> : <Minus size={15} />}
                  </button>
                  <b>{item.quantity}</b>
                  <button
                    type="button"
                    disabled={!!sale || item.quantity >= 999}
                    aria-label={`Increase ${item.name} ${item.brand}`}
                    onClick={() => change(i, 1)}
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </Line>
            ))}
            {!items.length && <div className="empty">Add a product to start a sale.</div>}
          </div>
          <div className="spread total">
            <b>Total</b>
            <b>{money(total)}</b>
          </div>
          <div className="actions">
            {problem && (
              <p className="error" role="alert">
                {problem}
              </p>
            )}
            {notice && <p>{notice}</p>}
            {sale ? (
              <button
                type="button"
                className="primary"
                disabled={!problem}
                onClick={() => {
                  setProblem("");
                  setSale({ ...sale });
                }}
              >
                {problem ? (
                  "Retry delivery"
                ) : (
                  <>
                    <LoaderCircle className="spinner" size={20} />
                    Waiting for shopper…
                  </>
                )}
              </button>
            ) : code ? (
              <>
                <div className="spread paired">
                  <span>
                    <Check size={17} />
                    Code scanned · …{code.slice(-4)}
                  </span>
                  <button
                    type="button"
                    className="link"
                    aria-label="Clear code"
                    onClick={() => accept("")}
                  >
                    <X size={17} />
                  </button>
                </div>
                <button type="button" className="primary" disabled={!units} onClick={submit}>
                  Send receipt <span>·</span> {money(total)}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="primary"
                  disabled={!units || scanning}
                  onClick={scan ? readApp : () => setPanel("camera")}
                >
                  <ScanLine size={22} />
                  {scanning ? "Scanning…" : scan ? "Scan shopper code" : "Scan with camera"}
                </button>
                <div className="alternatives">
                  {scan && !native && !standalone && (
                    <button type="button" className="link" onClick={() => setPanel("camera")}>
                      <Camera size={16} />
                      Use camera
                    </button>
                  )}
                  <button type="button" className="link" onClick={() => setPanel("manual")}>
                    <Keyboard size={17} />
                    Enter code
                  </button>
                </div>
              </>
            )}
          </div>
        </>
      )}
      {panel === "add" && (
        <Modal title="Add to basket" close={() => setPanel(undefined)}>
          <div className="catalog">
            {catalog.map((item) => (
              <button type="button" className="row" key={item.brand} onClick={() => add(item)}>
                <Product name={item.name} size={43} />
                <span className="grow">
                  <strong>{item.name}</strong>
                  <small>
                    {item.brand} · {item.size}
                  </small>
                </span>
                <b>{money(item.unitCents)}</b>
                <Plus size={16} />
              </button>
            ))}
          </div>
        </Modal>
      )}
      {(panel === "manual" || panel === "camera") && (
        <Scanner camera={panel === "camera"} close={() => setPanel(undefined)} accept={accept} />
      )}
      {panel === "usb" && (
        <Modal title="Arduino register" close={() => setPanel(undefined)}>
          <p>
            Connect an Uno running the Lynx sketch. Scan a pass and press the wired button to send
            the basket. A steady LED confirms the app saved it.
          </p>
          {usbInfo && <p className="error">{usbInfo}</p>}
          {!serialSupported() ? (
            <p>Web Serial requires a compatible desktop browser on localhost or HTTPS.</p>
          ) : (
            <button
              type="button"
              className="primary"
              disabled={connecting}
              onClick={toggleHardware}
            >
              {usb ? "Disconnect board" : connecting ? "Connecting…" : "Connect via USB"}
            </button>
          )}
        </Modal>
      )}
    </section>
  );
}
