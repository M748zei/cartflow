"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, AlertTriangle, Loader2, Sparkles, Target } from "lucide-react";
import { scoreTone } from "@/components/products/ScoreBadge";

export interface GrowthStats {
  total: number;
  audited: number;
  averageScore: number | null;
  atRisk: number;
  quickWin: { title: string; score: number } | null;
}

export function GrowthHeader({ stats }: { stats: GrowthStats }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runBatchAudit() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/audit/batch", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Échec de l'audit groupé");
        return;
      }
      router.refresh();
    } catch {
      setError("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }

  const avgTone =
    stats.averageScore !== null ? scoreTone(stats.averageScore) : null;

  return (
    <div className="card-panel mt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-emerald" />
          <h2 className="text-lg font-semibold">Santé marketing du catalogue</h2>
        </div>
        <button
          type="button"
          onClick={runBatchAudit}
          disabled={loading || stats.total === 0}
          className="btn-primary gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Audit en cours…
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Auditer tout le catalogue
            </>
          )}
        </button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border-subtle bg-abyss/40 p-4">
          <p className="text-xs text-gray-500">Score moyen de conversion</p>
          <p
            className={`mt-2 font-mono text-3xl font-semibold ${
              avgTone ? avgTone.text : "text-gray-600"
            }`}
          >
            {stats.averageScore !== null ? stats.averageScore : "—"}
            {stats.averageScore !== null && (
              <span className="text-sm font-normal opacity-60">/100</span>
            )}
          </p>
          <p className="mt-1 text-xs text-gray-600">
            {stats.audited}/{stats.total} produits audités
          </p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-abyss/40 p-4">
          <p className="flex items-center gap-1.5 text-xs text-gray-500">
            <AlertTriangle className="h-3.5 w-3.5" />
            Produits à risque
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-red-400">
            {stats.atRisk}
          </p>
          <p className="mt-1 text-xs text-gray-600">Score &lt; 50 à optimiser</p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-abyss/40 p-4">
          <p className="flex items-center gap-1.5 text-xs text-gray-500">
            <Target className="h-3.5 w-3.5" />
            Quick win prioritaire
          </p>
          {stats.quickWin ? (
            <>
              <p className="mt-2 truncate text-sm font-medium text-gray-200">
                {stats.quickWin.title}
              </p>
              <p className="mt-1 text-xs text-gold">
                Score {stats.quickWin.score} — le plus gros potentiel
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-gray-600">
              Lancez un audit pour identifier la priorité
            </p>
          )}
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
