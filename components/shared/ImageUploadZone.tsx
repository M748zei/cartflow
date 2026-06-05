"use client";

import { useCallback, useRef, useState } from "react";
import { Upload, Loader2, ImageIcon, AlertCircle, Check } from "lucide-react";

interface ImageUploadZoneProps {
  onUploaded: (url: string) => void;
  label?: string;
  hint?: string;
  compact?: boolean;
  className?: string;
}

export function ImageUploadZone({
  onUploaded,
  label = "Importer une image",
  hint = "JPG, PNG, WebP ou GIF — max 5 Mo",
  compact = false,
  className = "",
}: ImageUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const upload = useCallback(
    async (file: File) => {
      setLoading(true);
      setError(null);
      setDone(false);
      try {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/uploads/image", {
          method: "POST",
          body: form,
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Échec de l'upload");
          return;
        }
        setPreview(data.url);
        setDone(true);
        onUploaded(data.url);
        setTimeout(() => setDone(false), 2000);
      } catch {
        setError("Erreur réseau");
      } finally {
        setLoading(false);
      }
    },
    [onUploaded]
  );

  function onFiles(files: FileList | null) {
    const file = files?.[0];
    if (file) upload(file);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    onFiles(e.dataTransfer.files);
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        disabled={loading}
        className={`flex w-full flex-col items-center justify-center rounded-2xl border border-dashed transition-colors ${
          compact ? "px-4 py-4" : "px-6 py-8"
        } ${
          dragging
            ? "border-brand-pink/60 bg-brand-pink/10"
            : "border-white/20 bg-white/[0.03] hover:border-brand-purple/40 hover:bg-white/[0.05]"
        } disabled:opacity-60`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => onFiles(e.target.files)}
        />
        {loading ? (
          <>
            <Loader2 className="h-6 w-6 animate-spin text-brand-pink" />
            <span className="mt-2 text-xs text-gray-400">Envoi en cours…</span>
          </>
        ) : done ? (
          <>
            <Check className="h-6 w-6 text-emerald" />
            <span className="mt-2 text-xs text-emerald">Image importée</span>
          </>
        ) : (
          <>
            <Upload className="h-6 w-6 text-gray-400" />
            <span className="mt-2 text-sm font-medium text-gray-200">
              {label}
            </span>
            <span className="mt-1 text-xs text-gray-500">{hint}</span>
          </>
        )}
      </button>

      {error && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-red-400">
          <AlertCircle className="h-3.5 w-3.5" />
          {error}
        </p>
      )}

      {preview && !loading && (
        <div className="mt-3 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt="Aperçu"
            className={`rounded-xl border border-white/10 object-cover shadow-soft ${
              compact ? "h-20 w-20" : "h-28 w-28"
            }`}
          />
          <span className="flex items-center gap-1 text-xs text-gray-500">
            <ImageIcon className="h-3.5 w-3.5" />
            Prête à utiliser
          </span>
        </div>
      )}
    </div>
  );
}
