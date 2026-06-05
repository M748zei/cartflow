"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  X,
  Download,
  Check,
  Upload,
  Type,
  Palette,
  ImageIcon,
} from "lucide-react";

interface CoverEditorProps {
  defaultTitle: string;
  defaultSubtitle: string;
  defaultBadge: string;
  defaultImageUrl?: string | null;
  onApply: (dataUrl: string) => void;
  onClose: () => void;
}

type Ratio = "4:5" | "1:1" | "16:9";
type BgType = "gradient" | "solid" | "image";
type VPos = "top" | "center" | "bottom";
type Align = "left" | "center";

const RATIOS: Record<Ratio, { w: number; h: number; label: string }> = {
  "4:5": { w: 1080, h: 1350, label: "E-book 4:5" },
  "1:1": { w: 1080, h: 1080, label: "Carré 1:1" },
  "16:9": { w: 1920, h: 1080, label: "Vidéo 16:9" },
};

const GRADIENTS: [string, string][] = [
  ["#7C3AED", "#EC4899"],
  ["#F97316", "#EC4899"],
  ["#0B0914", "#7C3AED"],
  ["#06B6D4", "#7C3AED"],
  ["#10B981", "#0B0914"],
  ["#EC4899", "#F97316"],
  ["#1E1B4B", "#0B0914"],
  ["#DB2777", "#7C3AED"],
];

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = current + " " + words[i];
    if (ctx.measureText(test).width > maxWidth) {
      lines.push(current);
      current = words[i];
    } else {
      current = test;
    }
  }
  lines.push(current);
  return lines;
}

export function CoverEditor({
  defaultTitle,
  defaultSubtitle,
  defaultBadge,
  defaultImageUrl,
  onApply,
  onClose,
}: CoverEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ratio, setRatio] = useState<Ratio>("4:5");
  const [bgType, setBgType] = useState<BgType>(defaultImageUrl ? "image" : "gradient");
  const [gradientIndex, setGradientIndex] = useState(0);
  const [solidColor, setSolidColor] = useState("#0B0914");
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!defaultImageUrl) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      setImage(img);
      setBgType("image");
    };
    img.src = defaultImageUrl;
  }, [defaultImageUrl]);

  const [title, setTitle] = useState(defaultTitle);
  const [subtitle, setSubtitle] = useState(defaultSubtitle);
  const [badge, setBadge] = useState(defaultBadge);

  const [textColor, setTextColor] = useState("#FFFFFF");
  const [fontFamily, setFontFamily] = useState<"sans" | "serif">("sans");
  const [titleScale, setTitleScale] = useState(1);
  const [align, setAlign] = useState<Align>("left");
  const [vPos, setVPos] = useState<VPos>("bottom");
  const [overlay, setOverlay] = useState(0.35);

  const [applied, setApplied] = useState(false);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { w, h } = RATIOS[ratio];
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);

    // Fond
    if (bgType === "gradient") {
      const [c1, c2] = GRADIENTS[gradientIndex];
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (bgType === "solid") {
      ctx.fillStyle = solidColor;
      ctx.fillRect(0, 0, w, h);
    } else if (bgType === "image" && image) {
      const ir = image.width / image.height;
      const cr = w / h;
      let dw = w;
      let dh = h;
      let dx = 0;
      let dy = 0;
      if (ir > cr) {
        dh = h;
        dw = h * ir;
        dx = (w - dw) / 2;
      } else {
        dw = w;
        dh = w / ir;
        dy = (h - dh) / 2;
      }
      ctx.drawImage(image, dx, dy, dw, dh);
    } else {
      ctx.fillStyle = "#0B0914";
      ctx.fillRect(0, 0, w, h);
    }

    // Voile assombrissant
    if (overlay > 0) {
      ctx.fillStyle = `rgba(0,0,0,${overlay})`;
      ctx.fillRect(0, 0, w, h);
    }

    const pad = Math.round(w * 0.08);
    const maxW = w - pad * 2;
    const family =
      fontFamily === "serif"
        ? "Georgia, 'Times New Roman', serif"
        : "Inter, system-ui, -apple-system, sans-serif";
    ctx.textAlign = align;
    const cx = align === "center" ? w / 2 : pad;

    // Badge
    let badgeH = 0;
    if (badge.trim()) {
      const bFont = Math.round(w * 0.028);
      ctx.font = `700 ${bFont}px ${family}`;
      const label = badge.trim().toUpperCase();
      const tw = ctx.measureText(label).width;
      const bx = align === "center" ? w / 2 - (tw + pad * 0.5) / 2 : pad;
      const by = pad;
      const bh = bFont + Math.round(w * 0.025);
      const bw = tw + pad * 0.5;
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      const r = bh / 2;
      ctx.beginPath();
      ctx.moveTo(bx + r, by);
      ctx.arcTo(bx + bw, by, bx + bw, by + bh, r);
      ctx.arcTo(bx + bw, by + bh, bx, by + bh, r);
      ctx.arcTo(bx, by + bh, bx, by, r);
      ctx.arcTo(bx, by, bx + bw, by, r);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = textColor;
      ctx.textBaseline = "middle";
      const prevAlign = ctx.textAlign;
      ctx.textAlign = "left";
      ctx.fillText(label, bx + pad * 0.25, by + bh / 2 + 1);
      ctx.textAlign = prevAlign;
      badgeH = by + bh;
    }

    // Titre
    const titleFont = Math.round(w * 0.085 * titleScale);
    ctx.font = `800 ${titleFont}px ${family}`;
    ctx.fillStyle = textColor;
    ctx.textBaseline = "alphabetic";
    const titleLines = wrapLines(ctx, title || "Titre du produit", maxW);
    const lineH = titleFont * 1.12;

    // Sous-titre
    const subFont = Math.round(w * 0.038);
    const subLines = subtitle.trim()
      ? (() => {
          ctx.font = `400 ${subFont}px ${family}`;
          return wrapLines(ctx, subtitle, maxW);
        })()
      : [];
    const subLineH = subFont * 1.3;

    const blockH =
      titleLines.length * lineH +
      (subLines.length ? subLines.length * subLineH + w * 0.03 : 0);

    let startY: number;
    if (vPos === "top") startY = Math.max(badgeH + w * 0.06, pad + titleFont);
    else if (vPos === "center") startY = (h - blockH) / 2 + titleFont;
    else startY = h - pad - blockH + titleFont;

    // Ombre portée pour lisibilité
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = w * 0.02;
    ctx.shadowOffsetY = w * 0.004;

    ctx.font = `800 ${titleFont}px ${family}`;
    ctx.fillStyle = textColor;
    let y = startY;
    for (const line of titleLines) {
      ctx.fillText(line, cx, y);
      y += lineH;
    }

    if (subLines.length) {
      y += w * 0.02;
      ctx.font = `400 ${subFont}px ${family}`;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      for (const line of subLines) {
        ctx.fillText(line, cx, y);
        y += subLineH;
      }
    }
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  }, [
    ratio,
    bgType,
    gradientIndex,
    solidColor,
    image,
    title,
    subtitle,
    badge,
    textColor,
    fontFamily,
    titleScale,
    align,
    vPos,
    overlay,
  ]);

  useEffect(() => {
    draw();
  }, [draw]);

  function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setImage(img);
        setBgType("image");
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  function download() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title || "couverture").replace(/[^\w\- ]/g, "").slice(0, 50)}.png`;
    a.click();
  }

  function apply() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onApply(canvas.toDataURL("image/png"));
    setApplied(true);
    setTimeout(() => setApplied(false), 1500);
  }

  return (
    <>
      <motion.div
        className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        className="fixed inset-0 z-[61] flex items-center justify-center p-4"
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
      >
        <div
          className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-abyss/95 shadow-soft backdrop-blur-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-pink/15 blur-3xl" />
            <div className="absolute -left-20 bottom-0 h-64 w-64 rounded-full bg-brand-purple/15 blur-3xl" />
          </div>

          <div className="relative z-10 flex items-center justify-between border-b border-white/10 px-6 py-4">
            <div className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-brand-pink" />
              <h3 className="font-semibold text-white">Éditeur de couverture</h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-gray-400 transition-colors hover:bg-white/5 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative z-10 grid flex-1 gap-6 overflow-y-auto p-6 lg:grid-cols-[300px_1fr]">
            {/* Aperçu */}
            <div className="flex items-start justify-center">
              <div className="overflow-hidden rounded-2xl border border-white/10 shadow-glow">
                <canvas
                  ref={canvasRef}
                  className="block h-auto"
                  style={{
                    width:
                      ratio === "16:9"
                        ? "300px"
                        : ratio === "1:1"
                        ? "260px"
                        : "240px",
                  }}
                />
              </div>
            </div>

            {/* Contrôles */}
            <div className="space-y-5">
              {/* Format */}
              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">
                  Format
                </p>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(RATIOS) as Ratio[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRatio(r)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        ratio === r
                          ? "bg-brand-gradient text-white shadow-glow"
                          : "border border-white/10 bg-white/5 text-gray-300 hover:text-white"
                      }`}
                    >
                      {RATIOS[r].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fond */}
              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">
                  Fond
                </p>
                <div className="mb-3 flex gap-2">
                  {(["gradient", "solid", "image"] as BgType[]).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBgType(b)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                        bgType === b
                          ? "bg-white/15 text-white"
                          : "border border-white/10 bg-white/5 text-gray-400 hover:text-white"
                      }`}
                    >
                      {b === "gradient" ? "Dégradé" : b === "solid" ? "Couleur" : "Image"}
                    </button>
                  ))}
                </div>

                {bgType === "gradient" && (
                  <div className="grid grid-cols-8 gap-2">
                    {GRADIENTS.map((g, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setGradientIndex(i)}
                        className={`h-8 rounded-lg ring-2 transition-all ${
                          gradientIndex === i ? "ring-white" : "ring-transparent"
                        }`}
                        style={{
                          backgroundImage: `linear-gradient(135deg, ${g[0]}, ${g[1]})`,
                        }}
                      />
                    ))}
                  </div>
                )}

                {bgType === "solid" && (
                  <input
                    type="color"
                    value={solidColor}
                    onChange={(e) => setSolidColor(e.target.value)}
                    className="h-9 w-full cursor-pointer rounded-lg border border-white/10 bg-transparent"
                  />
                )}

                {bgType === "image" && (
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-white/20 bg-white/5 px-4 py-3 text-sm text-gray-300 transition-colors hover:border-brand-pink/40 hover:text-white">
                    <Upload className="h-4 w-4" />
                    {image ? "Changer l'image" : "Importer une image"}
                    <input type="file" accept="image/*" onChange={onUpload} className="hidden" />
                  </label>
                )}
              </div>

              {/* Textes */}
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Textes
                </p>
                <input
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="Badge (ex: E-BOOK)"
                  className="input-field text-sm"
                />
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Titre"
                  className="input-field text-sm"
                />
                <input
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Sous-titre"
                  className="input-field text-sm"
                />
              </div>

              {/* Style texte */}
              <div className="space-y-3">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Style
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-xs text-gray-400">
                    <Type className="h-3.5 w-3.5" />
                    Couleur
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => setTextColor(e.target.value)}
                      className="h-7 w-9 cursor-pointer rounded border border-white/10 bg-transparent"
                    />
                  </label>
                  <div className="flex gap-1">
                    {(["sans", "serif"] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFontFamily(f)}
                        className={`rounded-lg px-2.5 py-1 text-xs transition-colors ${
                          fontFamily === f
                            ? "bg-white/15 text-white"
                            : "border border-white/10 text-gray-400 hover:text-white"
                        }`}
                      >
                        {f === "sans" ? "Sans" : "Serif"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex gap-1">
                    {(["left", "center"] as Align[]).map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setAlign(a)}
                        className={`rounded-lg px-2.5 py-1 text-xs transition-colors ${
                          align === a
                            ? "bg-white/15 text-white"
                            : "border border-white/10 text-gray-400 hover:text-white"
                        }`}
                      >
                        {a === "left" ? "Gauche" : "Centré"}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1">
                    {(["top", "center", "bottom"] as VPos[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setVPos(p)}
                        className={`rounded-lg px-2.5 py-1 text-xs transition-colors ${
                          vPos === p
                            ? "bg-white/15 text-white"
                            : "border border-white/10 text-gray-400 hover:text-white"
                        }`}
                      >
                        {p === "top" ? "Haut" : p === "center" ? "Milieu" : "Bas"}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block text-xs text-gray-400">
                  Taille du titre
                  <input
                    type="range"
                    min={0.6}
                    max={1.5}
                    step={0.05}
                    value={titleScale}
                    onChange={(e) => setTitleScale(Number(e.target.value))}
                    className="mt-1 w-full accent-brand-pink"
                  />
                </label>
                <label className="block text-xs text-gray-400">
                  Assombrir le fond
                  <input
                    type="range"
                    min={0}
                    max={0.7}
                    step={0.05}
                    value={overlay}
                    onChange={(e) => setOverlay(Number(e.target.value))}
                    className="mt-1 w-full accent-brand-pink"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-end gap-2 border-t border-white/10 px-6 py-4">
            <button type="button" onClick={download} className="btn-ghost gap-2">
              <Download className="h-4 w-4" />
              Télécharger PNG
            </button>
            <button type="button" onClick={apply} className="btn-primary gap-2">
              {applied ? <Check className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />}
              {applied ? "Couverture appliquée" : "Utiliser comme couverture"}
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}
