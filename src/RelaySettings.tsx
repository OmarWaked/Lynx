import { Capacitor, registerPlugin } from "@capacitor/core";
import { useState } from "react";
import { origin } from "./api.ts";

const network = registerPlugin<{ enable: () => Promise<void> }>("RegisterNetwork");
const android = Capacitor.getPlatform() === "android";

export function RelaySettings() {
  const [address, setAddress] = useState(origin);
  const [lan, setLan] = useState(false);
  const [error, setError] = useState("");
  async function connect() {
    const input = address.trim().replace(/\/$/, "");
    if (input) {
      try {
        const url = new URL(input);
        if (url.protocol !== "https:" || url.origin !== input) throw new Error();
      } catch {
        setError("Enter an HTTPS origin without a path, password or query.");
        return;
      }
      if (android && lan) {
        try {
          await network.enable();
        } catch {
          setError("Allow local network access in Android settings, then try again.");
          return;
        }
      }
    }
    localStorage.setItem("lynx.relay", input);
    sessionStorage.removeItem("lynx.pass");
    location.reload();
  }
  return (
    <form
      className="relay-settings"
      onSubmit={(e) => {
        e.preventDefault();
        void connect();
      }}
    >
      <label>
        Trusted relay URL
        <input
          type="url"
          placeholder="https://register.example.org"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
      </label>
      {android && (
        <label className="row toggle">
          <input type="checkbox" checked={lan} onChange={(e) => setLan(e.target.checked)} />
          Relay is on my local network
        </label>
      )}
      <p>
        Leave blank for the on-device demo. Switching ends this checkout. Only connect to a relay
        you trust.
      </p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button type="submit" className="subtle">
        Apply and restart
      </button>
    </form>
  );
}
