"use client";

import { useEffect, useState } from "react";
import { usePlaidLink } from "react-plaid-link";

/** Fetches a Link token, opens Plaid Link, and hands the resulting public token to the server. */
export default function ConnectBankButton({ onConnected, onError }: { onConnected: () => void; onError: (message: string) => void }) {
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { open, ready } = usePlaidLink({
    token,
    onSuccess: async (public_token, metadata) => {
      const res = await fetch("/api/plaid/exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ public_token, institution: metadata.institution })
      });
      const body = await res.json();
      setBusy(false);
      if (!res.ok) onError(body.error);
      else onConnected();
    },
    onExit: () => setBusy(false)
  });

  useEffect(() => {
    if (token && ready) open();
  }, [token, ready, open]);

  async function start() {
    setBusy(true);
    const res = await fetch("/api/plaid/link-token", { method: "POST" });
    const body = await res.json();
    if (!res.ok) {
      setBusy(false);
      onError(body.error);
    } else {
      setToken(body.link_token);
    }
  }

  return (
    <button className="button button--primary" disabled={busy} onClick={start}>
      {busy ? "Opening Plaid…" : "Connect bank"}
    </button>
  );
}
