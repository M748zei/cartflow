import { completeJson } from "@/lib/ai/groq-client";
import { formatProductBlock, MARKET_CONTEXT } from "@/lib/ai/product-context";
import type { ProductContext } from "@/lib/ai/types";

export interface CampaignEmail {
  subject: string;
  body: string;
}

export interface CampaignLanding {
  headline: string;
  subheadline: string;
  bullets: string[];
  cta: string;
}

export interface CampaignObjection {
  question: string;
  answer: string;
}

export interface CampaignCalendarItem {
  day: string;
  channel: string;
  action: string;
}

export interface CampaignKit {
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

export type CampaignChannel = keyof CampaignKit;

export const CAMPAIGN_CHANNELS: CampaignChannel[] = [
  "hooks",
  "emails",
  "social_posts",
  "whatsapp_broadcast",
  "facebook_ad",
  "tiktok_script",
  "sms",
  "landing",
  "objections",
  "calendar",
];

export interface CampaignOptions {
  objective?: string;
  tone?: string;
  channels?: string[];
}

const SCHEMA_SNIPPETS: Record<CampaignChannel, string> = {
  hooks: `"hooks": [<5 accroches courtes "scroll-stopping", variées (curiosité, peur de rater, bénéfice, question, choc)>]`,
  emails: `"emails": [ { "subject": <objet accrocheur>, "body": <email court et persuasif> } x3 (séquence : teasing, valeur, urgence) ]`,
  social_posts: `"social_posts": [<5 posts réseaux sociaux variés, courts, avec hooks et émojis pertinents>]`,
  whatsapp_broadcast: `"whatsapp_broadcast": <message broadcast WhatsApp percutant, max 6 lignes, CTA clair>`,
  facebook_ad: `"facebook_ad": <texte d'annonce Facebook/Instagram : accroche + corps + CTA>`,
  tiktok_script: `"tiktok_script": <script vidéo TikTok 20-30s : hook, déroulé, CTA, avec timestamps>`,
  sms: `"sms": <SMS promotionnel de 160 caractères max, accroche + lien/CTA>`,
  landing: `"landing": { "headline": <titre principal de page de vente>, "subheadline": <sous-titre/promesse>, "bullets": [<3 à 5 bénéfices clés>], "cta": <texte du bouton d'action> }`,
  objections: `"objections": [ { "question": <objection client fréquente>, "answer": <réponse rassurante> } x3 ]`,
  calendar: `"calendar": [ { "day": <ex: "Jour 1">, "channel": <ex: "WhatsApp">, "action": <quoi publier/envoyer> } x7 (plan sur 7 jours) ]`,
};

function buildSystem(channels: CampaignChannel[], opts: CampaignOptions): string {
  const objective = opts.objective?.trim() || "Lancement du produit";
  const tone = opts.tone?.trim() || "Direct et orienté résultats";
  const schema = channels.map((c) => `  ${SCHEMA_SNIPPETS[c]}`).join(",\n");

  return `Tu es un Directeur Marketing senior. Tu produis un kit marketing cohérent pour un produit numérique.
${MARKET_CONTEXT}

Objectif de la campagne : ${objective}.
Ton à adopter : ${tone}.

Réponds STRICTEMENT en JSON valide. Inclus UNIQUEMENT ces clés, selon ce schéma exact :
{
${schema}
}

Cohérence : même promesse centrale partout, adaptée à l'objectif et au ton demandés. Français. Aucun texte hors du JSON.`;
}

/**
 * Coerce une valeur IA (string OU objet structuré) en texte propre.
 * Le modèle renvoie parfois un post/script comme objet
 * ({ content }, { platform, text }, { hook, body, cta }…) qui se
 * sérialiserait en "[object Object]". On récupère le texte réel.
 */
function coerceText(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map(coerceText).filter(Boolean).join("\n");
  }
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const primary = [
      "content",
      "text",
      "post",
      "caption",
      "message",
      "body",
      "script",
      "value",
    ];
    for (const k of primary) {
      if (typeof obj[k] === "string" && (obj[k] as string).trim()) {
        return (obj[k] as string).trim();
      }
    }
    // Objet structuré (ex: { hook, body, cta }) → on concatène le texte
    const lines = Object.entries(obj)
      .filter(([k]) => k !== "platform" && k !== "channel" && k !== "type")
      .map(([, v]) => coerceText(v))
      .filter(Boolean);
    return lines.join("\n");
  }
  return "";
}

function asStringArray(val: unknown, max: number): string[] {
  return Array.isArray(val)
    ? val.map(coerceText).map((s) => s.trim()).filter(Boolean).slice(0, max)
    : [];
}

export async function runCampaignGenerator(
  product: ProductContext,
  options: CampaignOptions = {}
): Promise<CampaignKit> {
  const requested = (options.channels ?? []).filter((c): c is CampaignChannel =>
    (CAMPAIGN_CHANNELS as string[]).includes(c)
  );
  const channels: CampaignChannel[] =
    requested.length > 0
      ? requested
      : ["hooks", "emails", "social_posts", "whatsapp_broadcast", "facebook_ad", "tiktok_script"];

  const raw = await completeJson<Record<string, unknown>>(
    buildSystem(channels, options),
    formatProductBlock(product),
    { temperature: 0.78, maxTokens: 3200 }
  );

  const emails: CampaignEmail[] = Array.isArray(raw.emails)
    ? (raw.emails as unknown[])
        .filter((e): e is Record<string, unknown> => !!e && typeof e === "object")
        .map((e) => ({
          subject: coerceText(e.subject),
          body: coerceText(e.body),
        }))
        .filter((e) => e.subject || e.body)
    : [];

  const landingRaw = raw.landing as Record<string, unknown> | undefined;
  const landing: CampaignLanding | null =
    landingRaw && typeof landingRaw === "object"
      ? {
          headline: coerceText(landingRaw.headline),
          subheadline: coerceText(landingRaw.subheadline),
          bullets: asStringArray(landingRaw.bullets, 6),
          cta: coerceText(landingRaw.cta),
        }
      : null;

  const objections: CampaignObjection[] = Array.isArray(raw.objections)
    ? (raw.objections as unknown[])
        .filter((o): o is Record<string, unknown> => !!o && typeof o === "object")
        .map((o) => ({
          question: coerceText(o.question),
          answer: coerceText(o.answer),
        }))
        .filter((o) => o.question || o.answer)
        .slice(0, 5)
    : [];

  const calendar: CampaignCalendarItem[] = Array.isArray(raw.calendar)
    ? (raw.calendar as unknown[])
        .filter((c): c is Record<string, unknown> => !!c && typeof c === "object")
        .map((c) => ({
          day: coerceText(c.day),
          channel: coerceText(c.channel),
          action: coerceText(c.action),
        }))
        .filter((c) => c.day || c.action)
        .slice(0, 7)
    : [];

  return {
    emails,
    social_posts: asStringArray(raw.social_posts, 6),
    whatsapp_broadcast: coerceText(raw.whatsapp_broadcast),
    facebook_ad: coerceText(raw.facebook_ad),
    tiktok_script: coerceText(raw.tiktok_script),
    sms: coerceText(raw.sms),
    hooks: asStringArray(raw.hooks, 6),
    landing,
    objections,
    calendar,
  };
}
