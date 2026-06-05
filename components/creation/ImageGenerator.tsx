"use client";

import { useEffect, useState } from "react";
import {
  Image as ImageIcon,
  Loader2,
  Download,
  Check,
  AlertCircle,
} from "lucide-react";
import { useImageQuota } from "@/lib/hooks/useImageQuota";
import { ImageUploadZone } from "@/components/shared/ImageUploadZone";

interface ImageGeneratorProps {
  initialPrompt?: string;
  ratio?: "4:5" | "1:1" | "16:9";
  onApply?: (dataUrl: string) => void | Promise<void>;
  applyLabel?: string;
  editablePrompt?: boolean;
}

export function ImageGenerator({
  initialPrompt = "",
  ratio = "1:1",
  onApply,
  applyLabel = "Utiliser ce visuel",
  editablePrompt = true,
}: ImageGeneratorProps) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [loading, setLoading] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);
  const [applying, setApplying] = useState(false);
  const { quota, refresh, remainingDaily, remainingHourly } = useImageQuota();

  useEffect(() => {
    setPrompt(initialPrompt);
  }, [initialPrompt]);

  const blocked = quota && !quota.allowed;

  async function generate() {
    if (prompt.trim().length < 3 || blocked) return;
    setLoading(true);
    setError(null);
    setApplied(false);
    try {
      const res = await fetch("/api/ai/creation/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim(), ratio }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Échec de la génération");
        if (data.quota) await refresh();
        return;
      }
      setUrl(data.image);
      if (data.quota) await refresh();
    } catch {
      setError("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }

  async function apply() {
    if (!url || !onApply) return;
    setApplying(true);
    try {
      await onApply(url);
      setApplied(true);
      setTimeout(() => setApplied(false), 2500);
    } finally {
      setApplying(false);
    }
  }

  function handleUpload(url: string) {
    setUrl(url);
    setError(null);
  }

  return (
    <div>
      <ImageUploadZone
        compact
        label="Importer votre image"
        onUploaded={handleUpload}
        className="mb-4"
      />

      <p className="mb-3 text-center text-xs text-gray-600">— ou générer avec l&apos;IA —</p>

      {quota && (
        <p className="mb-2 text-xs text-gray-500">
          Quota images :{" "}
          <span className={remainingDaily === 0 ? "text-red-400" : "text-gray-300"}>
            {remainingDaily ?? "∞"} restantes aujourd&apos;hui
          </span>
          {remainingHourly !== null && (
            <>
              {" "}
              ·{" "}
              <span
                className={
                  remainingHourly === 0 ? "text-red-400" : "text-gray-300"
                }
              >
                {remainingHourly}/h
              </span>
            </>
          )}
        </p>
      )}

      {editablePrompt && (
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={2}
          placeholder="Décrivez le visuel souhaité…"
          className="input-field mb-2 resize-y text-sm"
        />
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={generate}
          disabled={loading || prompt.trim().length < 3 || !!blocked}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-gradient px-3 py-2 text-xs font-medium text-white shadow-glow transition-transform hover:-translate-y-0.5 disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Génération… (~15s)
            </>
          ) : (
            <>
              <ImageIcon className="h-3.5 w-3.5" />
              {url ? "Régénérer l'image" : "Créer l'image"}
            </>
          )}
        </button>
      </div>

      {(error || (blocked && quota?.reason)) && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-red-400">
          <AlertCircle className="h-3.5 w-3.5" />
          {error ?? quota?.reason}
        </p>
      )}

      {url && (
        <div className="mt-3 flex flex-wrap items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt="Visuel généré"
            className="h-40 w-auto rounded-xl border border-white/10 shadow-glow"
          />
          <div className="flex flex-col gap-2">
            {onApply && (
              <button
                type="button"
                onClick={apply}
                disabled={applying}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald/15 px-3 py-1.5 text-xs font-medium text-emerald transition-colors hover:bg-emerald/25 disabled:opacity-60"
              >
                {applying ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : applied ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <ImageIcon className="h-3.5 w-3.5" />
                )}
                {applied ? "Appliqué" : applyLabel}
              </button>
            )}
            <a
              href={url}
              download="visuel.png"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle px-3 py-1.5 text-xs text-gray-300 transition-colors hover:text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Télécharger
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
