"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, Loader2 } from "lucide-react";

export function SimulateSaleButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSimulate() {
    setLoading(true);
    try {
      const res = await fetch("/api/dev/simulate-sale", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error ?? "Échec de la simulation");
        return;
      }
      router.refresh();
    } catch {
      alert("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSimulate}
      disabled={loading}
      className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-panel/60 px-3 py-1.5 text-xs text-gray-500 transition-colors hover:border-gray-600 hover:text-gray-300 disabled:opacity-50"
      title="Génère une vente aléatoire (80% succès / 20% échec)"
    >
      {loading ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : (
        <FlaskConical className="h-3 w-3" />
      )}
      Simuler une vente (Dev)
    </button>
  );
}
