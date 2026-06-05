"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import {
  Rocket,
  Loader2,
  Copy,
  Check,
  Bookmark,
  Mail,
  Share2,
  Smartphone,
  Newspaper,
  Video,
  Zap,
  LayoutTemplate,
  HelpCircle,
  CalendarDays,
  MessageSquare,
  Target,
  Palette,
  Image as ImageIcon,
  Package,
} from "lucide-react";
import { ImageGenerator } from "@/components/creation/ImageGenerator";
import { StudioFlowBar } from "@/components/shared/StudioFlowBar";
import { produitsUrl } from "@/lib/navigation/studio-links";

interface ProductOption {
  id: string;
  title: string;
}

interface CampaignEmail {
  subject: string;
  body: string;
}
interface CampaignLanding {
  headline: string;
  subheadline: string;
  bullets: string[];
  cta: string;
}
interface CampaignObjection {
  question: string;
  answer: string;
}
interface CampaignCalendarItem {
  day: string;
  channel: string;
  action: string;
}
interface CampaignKit {
  emails: CampaignEmail[];
  social_posts: string[];
  whatsapp_broadcast: string;
  facebook_ad: string;
  tiktok_script: string;
  sms: string;
  hooks: string[];
  landing: CampaignLanding | null;
  objections: CampaignObjection[];
  calendar: CampaignCalendarItem[];
}

const OBJECTIVES = [
  "Lancement de produit",
  "Promo flash / déstockage",
  "Réactivation d'audience",
  "Notoriété / acquisition",
];

const TONES = [
  "Direct & urgent",
  "Storytelling",
  "Preuve sociale",
  "Premium / aspirationnel",
  "Pédagogique / valeur",
];

const CHANNELS: { id: keyof CampaignKit; label: string }[] = [
  { id: "hooks", label: "Accroches" },
  { id: "emails", label: "Séquence email" },
  { id: "social_posts", label: "Posts réseaux" },
  { id: "whatsapp_broadcast", label: "WhatsApp" },
  { id: "facebook_ad", label: "Pub Facebook" },
  { id: "tiktok_script", label: "Script TikTok" },
  { id: "sms", label: "SMS" },
  { id: "landing", label: "Page de vente" },
  { id: "objections", label: "Objections" },
  { id: "calendar", label: "Calendrier 7j" },
];

const DEFAULT_CHANNELS: (keyof CampaignKit)[] = [
  "hooks",
  "emails",
  "social_posts",
  "whatsapp_broadcast",
  "facebook_ad",
  "tiktok_script",
];

function kitToMarkdown(kit: CampaignKit): string {
  const parts: string[] = [];
  if (kit.hooks.length)
    parts.push(`## Accroches\n\n${kit.hooks.map((h) => `- ${h}`).join("\n")}`);
  if (kit.emails.length)
    parts.push(
      `## Séquence email\n\n${kit.emails
        .map((e, i) => `### Email ${i + 1} — ${e.subject}\n\n${e.body}`)
        .join("\n\n")}`
    );
  if (kit.social_posts.length)
    parts.push(
      `## Posts réseaux\n\n${kit.social_posts
        .map((p, i) => `**Post ${i + 1}**\n${p}`)
        .join("\n\n")}`
    );
  if (kit.whatsapp_broadcast)
    parts.push(`## Broadcast WhatsApp\n\n${kit.whatsapp_broadcast}`);
  if (kit.facebook_ad) parts.push(`## Publicité Facebook\n\n${kit.facebook_ad}`);
  if (kit.tiktok_script) parts.push(`## Script TikTok\n\n${kit.tiktok_script}`);
  if (kit.sms) parts.push(`## SMS\n\n${kit.sms}`);
  if (kit.landing)
    parts.push(
      `## Page de vente\n\n**${kit.landing.headline}**\n\n${
        kit.landing.subheadline
      }\n\n${kit.landing.bullets.map((b) => `- ${b}`).join("\n")}\n\nCTA : ${
        kit.landing.cta
      }`
    );
  if (kit.objections.length)
    parts.push(
      `## Objections\n\n${kit.objections
        .map((o) => `**${o.question}**\n${o.answer}`)
        .join("\n\n")}`
    );
  if (kit.calendar.length)
    parts.push(
      `## Calendrier 7 jours\n\n${kit.calendar
        .map((c) => `- **${c.day}** (${c.channel}) — ${c.action}`)
        .join("\n")}`
    );
  return parts.join("\n\n");
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          /* noop */
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-gray-400 transition-colors hover:bg-white/5 hover:text-emerald"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
      {copied ? "Copié" : "Copier"}
    </button>
  );
}

function Section({
  icon,
  title,
  text,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  text?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border-subtle bg-white/5">
      <div className="flex items-center justify-between border-b border-border-subtle px-4 py-2.5">
        <span className="inline-flex items-center gap-2 text-sm font-medium text-gray-200">
          {icon}
          {title}
        </span>
        {text !== undefined && <CopyButton text={text} />}
      </div>
      <div className="max-h-80 overflow-y-auto px-4 py-3">
        {children ?? (
          <div className="ai-markdown text-sm leading-relaxed text-gray-200">
            <ReactMarkdown>{text ?? ""}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}

export function StudioClient({ products }: { products: ProductOption[] }) {
  const searchParams = useSearchParams();
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [objective, setObjective] = useState(OBJECTIVES[0]);
  const [tone, setTone] = useState(TONES[0]);
  const [channels, setChannels] = useState<(keyof CampaignKit)[]>(
    DEFAULT_CHANNELS
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [kit, setKit] = useState<CampaignKit | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const id = searchParams.get("productId");
    if (id && products.some((p) => p.id === id)) {
      setProductId(id);
    }
    const obj = searchParams.get("objective");
    if (obj && OBJECTIVES.includes(obj)) {
      setObjective(obj);
    }
  }, [searchParams, products]);

  function toggleChannel(id: keyof CampaignKit) {
    setChannels((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  }

  async function generate() {
    if (!productId || channels.length === 0) return;
    setLoading(true);
    setError(null);
    setKit(null);
    setSaved(false);
    try {
      const res = await fetch("/api/ai/campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, objective, tone, channels }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Échec de la génération");
        return;
      }
      setKit(data.kit);
    } catch {
      setError("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }

  async function saveCampaign() {
    if (!kit) return;
    setSaving(true);
    try {
      const product = products.find((p) => p.id === productId);
      const res = await fetch("/api/contents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          kind: "campaign:full",
          label: `Campagne ${objective} — ${product?.title ?? "Produit"}`,
          content: kitToMarkdown(kit),
        }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      } else {
        setError("Échec de la sauvegarde");
      }
    } catch {
      setError("Erreur réseau");
    } finally {
      setSaving(false);
    }
  }

  const has = (id: keyof CampaignKit) => channels.includes(id);

  return (
    <div className="mt-6">
      <StudioFlowBar current="marketing" productId={productId || undefined} className="mb-6" />

      <div className="card-panel space-y-5">
        {/* Produit */}
        <div>
          <label className="text-sm text-gray-500">Produit à promouvoir</label>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="input-field mt-2"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>

        {/* Objectif + Ton */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="flex items-center gap-1.5 text-sm text-gray-500">
              <Target className="h-3.5 w-3.5" />
              Objectif
            </label>
            <select
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="input-field mt-2"
            >
              {OBJECTIVES.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-sm text-gray-500">
              <Palette className="h-3.5 w-3.5" />
              Ton
            </label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="input-field mt-2"
            >
              {TONES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Canaux */}
        <div>
          <label className="text-sm text-gray-500">
            Canaux à générer{" "}
            <span className="text-gray-600">({channels.length})</span>
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {CHANNELS.map((c) => {
              const active = channels.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleChannel(c.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-emerald/40 bg-emerald/15 text-emerald"
                      : "border-border-subtle bg-panel text-gray-400 hover:text-gray-200"
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={generate}
          disabled={loading || !productId || channels.length === 0}
          className="btn-primary w-full justify-center gap-2 sm:w-auto"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Génération…
            </>
          ) : (
            <>
              <Rocket className="h-4 w-4" />
              Générer la campagne
            </>
          )}
        </button>
      </div>

      {/* Visuel de campagne */}
      <div className="card-panel mt-6">
        <div className="flex items-center gap-2">
          <ImageIcon className="h-4 w-4 text-brand-pink" />
          <h3 className="text-sm font-semibold text-white">
            Visuel de campagne
          </h3>
        </div>
        <p className="mt-1 mb-3 text-xs text-gray-500">
          Générez une image publicitaire pour vos posts et pubs. Modifiez le
          prompt si besoin.
        </p>
        <ImageGenerator
          ratio="1:1"
          initialPrompt={`Visuel publicitaire pour "${
            products.find((p) => p.id === productId)?.title ?? "produit"
          }", style ${tone.toLowerCase()}, objectif ${objective.toLowerCase()}, sans texte, photoréaliste`}
        />
      </div>

      {error && (
        <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </p>
      )}

      {loading && (
        <div className="mt-6 flex items-center gap-3 rounded-lg border border-gold/20 bg-gold/5 px-4 py-3">
          <Loader2 className="h-4 w-4 animate-spin text-gold" />
          <span className="text-sm text-gold">
            Votre directeur marketing IA prépare la campagne…
          </span>
        </div>
      )}

      {kit && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={produitsUrl(productId)}
              className="btn-ghost gap-2 text-xs"
            >
              <Package className="h-3.5 w-3.5" />
              Retour à la fiche produit
            </Link>
            <button
              type="button"
              onClick={saveCampaign}
              disabled={saving}
              className="btn-ghost gap-2"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : saved ? (
                <Check className="h-4 w-4 text-emerald" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
              {saved ? "Campagne sauvegardée" : "Sauvegarder la campagne"}
            </button>
          </div>

          {has("hooks") && kit.hooks.length > 0 && (
            <Section
              icon={<Zap className="h-4 w-4 text-emerald" />}
              title="Accroches scroll-stopping"
              text={kit.hooks.map((h, i) => `${i + 1}. ${h}`).join("\n")}
            >
              <ul className="space-y-2">
                {kit.hooks.map((h, i) => (
                  <li
                    key={i}
                    className="rounded-lg border border-border-subtle bg-panel px-3 py-2 text-sm text-gray-200"
                  >
                    {h}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {has("emails") && kit.emails.length > 0 && (
            <Section
              icon={<Mail className="h-4 w-4 text-emerald" />}
              title="Séquence email"
              text={kit.emails
                .map((e, i) => `**Email ${i + 1} — ${e.subject}**\n\n${e.body}`)
                .join("\n\n---\n\n")}
            />
          )}

          {has("social_posts") && kit.social_posts.length > 0 && (
            <Section
              icon={<Share2 className="h-4 w-4 text-emerald" />}
              title="Posts réseaux sociaux"
              text={kit.social_posts
                .map((p, i) => `**Post ${i + 1}**\n${p}`)
                .join("\n\n")}
            />
          )}

          {has("whatsapp_broadcast") && kit.whatsapp_broadcast && (
            <Section
              icon={<Smartphone className="h-4 w-4 text-emerald" />}
              title="Broadcast WhatsApp"
              text={kit.whatsapp_broadcast}
            />
          )}

          {has("facebook_ad") && kit.facebook_ad && (
            <Section
              icon={<Newspaper className="h-4 w-4 text-emerald" />}
              title="Publicité Facebook"
              text={kit.facebook_ad}
            />
          )}

          {has("tiktok_script") && kit.tiktok_script && (
            <Section
              icon={<Video className="h-4 w-4 text-emerald" />}
              title="Script TikTok"
              text={kit.tiktok_script}
            />
          )}

          {has("sms") && kit.sms && (
            <Section
              icon={<MessageSquare className="h-4 w-4 text-emerald" />}
              title="SMS promotionnel"
              text={kit.sms}
            />
          )}

          {has("landing") && kit.landing && (
            <Section
              icon={<LayoutTemplate className="h-4 w-4 text-emerald" />}
              title="Page de vente"
              text={`${kit.landing.headline}\n${kit.landing.subheadline}\n\n${kit.landing.bullets
                .map((b) => `• ${b}`)
                .join("\n")}\n\nCTA : ${kit.landing.cta}`}
            >
              <div className="space-y-3">
                <p className="text-lg font-semibold text-white">
                  {kit.landing.headline}
                </p>
                <p className="text-sm text-gray-400">
                  {kit.landing.subheadline}
                </p>
                <ul className="space-y-1.5">
                  {kit.landing.bullets.map((b, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-sm text-gray-200"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                      {b}
                    </li>
                  ))}
                </ul>
                {kit.landing.cta && (
                  <span className="inline-flex rounded-lg bg-emerald/15 px-4 py-2 text-sm font-medium text-emerald">
                    {kit.landing.cta}
                  </span>
                )}
              </div>
            </Section>
          )}

          {has("objections") && kit.objections.length > 0 && (
            <Section
              icon={<HelpCircle className="h-4 w-4 text-emerald" />}
              title="Objections & réponses"
              text={kit.objections
                .map((o) => `**${o.question}**\n${o.answer}`)
                .join("\n\n")}
            >
              <div className="space-y-2">
                {kit.objections.map((o, i) => (
                  <details
                    key={i}
                    className="rounded-lg border border-border-subtle bg-panel"
                  >
                    <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-gray-200">
                      {o.question}
                    </summary>
                    <p className="border-t border-border-subtle px-3 py-2 text-sm text-gray-400">
                      {o.answer}
                    </p>
                  </details>
                ))}
              </div>
            </Section>
          )}

          {has("calendar") && kit.calendar.length > 0 && (
            <Section
              icon={<CalendarDays className="h-4 w-4 text-emerald" />}
              title="Calendrier de publication (7 jours)"
              text={kit.calendar
                .map((c) => `${c.day} (${c.channel}) — ${c.action}`)
                .join("\n")}
            >
              <ol className="space-y-2">
                {kit.calendar.map((c, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 rounded-lg border border-border-subtle bg-panel px-3 py-2"
                  >
                    <span className="shrink-0 rounded-md bg-emerald/15 px-2 py-0.5 text-xs font-medium text-emerald">
                      {c.day}
                    </span>
                    <div className="text-sm">
                      <span className="text-gray-300">{c.channel}</span>
                      <p className="text-gray-400">{c.action}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Section>
          )}
        </div>
      )}
    </div>
  );
}
