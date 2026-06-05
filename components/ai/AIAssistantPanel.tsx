"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { studioUrl } from "@/lib/navigation/studio-links";
import ReactMarkdown from "react-markdown";
import {
  Sparkles,
  MessageCircle,
  BarChart3,
  ShieldCheck,
  ImageIcon,
  Copy,
  Check,
  Megaphone,
  Smartphone,
  TrendingUp,
  DollarSign,
  HeartHandshake,
  Wand2,
  MessagesSquare,
  Newspaper,
  Video,
  Gift,
  Bookmark,
  BookMarked,
  Trash2,
  Loader2,
  FileText,
  HelpCircle,
  Send,
  ArrowUpRight,
  ShoppingCart,
  Layers,
} from "lucide-react";
import type { SkillId, SkillAction } from "@/lib/ai/types";
import type { GeneratedContent } from "@/lib/types/database";
import { CopilotChat } from "@/components/ai/CopilotChat";
import { ImageGenerator } from "@/components/creation/ImageGenerator";

interface AiActionConfig {
  skill: SkillId;
  action: SkillAction;
  label: string;
  icon: React.ReactNode;
  tab: "generate" | "optimize" | "rescue" | "visual";
}

const AI_ACTIONS: AiActionConfig[] = [
  {
    skill: "content",
    action: "twitter_thread",
    label: "Thread X",
    icon: <Megaphone className="h-4 w-4" />,
    tab: "generate",
  },
  {
    skill: "content",
    action: "whatsapp_followup",
    label: "WhatsApp",
    icon: <Smartphone className="h-4 w-4" />,
    tab: "generate",
  },
  {
    skill: "content",
    action: "facebook_ad",
    label: "Pub Facebook",
    icon: <Newspaper className="h-4 w-4" />,
    tab: "generate",
  },
  {
    skill: "content",
    action: "tiktok_script",
    label: "Script TikTok",
    icon: <Video className="h-4 w-4" />,
    tab: "generate",
  },
  {
    skill: "content",
    action: "sales_argument",
    label: "Argumentaire",
    icon: <FileText className="h-4 w-4" />,
    tab: "generate",
  },
  {
    skill: "content",
    action: "faq",
    label: "FAQ produit",
    icon: <HelpCircle className="h-4 w-4" />,
    tab: "generate",
  },
  {
    skill: "content",
    action: "welcome_email",
    label: "Email bienvenue",
    icon: <Send className="h-4 w-4" />,
    tab: "generate",
  },
  {
    skill: "conversion",
    action: "bundle_offer",
    label: "Offre irrésistible",
    icon: <Gift className="h-4 w-4" />,
    tab: "optimize",
  },
  {
    skill: "conversion",
    action: "upsell_offer",
    label: "Upsell",
    icon: <ArrowUpRight className="h-4 w-4" />,
    tab: "optimize",
  },
  {
    skill: "conversion",
    action: "copy_audit",
    label: "Auditer",
    icon: <BarChart3 className="h-4 w-4" />,
    tab: "optimize",
  },
  {
    skill: "conversion",
    action: "pricing_strategy",
    label: "Prix",
    icon: <DollarSign className="h-4 w-4" />,
    tab: "optimize",
  },
  {
    skill: "retention",
    action: "failed_payment_message",
    label: "Sauver vente",
    icon: <HeartHandshake className="h-4 w-4" />,
    tab: "rescue",
  },
  {
    skill: "retention",
    action: "abandoned_cart",
    label: "Panier abandonné",
    icon: <ShoppingCart className="h-4 w-4" />,
    tab: "rescue",
  },
  {
    skill: "visual",
    action: "midjourney_prompt",
    label: "Visuel MJ",
    icon: <Wand2 className="h-4 w-4" />,
    tab: "visual",
  },
  {
    skill: "visual",
    action: "ad_concepts",
    label: "Concepts pub",
    icon: <Layers className="h-4 w-4" />,
    tab: "visual",
  },
];

const SKILL_TABS = [
  { id: "generate" as const, label: "Vente", icon: Sparkles },
  { id: "optimize" as const, label: "Conversion", icon: TrendingUp },
  { id: "rescue" as const, label: "Mobile Money", icon: ShieldCheck },
  { id: "visual" as const, label: "Visuel", icon: ImageIcon },
];

type PanelMode = "actions" | "copilot" | "library";

export function AIAssistantPanel({ productId }: { productId: string }) {
  const router = useRouter();
  const [panelMode, setPanelMode] = useState<PanelMode>("actions");
  const [activeTab, setActiveTab] =
    useState<(typeof SKILL_TABS)[number]["id"]>("generate");
  const [loading, setLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [lastConfig, setLastConfig] = useState<AiActionConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  const [contents, setContents] = useState<GeneratedContent[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);

  const visibleActions = AI_ACTIONS.filter((a) => a.tab === activeTab);

  const loadContents = useCallback(async () => {
    setLibraryLoading(true);
    try {
      const res = await fetch(`/api/contents?productId=${productId}`);
      const data = await res.json();
      if (res.ok) setContents(data.contents ?? []);
    } catch {
      /* silencieux */
    } finally {
      setLibraryLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    if (panelMode === "library") loadContents();
  }, [panelMode, loadContents]);

  async function runAction(config: AiActionConfig) {
    setLoading(true);
    setLoadingLabel(config.label);
    setError(null);
    setResult(null);
    setLastConfig(config);
    setCopied(false);
    setSavedFlag(false);
    try {
      const res = await fetch(`/api/ai/${config.skill}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          action: config.action,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Échec de la génération");
        return;
      }

      setResult(data.content);
    } catch {
      setError("Erreur réseau. Vérifiez votre connexion.");
    } finally {
      setLoading(false);
      setLoadingLabel(null);
    }
  }

  async function copyResult() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Impossible de copier dans le presse-papier");
    }
  }

  async function saveResult() {
    if (!result || !lastConfig) return;
    setSaving(true);
    try {
      const res = await fetch("/api/contents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          kind: `${lastConfig.skill}:${lastConfig.action}`,
          label: lastConfig.label,
          content: result,
        }),
      });
      if (res.ok) {
        setSavedFlag(true);
        setTimeout(() => setSavedFlag(false), 2500);
      } else {
        setError("Échec de la sauvegarde");
      }
    } catch {
      setError("Erreur réseau");
    } finally {
      setSaving(false);
    }
  }

  async function applyAsProductImage(dataUrl: string) {
    const res = await fetch(`/api/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_url: dataUrl }),
    });
    if (res.ok) router.refresh();
    else throw new Error("Impossible de définir le visuel produit");
  }

  async function deleteContent(id: string) {
    try {
      await fetch(`/api/contents?id=${id}`, { method: "DELETE" });
      setContents((prev) => prev.filter((c) => c.id !== id));
    } catch {
      /* silencieux */
    }
  }

  return (
    <div className="rounded-2xl border border-emerald/15 bg-[#0d0d0d] p-5 shadow-glow-emerald">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald/15">
          <Sparkles className="h-4 w-4 text-emerald" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-white">Cerveau IA CartFlow</p>
          <p className="text-xs text-gray-500">Groq · Skills + Copilote</p>
        </div>
        <Link
          href={studioUrl(productId)}
          className="btn-primary shrink-0 gap-1.5 px-3 py-1.5 text-xs"
        >
          <Megaphone className="h-3.5 w-3.5" />
          Campagne complète
        </Link>
      </div>

      {/* Mode: Actions | Copilote | Mes contenus */}
      <div className="mt-5 grid grid-cols-3 gap-1 rounded-xl border border-border-subtle bg-abyss/80 p-1">
        <button
          type="button"
          onClick={() => setPanelMode("actions")}
          className={`rounded-lg py-2.5 text-xs font-medium transition-colors ${
            panelMode === "actions"
              ? "bg-emerald/15 text-emerald"
              : "text-gray-500 hover:text-gray-300"
          }`}
        >
          Actions
        </button>
        <button
          type="button"
          onClick={() => setPanelMode("copilot")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-medium transition-colors ${
            panelMode === "copilot"
              ? "bg-emerald/15 text-emerald"
              : "text-gray-500 hover:text-gray-300"
          }`}
        >
          <MessagesSquare className="h-3.5 w-3.5" />
          Copilote
        </button>
        <button
          type="button"
          onClick={() => setPanelMode("library")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-medium transition-colors ${
            panelMode === "library"
              ? "bg-emerald/15 text-emerald"
              : "text-gray-500 hover:text-gray-300"
          }`}
        >
          <BookMarked className="h-3.5 w-3.5" />
          Contenus
        </button>
      </div>

      {panelMode === "copilot" ? (
        <div className="mt-5">
          <CopilotChat productId={productId} />
        </div>
      ) : panelMode === "library" ? (
        <div className="mt-5 space-y-2">
          {libraryLoading ? (
            <p className="flex items-center gap-2 py-6 text-sm text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Chargement…
            </p>
          ) : contents.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-600">
              Aucun contenu sauvegardé. Générez puis cliquez sur « Sauvegarder ».
            </p>
          ) : (
            contents.map((c) => (
              <details
                key={c.id}
                className="overflow-hidden rounded-xl border border-border-subtle bg-white/5"
              >
                <summary className="flex cursor-pointer items-center justify-between px-4 py-2.5 text-sm text-gray-300">
                  <span className="font-medium">{c.label}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      deleteContent(c.id);
                    }}
                    className="rounded p-1 text-gray-500 hover:bg-white/5 hover:text-red-400"
                    aria-label="Supprimer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </summary>
                <div className="ai-markdown max-h-60 overflow-y-auto border-t border-border-subtle px-4 py-3 text-sm leading-relaxed text-gray-200">
                  <ReactMarkdown>{c.content}</ReactMarkdown>
                </div>
              </details>
            ))
          )}
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-4 gap-1 rounded-xl border border-border-subtle bg-abyss/80 p-1">
            {SKILL_TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center gap-1 rounded-lg px-2 py-2.5 text-xs transition-colors ${
                  activeTab === id
                    ? "bg-emerald/15 text-emerald"
                    : "text-gray-500 hover:text-gray-300"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {visibleActions.map((config) => (
              <button
                key={`${config.skill}-${config.action}`}
                type="button"
                disabled={loading}
                onClick={() => runAction(config)}
                className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-panel px-3 py-2 text-xs font-medium text-gray-300 transition-all hover:border-emerald/40 hover:text-emerald disabled:opacity-50"
              >
                {config.icon}
                {config.label}
              </button>
            ))}
          </div>

          {loading && (
            <div className="mt-5 flex items-center gap-3 rounded-lg border border-gold/20 bg-gold/5 px-4 py-3">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
              </span>
              <span className="text-sm text-gold">
                L&apos;IA analyse vos données
                {loadingLabel ? ` — ${loadingLabel}…` : "…"}
              </span>
            </div>
          )}

          {error && !loading && (
            <p className="mt-4 rounded-lg border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-gold">
              {error}
            </p>
          )}

          {result && !loading && (
            <div className="mt-5 overflow-hidden rounded-xl border border-border-subtle bg-white/5">
              <div className="flex items-center justify-between border-b border-border-subtle px-4 py-2.5">
                <span className="text-xs text-gray-500">Résultat IA</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={saveResult}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-gray-400 transition-colors hover:bg-white/5 hover:text-emerald disabled:opacity-50"
                  >
                    {saving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : savedFlag ? (
                      <Check className="h-3.5 w-3.5 text-emerald" />
                    ) : (
                      <Bookmark className="h-3.5 w-3.5" />
                    )}
                    {savedFlag ? "Sauvegardé" : "Sauvegarder"}
                  </button>
                  <button
                    type="button"
                    onClick={copyResult}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-gray-400 transition-colors hover:bg-white/5 hover:text-emerald"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald" />
                        Copié !
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copier
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="ai-markdown max-h-72 overflow-y-auto px-4 py-4 text-sm leading-relaxed text-gray-200">
                <ReactMarkdown>{result}</ReactMarkdown>
              </div>

              {lastConfig?.skill === "visual" && result && (
                <div className="border-t border-border-subtle px-4 py-3">
                  <ImageGenerator
                    initialPrompt={result}
                    ratio="1:1"
                    editablePrompt={false}
                    onApply={applyAsProductImage}
                    applyLabel="Définir comme visuel produit"
                  />
                </div>
              )}
            </div>
          )}

          {!result && !loading && !error && (
            <p className="mt-4 flex items-center gap-2 text-xs text-gray-600">
              <MessageCircle className="h-3.5 w-3.5" />
              Choisissez une action ou passez au Copilote pour affiner.
            </p>
          )}
        </>
      )}
    </div>
  );
}
