import { useEffect, useRef, useState } from "react";
import { codePattern } from "./api.ts";
import { decode } from "./scan.ts";
import { Modal } from "./ui.tsx";

type ScannerProps = { camera: boolean; close: () => void; accept: (code: string) => void };

function Camera({ accept }: { accept: ScannerProps["accept"] }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let stopped = false;
    let feed: MediaStream | undefined;
    let timer: number;
    const stop = () =>
      feed?.getTracks().forEach((t) => {
        t.stop();
      });
    async function read() {
      if (stopped || !ref.current) return;
      try {
        const code = await decode(ref.current);
        if (stopped) return;
        if (code) accept(code);
        else timer = window.setTimeout(read, 160);
      } catch {
        stop();
        setError(true);
      }
    }
    async function start() {
      try {
        feed = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
        });
        if (stopped || !ref.current) return stop();
        ref.current.srcObject = feed;
        await ref.current.play();
        void read();
      } catch {
        stop();
        setError(true);
      }
    }
    void start();
    return () => {
      stopped = true;
      stop();
      clearTimeout(timer);
    };
  }, [accept]);
  if (error)
    return (
      <p role="alert">
        Camera unavailable. Allow camera access on HTTPS or localhost, or enter a code instead.
      </p>
    );
  return (
    <>
      <p>Center the Lynx QR code in the frame.</p>
      <video muted playsInline ref={ref} />
    </>
  );
}

export function Scanner({ camera, accept, close }: ScannerProps) {
  const [value, setValue] = useState("");
  return (
    <Modal title={camera ? "Scan with camera" : "Enter shopper code"} close={close}>
      {camera ? (
        <Camera accept={accept} />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (codePattern.test(value)) accept(value);
          }}
        >
          <p>Paste a code or use a USB scanner in keyboard mode and press Enter.</p>
          <input
            ref={focusInput}
            autoComplete="off"
            spellCheck={false}
            value={value}
            aria-label="Shopper code"
            placeholder="lynx1_…"
            onChange={(e) => setValue(e.target.value.trim())}
          />
          <button type="submit" className="primary" disabled={!codePattern.test(value)}>
            Use code
          </button>
        </form>
      )}
    </Modal>
  );
}
function focusInput(input: HTMLInputElement | null) {
  if (input) requestAnimationFrame(() => input.focus());
}
