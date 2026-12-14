import { Check, Copy, ScanLine, Timer } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { useEffect, useState } from "react";
import type { Pass } from "./api.ts";
import { Modal } from "./ui.tsx";

export function PassCard({ pass, scanning }: { pass?: Pass; scanning: boolean }) {
  const [now, setNow] = useState(Date.now);
  const [copy, setCopy] = useState<"copied" | "manual">();
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.min(300, Math.ceil(((pass?.expiresAt ?? 0) - now) / 1000));
  async function copyCode() {
    if (!pass) return;
    try {
      await navigator.clipboard.writeText(pass.code);
      setCopy("copied");
      setTimeout(() => setCopy(undefined), 2000);
    } catch {
      setCopy("manual");
    }
  }
  return (
    <section className="pass">
      <svg
        className="contour"
        viewBox="0 0 330 360"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        {Array.from({ length: 19 }, (_, i) => (
          <path
            key={String(i)}
            stroke="currentColor"
            strokeWidth="0.85"
            d={`M${110 + i * 15} -50 C${370 + i * 10} 100 ${-180 + i * 27} 170 ${150 + i * 18} 410`}
          />
        ))}
      </svg>
      <div className="spread">
        <strong className="pass-title">
          <ScanLine size={20} />
          Checkout pass
        </strong>
        <span className="timer">
          <Timer size={14} />
          {seconds > 0
            ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
            : "—"}
        </span>
      </div>
      <div className={`qr${scanning ? " scanning" : ""}`}>
        {pass && seconds > 0 ? (
          <QRCodeCanvas
            title="Single-use shopper code"
            value={pass.code}
            bgColor="#ffffff"
            fgColor="#102922"
            size={288}
            style={{ width: "100%", height: "100%" }}
            level="M"
            marginSize={4}
          />
        ) : (
          <span>Getting a new code…</span>
        )}
      </div>
      <div className="spread foot">
        <span>{scanning ? "Reading code…" : "Show at checkout"}</span>
        <button type="button" className="link" disabled={!pass || seconds <= 0} onClick={copyCode}>
          {copy === "copied" ? (
            <>
              <Check size={15} />
              Copied
            </>
          ) : (
            <>
              <Copy size={15} />
              Copy code
            </>
          )}
        </button>
      </div>
      {copy === "manual" && pass && (
        <Modal title="Shopper code" close={() => setCopy(undefined)}>
          <p>Select and copy this one-time code into the register.</p>
          <input
            aria-label="Shopper code"
            readOnly
            value={pass.code}
            onFocus={(e) => e.target.select()}
          />
        </Modal>
      )}
    </section>
  );
}
