import { completeChat, completeJson, DIRECT_OUTPUT_RULE } from "@/lib/ai/groq-client";
import { MARKET_CONTEXT } from "@/lib/ai/product-context";
import type { CreationProductType } from "@/lib/types/database";

export type { CreationProductType };

export const CREATION_TYPES: CreationProductType[] = [
  "ebook",
  "formation",
  "template",
  "logiciel",
];

export interface OutlineItem {
  title: string;
  description: string;
}

export interface OutlineSection {
  title: string;
  description: string;
  items: OutlineItem[];
}

export interface ProductOutline {
  title: string;
  tagline: string;
  sections: OutlineSection[];
}

const TYPE_GUIDE: Record<
  CreationProductType,
  { noun: string; sectionWord: string; itemWord: string; instruction: string }
> = {
  ebook: {
    noun: "e-book / guide pratique",
    sectionWord: "chapitre",
    itemWord: "sous-partie",
    instruction:
      "Génère un sommaire structuré (5 à 8 chapitres) avec des titres accrocheurs et orientés bénéfice. Chaque chapitre contient 2 à 4 sous-parties concrètes.",
  },
  formation: {
    noun: "formation vidéo en ligne",
    sectionWord: "module",
    itemWord: "leçon",
    instruction:
      "Génère une structure pédagogique par modules (4 à 7 modules). Chaque module contient 2 à 5 leçons avec une progression logique du débutant à l'avancé.",
  },
  template: {
    noun: "template (Notion, Canva, tableur…)",
    sectionWord: "section",
    itemWord: "élément",
    instruction:
      "Génère l'architecture du template (4 à 7 sections/onglets). Chaque section liste les éléments concrets à inclure (champs, vues, blocs, automatisations).",
  },
  logiciel: {
    noun: "logiciel / micro-SaaS (MVP)",
    sectionWord: "domaine fonctionnel",
    itemWord: "fonctionnalité",
    instruction:
      "Génère un périmètre de MVP (4 à 6 domaines fonctionnels). Chaque domaine liste les fonctionnalités clés à coder en priorité, formulées comme des user stories courtes.",
  },
};

function coerceText(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    for (const k of ["title", "name", "text", "value", "label"]) {
      if (typeof obj[k] === "string" && (obj[k] as string).trim()) {
        return (obj[k] as string).trim();
      }
    }
  }
  return "";
}

export async function runProductOutline(
  productType: CreationProductType,
  subject: string
): Promise<ProductOutline> {
  const guide = TYPE_GUIDE[productType];

  const system = `Tu es un architecte de produits digitaux à succès pour créateurs et e-commerçants.
${MARKET_CONTEXT}

On te donne un sujet. Tu conçois l'architecture complète d'un ${guide.noun}.
${guide.instruction}

Réponds STRICTEMENT en JSON valide selon ce schéma exact :
{
  "title": <titre commercial accrocheur du produit>,
  "tagline": <promesse de transformation en une phrase>,
  "sections": [
    {
      "title": <titre du ${guide.sectionWord}>,
      "description": <1 phrase décrivant l'objectif de ce ${guide.sectionWord}>,
      "items": [
        { "title": <titre de la ${guide.itemWord}>, "description": <1 phrase concrète> }
      ]
    }
  ]
}

Français. Concret, actionnable, vendeur. Aucun texte hors du JSON.`;

  const raw = await completeJson<{
    title?: unknown;
    tagline?: unknown;
    sections?: unknown;
  }>(system, `Sujet du produit : ${subject}`, {
    temperature: 0.6,
    maxTokens: 2600,
  });

  const sections: OutlineSection[] = Array.isArray(raw.sections)
    ? (raw.sections as unknown[])
        .filter((s): s is Record<string, unknown> => !!s && typeof s === "object")
        .map((s) => ({
          title: coerceText(s.title),
          description: coerceText(s.description),
          items: Array.isArray(s.items)
            ? (s.items as unknown[])
                .map((it) =>
                  typeof it === "string"
                    ? { title: it.trim(), description: "" }
                    : {
                        title: coerceText(
                          (it as Record<string, unknown>)?.title
                        ),
                        description: coerceText(
                          (it as Record<string, unknown>)?.description
                        ),
                      }
                )
                .filter((it) => it.title)
            : [],
        }))
        .filter((s) => s.title)
    : [];

  return {
    title: coerceText(raw.title) || subject.slice(0, 80),
    tagline: coerceText(raw.tagline),
    sections,
  };
}

const EXPAND_GUIDE: Record<CreationProductType, string> = {
  ebook: `Rédige le contenu COMPLET de ce chapitre comme dans un vrai e-book : introduction, développement structuré (sous-titres ##), exemples concrets adaptés au marché africain, et une conclusion actionnable. 400-700 mots.`,
  formation: `Rédige le SCRIPT pédagogique complet de cette leçon : objectif d'apprentissage, déroulé étape par étape (titres ##), points clés à l'écran, exemple pratique, et exercice/devoir de fin. Ton de formateur. 400-700 mots.`,
  template: `Décris en détail comment construire cette section du template : éléments précis à créer, structure/champs, exemples de contenu pré-rempli, et astuces d'utilisation. Format actionnable avec listes.`,
  logiciel: `Rédige la spécification technique de cette fonctionnalité : user story, critères d'acceptation (liste), modèle de données impliqué, étapes d'implémentation, et points d'attention. Concis et exploitable par un dev.`,
};

export interface ProductPackage {
  coverPrompt: string;
  concepts: string[];
  recommendedPrice: number;
  description: string;
}

export async function runProductPackage(params: {
  productType: CreationProductType;
  subject: string;
  title: string;
  outlineSummary: string;
}): Promise<ProductPackage> {
  const guide = TYPE_GUIDE[params.productType];

  const system = `Tu es directeur artistique ET stratège pricing pour produits digitaux.
${MARKET_CONTEXT}

On te donne un ${guide.noun} à packager pour la vente.

Réponds STRICTEMENT en JSON valide selon ce schéma exact :
{
  "coverPrompt": <prompt Midjourney v6 EN ANGLAIS pour la couverture/visuel produit : sujet, style, éclairage, --ar 4:5, 8k>,
  "concepts": [<3 concepts de couverture distincts décrits en français (1 phrase chacun)>],
  "recommendedPrice": <prix de vente recommandé en FCFA, ENTIER réaliste pour l'Afrique de l'Ouest (ex: 5000, 15000, 25000)>,
  "description": <description de vente prête à publier sur Chariow : accroche + bénéfices + ce qui est inclus + CTA. 4-6 phrases, en français>
}

Aucun texte hors du JSON.`;

  const user = `Produit : "${params.title}" (${guide.noun}).
Sujet : ${params.subject}.
Plan : ${params.outlineSummary}`;

  const raw = await completeJson<{
    coverPrompt?: unknown;
    concepts?: unknown;
    recommendedPrice?: unknown;
    description?: unknown;
  }>(system, user, { temperature: 0.6, maxTokens: 1400 });

  const concepts = Array.isArray(raw.concepts)
    ? (raw.concepts as unknown[])
        .map((c) => coerceText(c) || (typeof c === "string" ? c.trim() : ""))
        .filter(Boolean)
        .slice(0, 3)
    : [];

  const price = Math.max(0, Math.round(Number(raw.recommendedPrice) || 0));

  return {
    coverPrompt: coerceText(raw.coverPrompt),
    concepts,
    recommendedPrice: price,
    description: coerceText(raw.description),
  };
}

export async function runSectionExpansion(params: {
  productType: CreationProductType;
  subject: string;
  productTitle: string;
  sectionTitle: string;
  itemTitle?: string;
}): Promise<string> {
  const { productType, subject, productTitle, sectionTitle, itemTitle } = params;
  const guide = TYPE_GUIDE[productType];

  const system = `${DIRECT_OUTPUT_RULE}
Tu es un expert création de contenu / pédagogie / produit pour le marché africain francophone.
${EXPAND_GUIDE[productType]}
Réponds en français, en Markdown propre (titres ##, listes, gras).`;

  const target = itemTitle
    ? `${guide.itemWord} : "${itemTitle}" (dans le ${guide.sectionWord} "${sectionTitle}")`
    : `${guide.sectionWord} : "${sectionTitle}"`;

  const userPrompt = `Produit : "${productTitle}" — ${guide.noun}.
Sujet global : ${subject}.

Rédige le contenu pour ${target}.`;

  return completeChat(system, userPrompt, {
    temperature: 0.72,
    maxTokens: 1500,
  });
}
