"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, RefreshCw } from "lucide-react";

export function ChariowSyncButton({
  endpoint,
  idleLabel,
  busyLabel,
  unit,
  countKey,
  variant = "ghost",
}: {
  endpoint: string;
  idleLabel: string;
  busyLabel: string;
  unit: string;
  countKey: string;
  variant?: "ghost" | "primary";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setMsg(null);
    setError(null);
    setDone(false);
    try {
      const res = await fetch(endpoint, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Échec de la synchronisation");
        return;
      }
      const count = data[countKey] ?? 0;
      setMsg(`${count} ${unit} synchronisé${count > 1 ? "s" : ""}`);
      setDone(true);
      router.refresh();
      setTimeout(() => setDone(false), 3000);
    } catch {
      setError("Erreur réseau");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className={`${variant === "primary" ? "btn-primary" : "btn-ghost"} gap-2`}
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {busyLabel}
          </>
        ) : done ? (
          <>
            <Check className="h-4 w-4 text-emerald" />
            Terminé
          </>
        ) : (
          <>
            <RefreshCw className="h-4 w-4" />
            {idleLabel}
          </>
        )}
      </button>
      {msg && <span className="text-sm text-emerald">{msg}</span>}
      {error && <span className="text-sm text-red-400">{error}</span>}
    </div>
  );
}
