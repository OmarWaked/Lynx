import { useEffect, useRef, useState } from "react";
import { api, type Pass, RelayError, standalone } from "./api.ts";
import type { Receipt } from "./domain.ts";
import { saveReceipt } from "./storage.ts";

type Pending = { pass: Pass; savedId?: string };
const key = "lynx.pass";
function resume(): Pending | undefined {
  if (standalone) return;
  const stored = sessionStorage.getItem(key);
  if (stored) return JSON.parse(stored);
}

// One sequential poller per shopper. Keep the secret out of QR codes and URLs.
export function usePass(enabled: boolean, onReceipt: (receipt: Receipt) => void) {
  const [pass, setPass] = useState<Pass>();
  const [problem, setProblem] = useState("");
  const retry = useRef<() => void>(() => {});
  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let timer: number;
    let pending: Pending | undefined;
    let storageFailure = false;
    function remember(value?: Pending) {
      pending = value;
      if (!standalone) {
        if (value) sessionStorage.setItem(key, JSON.stringify(value));
        else sessionStorage.removeItem(key);
      }
    }
    async function poll() {
      retry.current = () => {};
      let delay = standalone ? 220 : 950;
      try {
        pending ??= resume();
        if (!pending) {
          const next = await api.issue();
          if (stopped) return;
          remember({ pass: next });
        }
        if (!pending) return;
        const { pass: active } = pending;
        if (!pending.savedId) {
          setPass(active);
          const { receipt } = await api.inbox(active.secret);
          if (stopped) return;
          if (receipt) {
            setPass(undefined);
            storageFailure = true;
            await saveReceipt(receipt);
            if (stopped) return;
            remember({ pass: active, savedId: receipt.id });
            storageFailure = false;
            onReceipt(receipt);
          }
        }
        if (pending.savedId) {
          await api.ack(active.secret, pending.savedId);
          if (stopped) return;
          remember();
          delay = 0;
        }
        setProblem("");
      } catch (error) {
        if (stopped) return;
        if (error instanceof RelayError && error.status === 410) {
          remember();
          setPass(undefined);
          delay = 0;
        } else {
          setProblem(
            storageFailure
              ? "Could not save. Check device storage. The register is still waiting."
              : pending?.savedId
                ? "Receipt saved. Retrying confirmation…"
                : "Can’t reach the register relay. Reconnecting…",
          );
          delay = 3000;
        }
      } finally {
        if (!stopped) {
          timer = window.setTimeout(poll, delay);
          retry.current = () => {
            clearTimeout(timer);
            void poll();
          };
        }
      }
    }
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [enabled, onReceipt]);
  return { pass, problem, reconnect: () => retry.current() };
}
