"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Wand2,
  Loader2,
  AlertCircle,
  Lightbulb,
  ArrowRight,
  Save,
  Check,
  TrendingUp,
  Info,
  Sparkles,
  PenLine,
} from "lucide-react";
import { ScoreBadge } from "@/components/products/ScoreBadge";
import type { ProductAudit, AuditSubscores } from "@/lib/types/database";

interface Props {
  productId: string;
  initialTitle: string;
  initialDescription: string;
  initialPrice: number;
  initialAudit: ProductAudit | null;
}

const SUBSCORE_LABELS: Record<keyof AuditSubscores, string> = {
  clarity: "Clarté",
  desirability: "Désir",
  trust: "Confiance",
  priceFit: "Prix / valeur",
};

function barColor(score: number): string {
  if (score >= 80) return "bg-emerald";
  if (score >= 50) return "bg-gold";
  return "bg-red-500";
}

function SubScoreBar({ label, score }: { label: string; score: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-400">{label}</span>
        <span className="font-mono text-gray-300">{score}</span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-all ${barColor(score)}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

export function ProductOptimizer({
  productId,
  initialTitle,
  initialDescription,
  initialPrice,
  initialAudit,
}: Props) {
  const router = useRouter();
  const [audit, setAudit] = useState<ProductAudit | null>(initialAudit);
  const [auditing, setAuditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [price, setPrice] = useState(String(initialPrice));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const dirty =
    title !== initialTitle ||
    description !== initialDescription ||
    price !== String(initialPrice);

  async function runAudit() {
    setAuditing(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Échec de l'audit");
        return;
      }
      setAudit(data.audit);
      router.refresh();
    } catch {
      setError("Erreur réseau");
    } finally {
      setAuditing(false);
    }
  }

  function applyRewrite() {
    if (!audit?.rewrite) return;
    if (audit.rewrite.title) setTitle(audit.rewrite.title);
    if (audit.rewrite.description) {
      const hook = audit.rewrite.hook ? `${audit.rewrite.hook}\n\n` : "";
      setDescription(`${hook}${audit.rewrite.description}`);
    }
  }

  async function saveFields() {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          price: Number(price) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Échec de l'enregistrement");
        return;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      router.refresh();
    } catch {
      setError("Erreur réseau");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-gold/20 bg-[#0d0d0d] p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold/15">
            <TrendingUp className="h-4 w-4 text-gold" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">
              Atelier d&apos;optimisation
            </p>
            <p className="text-xs text-gray-500">
              Audit de conversion + réécriture IA
            </p>
          </div>
        </div>
        {audit && <ScoreBadge score={audit.score} size="lg" />}
      </div>

      <button
        type="button"
        onClick={runAudit}
        disabled={auditing}
        className="btn-primary mt-4 w-full justify-center gap-2"
      >
        {auditing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Analyse de la fiche…
          </>
        ) : (
          <>
            <Wand2 className="h-4 w-4" />
            {audit
              ? "Relancer l'audit de conversion"
              : "Optimiser la fiche produit avec l'IA"}
          </>
        )}
      </button>

      {error && (
        <p className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      {audit && (
        <div className="mt-5 space-y-4">
          {/* Score actuel → potentiel */}
          {audit.potentialScore !== undefined &&
            audit.potentialScore > audit.score && (
              <div className="flex items-center justify-between rounded-xl border border-emerald/20 bg-emerald/5 px-4 py-3">
                <span className="text-xs text-gray-400">
                  Potentiel après optimisation
                </span>
                <span className="inline-flex items-center gap-2 font-mono text-sm">
                  <span className="text-gray-300">{audit.score}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-emerald" />
                  <span className="font-semibold text-emerald">
                    {audit.potentialScore}
                  </span>
                </span>
              </div>
            )}

          {audit.previousScore !== undefined && (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 text-xs text-gray-400">
              Audit précédent : {audit.previousScore}
              <ArrowRight className="h-3 w-3" /> {audit.score}
            </p>
          )}

          {/* Sous-scores */}
          {audit.subscores && (
            <div className="grid grid-cols-2 gap-x-5 gap-y-3 rounded-xl border border-border-subtle bg-white/5 px-4 py-4">
              {(
                Object.keys(SUBSCORE_LABELS) as (keyof AuditSubscores)[]
              ).map((key) => (
                <SubScoreBar
                  key={key}
                  label={SUBSCORE_LABELS[key]}
                  score={audit.subscores![key]}
                />
              ))}
            </div>
          )}

          {/* Réécriture IA */}
          {audit.rewrite &&
            (audit.rewrite.title || audit.rewrite.description) && (
              <div className="rounded-xl border border-emerald/25 bg-emerald/5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald">
                    <Sparkles className="h-3.5 w-3.5" />
                    Fiche réécrite par l&apos;IA
                  </p>
                  <button
                    type="button"
                    onClick={applyRewrite}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald/15 px-3 py-1.5 text-xs font-medium text-emerald transition-colors hover:bg-emerald/25"
                  >
                    <PenLine className="h-3.5 w-3.5" />
                    Appliquer la réécriture
                  </button>
                </div>
                {audit.rewrite.title && (
                  <p className="mt-3 text-sm font-semibold text-white">
                    {audit.rewrite.title}
                  </p>
                )}
                {audit.rewrite.hook && (
                  <p className="mt-1 text-sm italic text-emerald/90">
                    « {audit.rewrite.hook} »
                  </p>
                )}
                {audit.rewrite.description && (
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-300">
                    {audit.rewrite.description}
                  </p>
                )}
              </div>
            )}

          {audit.critiques.length > 0 && (
            <div>
              <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-gray-500">
                <AlertCircle className="h-3.5 w-3.5" />
                Points faibles
              </p>
              <ul className="mt-2 space-y-1.5">
                {audit.critiques.map((c, i) => (
                  <li
                    key={i}
                    className="rounded-lg border border-border-subtle bg-white/5 px-3 py-2 text-sm text-gray-300"
                  >
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {audit.suggestions.length > 0 && (
            <div>
              <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-gray-500">
                <Lightbulb className="h-3.5 w-3.5" />
                Suggestions — appliquer en 1 clic
              </p>
              <ul className="mt-2 space-y-2">
                {audit.suggestions.map((s, i) => (
                  <li
                    key={i}
                    className="rounded-lg border border-emerald/20 bg-emerald/5 px-3 py-2.5 text-sm text-gray-200"
                  >
                    <p>{s}</p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setTitle(s)}
                        className="rounded-md border border-border-subtle px-2 py-1 text-xs text-gray-400 transition-colors hover:border-emerald/40 hover:text-emerald"
                      >
                        → Titre
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDescription((d) => (d ? `${d}\n${s}` : s))
                        }
                        className="rounded-md border border-border-subtle px-2 py-1 text-xs text-gray-400 transition-colors hover:border-emerald/40 hover:text-emerald"
                      >
                        → Description
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="mt-5 border-t border-border-subtle pt-5">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
          Éditer la fiche
        </p>
        <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-gold/20 bg-gold/5 px-3 py-2 text-xs text-gold/90">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Les modifications sont enregistrées dans CartFlow. L&apos;API Chariow
          ne permet pas (encore) de mettre à jour les produits : reportez les
          changements validés dans votre back-office Chariow.
        </p>
      </div>

      <div className="mt-4">
        <div className="mt-3 space-y-3">
          <div>
            <label className="text-xs text-gray-500">Titre</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field mt-1 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              className="input-field mt-1 resize-y text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500">Prix (FCFA)</label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="input-field mt-1 font-mono text-sm"
            />
          </div>
          <button
            type="button"
            onClick={saveFields}
            disabled={saving || !dirty}
            className="btn-primary w-full justify-center gap-2"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : saved ? (
              <Check className="h-4 w-4" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saved ? "Enregistré" : "Enregistrer les modifications"}
          </button>
        </div>
      </div>
    </div>
  );
}
