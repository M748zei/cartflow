"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { StudioFlowBar } from "@/components/shared/StudioFlowBar";
import { ideesUrl, produitsUrl, studioUrl } from "@/lib/navigation/studio-links";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import { CoverEditor } from "@/components/creation/CoverEditor";
import { ImageUploadZone } from "@/components/shared/ImageUploadZone";
import { useImageQuota } from "@/lib/hooks/useImageQuota";
import {
  BookOpen,
  Clapperboard,
  LayoutGrid,
  Sparkles,
  Loader2,
  ArrowLeft,
  RotateCcw,
  Wand2,
  ChevronDown,
  ChevronUp,
  X,
  Copy,
  Check,
  AlertCircle,
  Plus,
  Trash2,
  Save,
  Image as ImageIcon,
  Download,
  Printer,
  Upload,
  Megaphone,
  FolderOpen,
  CheckCircle2,
  Palette,
} from "lucide-react";

type ProductType = "ebook" | "formation" | "template" | "logiciel";

interface Item {
  id: string;
  title: string;
  description: string;
  content: string;
}
interface Section {
  id: string;
  title: string;
  description: string;
  content: string;
  items: Item[];
}
interface Pkg {
  coverPrompt: string;
  concepts: string[];
  recommendedPrice: number;
  description: string;
}
interface Draft {
  id?: string;
  product_type: ProductType;
  subject: string;
  title: string;
  tagline: string;
  sections: Section[];
  package: Pkg | null;
}
interface ProjectSummary {
  id: string;
  product_type: ProductType;
  title: string;
  subject: string;
  updated_at: string;
}

const TYPES: {
  id: ProductType;
  emoji: string;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  { id: "ebook", emoji: "📚", label: "E-book & Guides", desc: "Guides PDF, livres pratiques", icon: <BookOpen className="h-5 w-5" /> },
  { id: "formation", emoji: "🎬", label: "Formation Vidéo", desc: "Modules & leçons structurés", icon: <Clapperboard className="h-5 w-5" /> },
  { id: "template", emoji: "🛠️", label: "Template", desc: "Notion, Canva, tableurs…", icon: <LayoutGrid className="h-5 w-5" /> },
];

const PLACEHOLDERS: Record<ProductType, string> = {
  ebook: "Ex : Un guide complet sur l'intégration du Mobile Money pour les e-commerçants en Afrique de l'Ouest.",
  formation: "Ex : Une formation pour apprendre le montage vidéo « cut » dynamique sur smartphone.",
  template: "Ex : Un template Notion de gestion de boutique en ligne (stock, commandes, finances).",
  logiciel: "Ex : Un micro-SaaS de génération de factures automatiques pour freelances.",
};

const typeMeta = (t: ProductType) => TYPES.find((x) => x.id === t)!;

function fcfa(n: number) {
  return new Intl.NumberFormat("fr-FR").format(n) + " FCFA";
}

function buildMarkdown(d: Draft): string {
  const parts: string[] = [`# ${d.title}`];
  if (d.tagline) parts.push(`> ${d.tagline}`);
  d.sections.forEach((s, i) => {
    parts.push(`\n## ${i + 1}. ${s.title}`);
    if (s.description) parts.push(`_${s.description}_`);
    if (s.content) parts.push(s.content);
    s.items.forEach((it) => {
      parts.push(`\n### ${it.title}`);
      if (it.description) parts.push(`_${it.description}_`);
      if (it.content) parts.push(it.content);
    });
  });
  return parts.join("\n");
}

const VALID_TYPES = new Set<ProductType>(["ebook", "formation", "template"]);

export function CreationStudio() {
  const searchParams = useSearchParams();
  const [view, setView] = useState<"list" | "wizard">("list");
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [listLoading, setListLoading] = useState(true);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Set<string>>(new Set());

  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [packaging, setPackaging] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const [showCover, setShowCover] = useState(false);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [coverEditorImage, setCoverEditorImage] = useState<string | null>(null);
  const [genImages, setGenImages] = useState<
    Record<string, { loading: boolean; url?: string; error?: string }>
  >({});
  const { quota, refresh: refreshQuota, remainingDaily } = useImageQuota();

  // Panneau de rédaction
  const [target, setTarget] = useState<{
    sectionId: string;
    itemId: string | null;
    label: string;
  } | null>(null);
  const [expandLoading, setExpandLoading] = useState(false);
  const [expandContent, setExpandContent] = useState("");
  const [expandError, setExpandError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadProjects = useCallback(async () => {
    setListLoading(true);
    try {
      const res = await fetch("/api/creation/projects");
      const data = await res.json();
      if (res.ok) setProjects(data.projects ?? []);
    } catch {
      /* silencieux */
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    const typeParam = searchParams.get("type");
    const subjectParam = searchParams.get("subject");
    if (!typeParam || !subjectParam) return;
    if (!VALID_TYPES.has(typeParam as ProductType)) return;

    const titleParam = searchParams.get("title") ?? "";
    const audienceParam = searchParams.get("audience") ?? "";
    const subject = subjectParam;
    const title = titleParam || "";
    const tagline = audienceParam ? `Pour : ${audienceParam}` : "";

    if (subject.trim().length < 5) return;

    setDraft({
      product_type: typeParam as ProductType,
      subject: subject.trim(),
      title: title.trim() || subject.trim().slice(0, 80),
      tagline,
      sections: [],
      package: null,
    });
    setStep(2);
    setView("wizard");
    setError(null);
    setPublishedId(null);
    setCoverUrl(null);
    setGenImages({});
  }, [searchParams]);

  function newProduct() {
    setDraft(null);
    setStep(1);
    setError(null);
    setPublishedId(null);
    setCoverUrl(null);
    setGenImages({});
    setView("wizard");
  }

  function chooseType(t: ProductType) {
    setDraft({
      product_type: t,
      subject: "",
      title: "",
      tagline: "",
      sections: [],
      package: null,
    });
    setStep(2);
  }

  async function generateOutline() {
    if (!draft || draft.subject.trim().length < 5) return;
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/creation/outline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: draft.product_type,
          subject: draft.subject.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Échec de la génération");
        return;
      }
      const sections: Section[] = (data.outline.sections ?? []).map(
        (s: { title: string; description: string; items?: { title: string; description: string }[] }) => ({
          id: crypto.randomUUID(),
          title: s.title,
          description: s.description ?? "",
          content: "",
          items: (s.items ?? []).map((it) => ({
            id: crypto.randomUUID(),
            title: it.title,
            description: it.description ?? "",
            content: "",
          })),
        })
      );
      const next: Draft = {
        ...draft,
        title: data.outline.title ?? draft.subject.slice(0, 60),
        tagline: data.outline.tagline ?? "",
        sections,
      };
      setDraft(next);
      setOpenSections(new Set(sections.slice(0, 1).map((s) => s.id)));
      setStep(3);
      // Sauvegarde initiale automatique
      saveDraft(next);
    } catch {
      setError("Erreur réseau");
    } finally {
      setGenerating(false);
    }
  }

  const saveDraft = useCallback(
    async (d: Draft, silent = false) => {
      if (!silent) setSaving(true);
      try {
        const res = await fetch("/api/creation/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(d),
        });
        const data = await res.json();
        if (res.ok && data.project) {
          setDraft((prev) => (prev ? { ...prev, id: data.project.id } : prev));
          if (!silent) {
            setSavedFlag(true);
            setTimeout(() => setSavedFlag(false), 2000);
          }
          loadProjects();
        }
      } catch {
        /* silencieux */
      } finally {
        if (!silent) setSaving(false);
      }
    },
    [loadProjects]
  );

  async function openProject(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/creation/projects/${id}`);
      const data = await res.json();
      if (!res.ok) return;
      const p = data.project;
      const loaded: Draft = {
        id: p.id,
        product_type: p.product_type,
        subject: p.subject,
        title: p.title,
        tagline: p.tagline,
        sections: (p.sections ?? []).map((s: Section) => ({
          ...s,
          content: s.content ?? "",
          items: (s.items ?? []).map((it) => ({ ...it, content: it.content ?? "" })),
        })),
        package: p.package ?? null,
      };
      setDraft(loaded);
      setOpenSections(new Set(loaded.sections.slice(0, 1).map((s) => s.id)));
      setStep(3);
      setPublishedId(null);
      setCoverUrl(null);
      setGenImages({});
      setView("wizard");
    } catch {
      /* silencieux */
    }
  }

  async function deleteProject(id: string) {
    await fetch(`/api/creation/projects/${id}`, { method: "DELETE" });
    setProjects((prev) => prev.filter((p) => p.id !== id));
  }

  // ── Édition du plan ───────────────────────────────────────────────────────
  function patchDraft(updater: (d: Draft) => Draft) {
    setDraft((prev) => (prev ? updater(prev) : prev));
  }

  function updateSection(id: string, patch: Partial<Section>) {
    patchDraft((d) => ({
      ...d,
      sections: d.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }
  function updateItem(sid: string, iid: string, patch: Partial<Item>) {
    patchDraft((d) => ({
      ...d,
      sections: d.sections.map((s) =>
        s.id === sid
          ? { ...s, items: s.items.map((it) => (it.id === iid ? { ...it, ...patch } : it)) }
          : s
      ),
    }));
  }
  function addSection() {
    patchDraft((d) => ({
      ...d,
      sections: [
        ...d.sections,
        { id: crypto.randomUUID(), title: "Nouvelle section", description: "", content: "", items: [] },
      ],
    }));
  }
  function deleteSection(id: string) {
    patchDraft((d) => ({ ...d, sections: d.sections.filter((s) => s.id !== id) }));
  }
  function moveSection(idx: number, dir: -1 | 1) {
    patchDraft((d) => {
      const arr = [...d.sections];
      const j = idx + dir;
      if (j < 0 || j >= arr.length) return d;
      [arr[idx], arr[j]] = [arr[j], arr[idx]];
      return { ...d, sections: arr };
    });
  }
  function addItem(sid: string) {
    patchDraft((d) => ({
      ...d,
      sections: d.sections.map((s) =>
        s.id === sid
          ? { ...s, items: [...s.items, { id: crypto.randomUUID(), title: "Nouvel élément", description: "", content: "" }] }
          : s
      ),
    }));
  }
  function deleteItem(sid: string, iid: string) {
    patchDraft((d) => ({
      ...d,
      sections: d.sections.map((s) =>
        s.id === sid ? { ...s, items: s.items.filter((it) => it.id !== iid) } : s
      ),
    }));
  }
  function moveItem(sid: string, idx: number, dir: -1 | 1) {
    patchDraft((d) => ({
      ...d,
      sections: d.sections.map((s) => {
        if (s.id !== sid) return s;
        const arr = [...s.items];
        const j = idx + dir;
        if (j < 0 || j >= arr.length) return s;
        [arr[idx], arr[j]] = [arr[j], arr[idx]];
        return { ...s, items: arr };
      }),
    }));
  }

  function toggleSection(id: string) {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // ── Rédaction (expand) ────────────────────────────────────────────────────
  async function openExpand(sectionId: string, itemId: string | null, label: string) {
    if (!draft) return;
    const section = draft.sections.find((s) => s.id === sectionId);
    const item = itemId ? section?.items.find((i) => i.id === itemId) : null;
    setTarget({ sectionId, itemId, label });
    setCopied(false);
    setExpandError(null);
    // Si déjà rédigé, on l'affiche directement
    const existing = item ? item.content : section?.content ?? "";
    if (existing) {
      setExpandContent(existing);
      setExpandLoading(false);
      return;
    }
    setExpandContent("");
    setExpandLoading(true);
    try {
      const res = await fetch("/api/ai/creation/expand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: draft.product_type,
          subject: draft.subject,
          productTitle: draft.title || draft.subject,
          sectionTitle: section?.title ?? "",
          itemTitle: item?.title,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setExpandError(data.error ?? "Échec de la rédaction");
        return;
      }
      setExpandContent(data.content);
      // Écrit dans le plan + sauvegarde
      const updated: Draft = {
        ...draft,
        sections: draft.sections.map((s) => {
          if (s.id !== sectionId) return s;
          if (itemId)
            return {
              ...s,
              items: s.items.map((it) =>
                it.id === itemId ? { ...it, content: data.content } : it
              ),
            };
          return { ...s, content: data.content };
        }),
      };
      setDraft(updated);
      saveDraft(updated, true);
    } catch {
      setExpandError("Erreur réseau");
    } finally {
      setExpandLoading(false);
    }
  }

  async function regenerateExpand() {
    if (!target || !draft) return;
    const section = draft.sections.find((s) => s.id === target.sectionId);
    const item = target.itemId ? section?.items.find((i) => i.id === target.itemId) : null;
    setExpandLoading(true);
    setExpandError(null);
    try {
      const res = await fetch("/api/ai/creation/expand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: draft.product_type,
          subject: draft.subject,
          productTitle: draft.title || draft.subject,
          sectionTitle: section?.title ?? "",
          itemTitle: item?.title,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setExpandError(data.error ?? "Échec");
        return;
      }
      setExpandContent(data.content);
      const updated: Draft = {
        ...draft,
        sections: draft.sections.map((s) => {
          if (s.id !== target.sectionId) return s;
          if (target.itemId)
            return { ...s, items: s.items.map((it) => (it.id === target.itemId ? { ...it, content: data.content } : it)) };
          return { ...s, content: data.content };
        }),
      };
      setDraft(updated);
      saveDraft(updated, true);
    } catch {
      setExpandError("Erreur réseau");
    } finally {
      setExpandLoading(false);
    }
  }

  // ── Packaging (couverture + prix) ─────────────────────────────────────────
  async function generatePackage() {
    if (!draft) return;
    setPackaging(true);
    setError(null);
    try {
      const summary = draft.sections.map((s) => s.title).join(", ");
      const res = await fetch("/api/ai/creation/package", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: draft.product_type,
          subject: draft.subject,
          title: draft.title || draft.subject,
          outlineSummary: summary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Échec du packaging");
        return;
      }
      const updated: Draft = { ...draft, package: data.package };
      setDraft(updated);
      saveDraft(updated, true);
    } catch {
      setError("Erreur réseau");
    } finally {
      setPackaging(false);
    }
  }

  // ── Export ────────────────────────────────────────────────────────────────
  function exportMarkdown() {
    if (!draft) return;
    const blob = new Blob([buildMarkdown(draft)], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(draft.title || "produit").replace(/[^\w\- ]/g, "").slice(0, 60)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportPdf() {
    if (!draft) return;
    const win = window.open("", "_blank");
    if (!win) return;
    const esc = (s: string) =>
      s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const body = draft.sections
      .map((s, i) => {
        const items = s.items
          .map(
            (it) =>
              `<h3>${esc(it.title)}</h3>${
                it.description ? `<p class="muted">${esc(it.description)}</p>` : ""
              }${it.content ? `<p>${esc(it.content).replace(/\n/g, "<br/>")}</p>` : ""}`
          )
          .join("");
        return `<h2>${i + 1}. ${esc(s.title)}</h2>${
          s.description ? `<p class="muted">${esc(s.description)}</p>` : ""
        }${s.content ? `<p>${esc(s.content).replace(/\n/g, "<br/>")}</p>` : ""}${items}`;
      })
      .join("");
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(
      draft.title
    )}</title><style>body{font-family:Georgia,serif;max-width:720px;margin:40px auto;padding:0 24px;color:#111;line-height:1.6}h1{font-size:30px}h2{margin-top:32px;border-bottom:1px solid #eee;padding-bottom:6px}h3{margin-top:20px}.muted{color:#666;font-style:italic}blockquote{color:#444}</style></head><body><h1>${esc(
      draft.title
    )}</h1>${draft.tagline ? `<blockquote>${esc(draft.tagline)}</blockquote>` : ""}${body}</body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 350);
  }

  // ── Publication ────────────────────────────────────────────────────────────
  async function publishToCatalog() {
    if (!draft) return;
    setPublishing(true);
    setError(null);
    try {
      const description =
        draft.package?.description || draft.tagline || draft.subject;
      const price = draft.package?.recommendedPrice ?? 0;
      const res = await fetch("/api/creation/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft.title,
          description,
          price,
          image_url: coverUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Échec de la publication");
        return;
      }
      setPublishedId(data.product.id);
    } catch {
      setError("Erreur réseau");
    } finally {
      setPublishing(false);
    }
  }

  async function generateImage(key: string, prompt: string) {
    if (quota && !quota.allowed) {
      setGenImages((prev) => ({
        ...prev,
        [key]: { loading: false, error: quota.reason ?? "Quota atteint" },
      }));
      return;
    }
    setGenImages((prev) => ({ ...prev, [key]: { loading: true } }));
    try {
      const res = await fetch("/api/ai/creation/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, ratio: "4:5" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGenImages((prev) => ({
          ...prev,
          [key]: { loading: false, error: data.error ?? "Échec" },
        }));
        await refreshQuota();
        return;
      }
      setGenImages((prev) => ({
        ...prev,
        [key]: { loading: false, url: data.image },
      }));
      await refreshQuota();
    } catch {
      setGenImages((prev) => ({
        ...prev,
        [key]: { loading: false, error: "Erreur réseau" },
      }));
    }
  }

  function openEditorWith(url: string) {
    setCoverEditorImage(url);
    setShowCover(true);
  }

  function renderImageGen(key: string, prompt: string) {
    const state = genImages[key];
    const blocked = quota && !quota.allowed;
    return (
      <div className="mt-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => generateImage(key, prompt)}
            disabled={state?.loading || !!blocked}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-gradient px-3 py-1.5 text-xs font-medium text-white shadow-glow transition-transform hover:-translate-y-0.5 disabled:opacity-60"
          >
            {state?.loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Génération… (~15s)
              </>
            ) : (
              <>
                <ImageIcon className="h-3.5 w-3.5" />
                {state?.url ? "Régénérer l'image" : "Créer l'image"}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(prompt)}
            className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-brand-pink"
          >
            <Copy className="h-3 w-3" />
            Copier le prompt
          </button>
        </div>

        {state?.error && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-red-400">
            <AlertCircle className="h-3.5 w-3.5" />
            {state.error}
          </p>
        )}

        {state?.url && (
          <div className="mt-3 flex flex-wrap items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={state.url}
              alt="Image générée"
              className="h-40 w-auto rounded-xl border border-white/10 shadow-glow"
            />
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setCoverUrl(state.url!)}
                className="btn-primary gap-2 px-3 py-1.5 text-xs"
              >
                <Check className="h-3.5 w-3.5" />
                Utiliser comme couverture
              </button>
              <button
                type="button"
                onClick={() => openEditorWith(state.url!)}
                className="btn-ghost gap-2 px-3 py-1.5 text-xs"
              >
                <Palette className="h-3.5 w-3.5" />
                Ouvrir dans l&apos;éditeur
              </button>
              <a
                href={state.url}
                download="image.png"
                className="btn-ghost gap-2 px-3 py-1.5 text-xs"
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

  async function copyExpand() {
    if (!expandContent) return;
    try {
      await navigator.clipboard.writeText(expandContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* noop */
    }
  }

  // ════════════════════════════════════════════════════════════════════════
  // RENDER : LISTE
  // ════════════════════════════════════════════════════════════════════════
  if (view === "list") {
    return (
      <div className="mt-6">
        <StudioFlowBar current="creation" className="mb-6" />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-gray-200">Mes créations</h2>
          <div className="flex flex-wrap gap-2">
            <Link href={ideesUrl()} className="btn-ghost gap-2 text-sm">
              <Sparkles className="h-4 w-4" />
              Radar idées
            </Link>
            <button type="button" onClick={newProduct} className="btn-primary gap-2">
              <Plus className="h-4 w-4" />
              Nouveau produit
            </button>
          </div>
        </div>

        {listLoading ? (
          <p className="mt-8 flex items-center gap-2 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Chargement…
          </p>
        ) : projects.length === 0 ? (
          <div className="card-panel mt-6 flex flex-col items-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gradient shadow-glow">
              <Sparkles className="h-7 w-7 text-white" />
            </div>
            <p className="mt-4 font-medium text-gray-200">
              Concevez votre premier produit digital
            </p>
            <p className="mt-1 max-w-sm text-sm text-gray-500">
              Commencez par le Radar pour une niche validée, ou créez directement
              un E-book, formation ou template.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href={ideesUrl()} className="btn-primary gap-2 text-sm">
                <Sparkles className="h-4 w-4" />
                Radar à Opportunités
              </Link>
              <button
                type="button"
                onClick={newProduct}
                className="btn-ghost gap-2 text-sm"
              >
                <Plus className="h-4 w-4" />
                Créer manuellement
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => {
              const meta = typeMeta(p.product_type);
              return (
                <div key={p.id} className="card-panel card-hover group p-5">
                  <button
                    type="button"
                    onClick={() => openProject(p.id)}
                    className="block w-full text-left"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-glow">
                      {meta.icon}
                    </div>
                    <p className="mt-3 line-clamp-2 font-semibold text-white">
                      {p.title || "Sans titre"}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {meta.emoji} {meta.label}
                    </p>
                  </button>
                  <div className="mt-3 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => openProject(p.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-pink/80 transition-colors hover:text-brand-pink"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      Reprendre
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteProject(p.id)}
                      className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-white/5 hover:text-red-400"
                      aria-label="Supprimer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════
  // RENDER : WIZARD
  // ════════════════════════════════════════════════════════════════════════
  return (
    <div className="mt-6">
      <StudioFlowBar
        current="creation"
        productId={publishedId ?? undefined}
        className="mb-6"
      />

      <div className="mb-6 flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            setView("list");
            loadProjects();
          }}
          className="inline-flex items-center gap-1.5 text-sm text-gray-400 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Mes créations
        </button>
        <div className="flex items-center gap-2">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold transition-all ${
                  step >= s
                    ? "bg-brand-gradient text-white shadow-glow"
                    : "border border-white/10 bg-white/5 text-gray-500"
                }`}
              >
                {s}
              </div>
              {s < 3 && (
                <div className={`h-px w-8 ${step > s ? "bg-brand-pink/60" : "bg-white/10"}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* ÉTAPE 1 */}
        {step === 1 && (
          <motion.div
            key="step1"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="grid gap-4 sm:grid-cols-2"
          >
            {TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => chooseType(t.id)}
                className="card-panel card-hover group flex items-start gap-4 p-6 text-left focus:outline-none focus:ring-2 focus:ring-brand-purple/40"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-glow transition-transform duration-300 group-hover:scale-110">
                  {t.icon}
                </div>
                <div>
                  <p className="text-base font-semibold text-white">
                    {t.emoji} {t.label}
                  </p>
                  <p className="mt-1 text-sm text-gray-400">{t.desc}</p>
                </div>
              </button>
            ))}
          </motion.div>
        )}

        {/* ÉTAPE 2 */}
        {step === 2 && draft && (
          <motion.div
            key="step2"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="card-panel"
          >
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 text-sm text-gray-400 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Changer de format
            </button>

            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-gray-200">
              <span>{typeMeta(draft.product_type).emoji}</span>
              {typeMeta(draft.product_type).label}
            </div>

            <label className="mt-6 block text-sm text-gray-400">
              Quel est le sujet de votre produit ?
            </label>
            <textarea
              value={draft.subject}
              onChange={(e) => patchDraft((d) => ({ ...d, subject: e.target.value }))}
              rows={4}
              autoFocus
              placeholder={PLACEHOLDERS[draft.product_type]}
              className="input-field mt-2 resize-y"
            />

            {error && (
              <p className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={generateOutline}
              disabled={generating || draft.subject.trim().length < 5}
              className="btn-primary mt-6 w-full justify-center gap-2 py-3 text-base sm:w-auto"
            >
              {generating ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Conception en cours…
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5" />
                  Générer l&apos;architecture du produit
                </>
              )}
            </button>
          </motion.div>
        )}

        {/* ÉTAPE 3 */}
        {step === 3 && draft && (
          <motion.div
            key="step3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
          >
            {/* En-tête éditable + actions */}
            <div className="card-panel">
              <input
                value={draft.title}
                onChange={(e) => patchDraft((d) => ({ ...d, title: e.target.value }))}
                className="w-full bg-transparent text-2xl font-bold text-white outline-none placeholder:text-gray-600"
                placeholder="Titre du produit"
              />
              <input
                value={draft.tagline}
                onChange={(e) => patchDraft((d) => ({ ...d, tagline: e.target.value }))}
                className="mt-1 w-full bg-transparent text-sm text-gray-400 outline-none placeholder:text-gray-600"
                placeholder="Promesse en une phrase…"
              />

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => draft && saveDraft(draft)}
                  disabled={saving}
                  className="btn-ghost gap-2"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : savedFlag ? (
                    <Check className="h-4 w-4 text-emerald" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {savedFlag ? "Enregistré" : "Enregistrer"}
                </button>
                <button type="button" onClick={exportMarkdown} className="btn-ghost gap-2">
                  <Download className="h-4 w-4" />
                  Markdown
                </button>
                <button type="button" onClick={exportPdf} className="btn-ghost gap-2">
                  <Printer className="h-4 w-4" />
                  PDF
                </button>
                <button type="button" onClick={addSection} className="btn-ghost gap-2">
                  <Plus className="h-4 w-4" />
                  Section
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(null);
                    setStep(1);
                  }}
                  className="btn-ghost gap-2"
                >
                  <RotateCcw className="h-4 w-4" />
                  Recommencer
                </button>
              </div>
            </div>

            {/* Plan éditable */}
            <div className="mt-4 space-y-3">
              {draft.sections.map((section, si) => {
                const open = openSections.has(section.id);
                return (
                  <div key={section.id} className="card-panel overflow-hidden p-0">
                    <div className="flex items-center gap-2 px-4 py-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-purple/20 text-xs font-semibold text-brand-pink">
                        {si + 1}
                      </span>
                      <input
                        value={section.title}
                        onChange={(e) => updateSection(section.id, { title: e.target.value })}
                        className="flex-1 bg-transparent text-sm font-semibold text-white outline-none"
                      />
                      <div className="flex items-center gap-0.5">
                        {section.content && (
                          <CheckCircle2 className="mr-1 h-4 w-4 text-emerald" />
                        )}
                        <button type="button" onClick={() => moveSection(si, -1)} className="rounded p-1 text-gray-500 hover:bg-white/5 hover:text-white" aria-label="Monter"><ChevronUp className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => moveSection(si, 1)} className="rounded p-1 text-gray-500 hover:bg-white/5 hover:text-white" aria-label="Descendre"><ChevronDown className="h-3.5 w-3.5" /></button>
                        <button
                          type="button"
                          onClick={() => openExpand(section.id, null, section.title)}
                          className="ml-1 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-gray-300 transition-colors hover:border-brand-pink/40 hover:text-brand-pink"
                        >
                          <Wand2 className="h-3.5 w-3.5" />
                          Rédiger
                        </button>
                        <button type="button" onClick={() => deleteSection(section.id)} className="rounded p-1 text-gray-500 hover:bg-white/5 hover:text-red-400" aria-label="Supprimer"><Trash2 className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => toggleSection(section.id)} className="rounded p-1 text-gray-500 hover:bg-white/5 hover:text-white" aria-label="Déplier">
                          <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
                        </button>
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden border-t border-white/10"
                        >
                          <ul>
                            {section.items.map((item, ii) => (
                              <li key={item.id} className="flex items-center gap-2 px-4 py-2.5 hover:bg-white/[0.02]">
                                <input
                                  value={item.title}
                                  onChange={(e) => updateItem(section.id, item.id, { title: e.target.value })}
                                  className="flex-1 bg-transparent text-sm text-gray-200 outline-none"
                                />
                                {item.content && <CheckCircle2 className="h-3.5 w-3.5 text-emerald" />}
                                <button type="button" onClick={() => moveItem(section.id, ii, -1)} className="rounded p-1 text-gray-500 hover:bg-white/5 hover:text-white" aria-label="Monter"><ChevronUp className="h-3 w-3" /></button>
                                <button type="button" onClick={() => moveItem(section.id, ii, 1)} className="rounded p-1 text-gray-500 hover:bg-white/5 hover:text-white" aria-label="Descendre"><ChevronDown className="h-3 w-3" /></button>
                                <button
                                  type="button"
                                  onClick={() => openExpand(section.id, item.id, item.title)}
                                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-400 transition-colors hover:bg-brand-pink/10 hover:text-brand-pink"
                                >
                                  <Wand2 className="h-3.5 w-3.5" />
                                  Rédiger
                                </button>
                                <button type="button" onClick={() => deleteItem(section.id, item.id)} className="rounded p-1 text-gray-500 hover:bg-white/5 hover:text-red-400" aria-label="Supprimer"><Trash2 className="h-3 w-3" /></button>
                              </li>
                            ))}
                          </ul>
                          <button
                            type="button"
                            onClick={() => addItem(section.id)}
                            className="flex w-full items-center gap-1.5 border-t border-white/10 px-4 py-2.5 text-xs text-gray-500 transition-colors hover:text-brand-pink"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Ajouter un élément
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

            {/* Packaging : couverture + prix */}
            <div className="card-panel mt-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-brand-pink" />
                    <h3 className="text-sm font-semibold text-white">
                      Couverture & prix recommandé
                    </h3>
                  </div>
                  {remainingDaily !== null && (
                    <p className="mt-1 text-xs text-gray-500">
                      Quota images :{" "}
                      <span
                        className={
                          remainingDaily === 0 ? "text-red-400" : "text-gray-300"
                        }
                      >
                        {remainingDaily} restantes aujourd&apos;hui
                      </span>
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCover(true)}
                    className="btn-ghost gap-2"
                  >
                    <Palette className="h-4 w-4" />
                    Éditeur de couverture
                  </button>
                  <button
                    type="button"
                    onClick={generatePackage}
                    disabled={packaging}
                    className="btn-ghost gap-2"
                  >
                    {packaging ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    {draft.package ? "Régénérer le texte" : "Générer le texte"}
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <ImageUploadZone
                  compact
                  label="Importer une couverture"
                  onUploaded={(url) => setCoverUrl(url)}
                />
              </div>

              {coverUrl && (
                <div className="mt-4 flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverUrl}
                    alt="Couverture"
                    className="h-32 w-auto rounded-xl border border-white/10 shadow-glow"
                  />
                  <div className="text-xs text-gray-400">
                    <p className="flex items-center gap-1.5 text-emerald">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Couverture prête
                    </p>
                    <p className="mt-1">
                      Elle sera attachée au produit lors de la publication.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowCover(true)}
                      className="mt-2 text-brand-pink hover:underline"
                    >
                      Modifier
                    </button>
                  </div>
                </div>
              )}

              {draft.package && (
                <div className="mt-4 space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xs text-gray-500">Prix recommandé</span>
                    <input
                      type="number"
                      value={draft.package.recommendedPrice}
                      onChange={(e) =>
                        patchDraft((d) =>
                          d.package
                            ? { ...d, package: { ...d.package, recommendedPrice: Number(e.target.value) || 0 } }
                            : d
                        )
                      }
                      className="input-field w-40 font-mono"
                    />
                    <span className="font-mono text-emerald">
                      {fcfa(draft.package.recommendedPrice)}
                    </span>
                  </div>

                  {draft.package.description && (
                    <div>
                      <p className="text-xs text-gray-500">Description de vente</p>
                      <p className="mt-1 whitespace-pre-line rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-gray-300">
                        {draft.package.description}
                      </p>
                    </div>
                  )}

                  {draft.package.coverPrompt && (
                    <div>
                      <p className="text-xs text-gray-500">
                        Visuel principal — prompt
                      </p>
                      <p className="mt-1 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 font-mono text-xs text-gray-400">
                        {draft.package.coverPrompt}
                      </p>
                      {renderImageGen("cover", draft.package.coverPrompt)}
                    </div>
                  )}

                  {draft.package.concepts.length > 0 && (
                    <div>
                      <p className="text-xs text-gray-500">
                        Concepts de couverture
                      </p>
                      <ul className="mt-1 space-y-3">
                        {draft.package.concepts.map((c, i) => (
                          <li
                            key={i}
                            className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3"
                          >
                            <p className="text-sm text-gray-300">{c}</p>
                            {renderImageGen(`concept-${i}`, c)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Publication */}
            <div className="card-panel mt-6">
              <div className="flex items-center gap-2">
                <Upload className="h-4 w-4 text-emerald" />
                <h3 className="text-sm font-semibold text-white">
                  Publier vers Mes Produits
                </h3>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                Crée une fiche produit CartFlow (titre, prix recommandé,
                description) prête à optimiser et à reporter sur Chariow.
              </p>

              {error && (
                <p className="mt-3 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-400">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </p>
              )}

              {publishedId ? (
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-emerald/20 bg-emerald/5 px-4 py-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald" />
                  <span className="text-sm text-emerald">
                    Produit publié dans votre catalogue !
                  </span>
                  <Link
                    href={produitsUrl(publishedId)}
                    className="btn-ghost gap-2"
                  >
                    <FolderOpen className="h-4 w-4" />
                    Voir le produit
                  </Link>
                  <Link
                    href={studioUrl(publishedId, "Lancement de produit")}
                    className="btn-primary gap-2"
                  >
                    <Megaphone className="h-4 w-4" />
                    Lancer une campagne
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={publishToCatalog}
                  disabled={publishing || !draft.title}
                  className="btn-primary mt-4 gap-2"
                >
                  {publishing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  Publier vers Mes Produits
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PANNEAU DE RÉDACTION */}
      <AnimatePresence>
        {target && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setTarget(null)}
            />
            <motion.aside
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col overflow-hidden border-l border-white/10 bg-abyss/95 backdrop-blur-2xl"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
            >
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-pink/15 blur-3xl" />
                <div className="absolute -left-20 bottom-1/4 h-64 w-64 rounded-full bg-brand-purple/15 blur-3xl" />
              </div>

              <div className="relative z-10 flex items-start justify-between gap-3 border-b border-white/10 px-6 py-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-brand-pink">
                    Rédaction IA
                  </p>
                  <h3 className="mt-0.5 font-semibold text-white">{target.label}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setTarget(null)}
                  className="rounded-xl p-2 text-gray-400 transition-colors hover:bg-white/5 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="relative z-10 flex-1 overflow-y-auto p-6">
                {expandLoading ? (
                  <div className="flex flex-col items-center justify-center py-20 text-center">
                    <Loader2 className="h-7 w-7 animate-spin text-brand-pink" />
                    <p className="mt-4 text-sm text-gray-400">
                      Votre copilote rédige cette section…
                    </p>
                  </div>
                ) : expandError ? (
                  <p className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {expandError}
                  </p>
                ) : (
                  <div className="ai-markdown text-sm leading-relaxed text-gray-200">
                    <ReactMarkdown>{expandContent}</ReactMarkdown>
                  </div>
                )}
              </div>

              {expandContent && !expandLoading && (
                <div className="relative z-10 flex items-center justify-end gap-2 border-t border-white/10 px-6 py-4">
                  <button type="button" onClick={regenerateExpand} className="btn-ghost gap-2">
                    <RotateCcw className="h-4 w-4" />
                    Régénérer
                  </button>
                  <button type="button" onClick={copyExpand} className="btn-primary gap-2">
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? "Copié" : "Copier"}
                  </button>
                </div>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ÉDITEUR DE COUVERTURE */}
      <AnimatePresence>
        {showCover && draft && (
          <CoverEditor
            defaultTitle={draft.title}
            defaultSubtitle={draft.tagline}
            defaultBadge={
              { ebook: "E-BOOK", formation: "FORMATION", template: "TEMPLATE", logiciel: "PRODUIT" }[
                draft.product_type
              ]
            }
            defaultImageUrl={coverEditorImage}
            onApply={(url) => setCoverUrl(url)}
            onClose={() => {
              setShowCover(false);
              setCoverEditorImage(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
