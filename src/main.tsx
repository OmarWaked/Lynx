import { ArrowLeft, ArrowRight, CircleHelp, Columns2, Monitor, Smartphone } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { native, standalone } from "./api.ts";
import { Register } from "./Register.tsx";
import { Shopper } from "./Shopper.tsx";
import { decode } from "./scan.ts";
import { Brand, Modal } from "./ui.tsx";
import "./style.css";

const modes = [
  ["demo", "Checkout demo", Columns2],
  ["shopper", "Shopper", Smartphone],
  ["register", "Register", Monitor],
] as const;
type Mode = (typeof modes)[number][0];
function currentMode(): Mode {
  return (
    (!standalone && !native && modes.find(([id]) => location.hash === `#${id}`)?.[0]) || "demo"
  );
}
function App() {
  const [mode, setMode] = useState(currentMode);
  const [side, setSide] = useState<"shopper" | "register">("shopper");
  const [guide, setGuide] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanIndex, setScanIndex] = useState(0);
  const showShopper = useCallback(() => setSide("shopper"), []);
  const showRegister = () => {
    if (mode === "shopper") location.hash = "demo";
    setSide("register");
  };
  useEffect(() => {
    function sync() {
      setMode(currentMode());
    }
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  async function scan() {
    setScanIndex((i) => i + 1);
    setScanning(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 610));
      const canvas = document.querySelector<HTMLCanvasElement>(".qr canvas");
      if (canvas) return await decode(canvas);
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className={["app", mode, `${side}-active`, native ? "native" : "web"].join(" ")}>
      {!native && (
        <header>
          <Brand />
          {standalone ? (
            <span className="demo-label">
              <span className="dot" />
              Interactive demo
            </span>
          ) : (
            <nav className="modes" aria-label="View">
              {modes.map(([id, name, Icon]) => (
                <a
                  href={`#${id}`}
                  key={id}
                  aria-current={mode === id ? "page" : undefined}
                  onClick={() => {
                    if (id === "demo") showShopper();
                  }}
                >
                  <Icon size={16} />
                  {name}
                </a>
              ))}
            </nav>
          )}
          <button type="button" className="link help" onClick={() => setGuide(true)}>
            <CircleHelp size={18} />
            <span>How it works</span>
          </button>
        </header>
      )}
      {mode === "demo" && (
        <div className="switcher">
          <button
            type="button"
            className="link"
            onClick={side === "shopper" ? showRegister : showShopper}
          >
            {side === "shopper" ? (
              <>
                Try register <ArrowRight size={16} />
              </>
            ) : (
              <>
                <ArrowLeft size={16} />
                Shopper
              </>
            )}
          </button>
        </div>
      )}
      <main>
        {mode !== "register" && (
          <Shopper
            key={mode}
            scanning={scanning}
            showRegister={showRegister}
            scanIndex={scanIndex}
            onDelivery={showShopper}
            demo={mode === "demo" && (!native || standalone)}
          />
        )}
        {mode === "demo" && (
          <div className="bridge" aria-hidden="true">
            <span />
            <ArrowRight size={20} />
            <span />
          </div>
        )}
        {mode !== "shopper" && (
          <Register
            scan={mode === "demo" ? scan : undefined}
            scanning={scanning}
            showShopper={() => {
              showShopper();
              setScanIndex((i) => i + 1);
            }}
          />
        )}
      </main>
      {guide && (
        <Modal title="How it works" close={() => setGuide(false)}>
          <ol>
            <li>
              <strong>Show the pass.</strong> Each QR code accepts one purchase and expires after
              five minutes.
            </li>
            <li>
              <strong>Scan shopper code.</strong> The simulator reads the QR image on screen. Adjust
              the basket and send the receipt.
            </li>
            <li>
              <strong>Check both sides.</strong> The register waits until the app saves every item.
              Open Pantry for buying patterns or Deals for matched sample offers.
            </li>
          </ol>
          <p>
            {standalone
              ? "This demo runs on this device."
              : "For separate devices, open Shopper and Register on the same HTTPS relay. Use the register camera or paste the copied code."}{" "}
            Turn sample purchases on or off in shopper settings.
          </p>
          <button type="button" className="primary" onClick={() => setGuide(false)}>
            Got it
          </button>
        </Modal>
      )}
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
