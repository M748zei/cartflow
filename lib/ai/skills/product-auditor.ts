import { completeJson } from "@/lib/ai/groq-client";
import { formatProductBlock, MARKET_CONTEXT } from "@/lib/ai/product-context";
import type { ProductContext } from "@/lib/ai/types";
import type { AuditSubscores, AuditRewrite } from "@/lib/types/database";

export interface ProductAuditResult {
  score: number;
  subscores: AuditSubscores;
  potentialScore: number;
  critiques: string[];
  suggestions: string[];
  rewrite: AuditRewrite;
}

const AUDIT_SYSTEM = `Tu es un Directeur Marketing senior spécialisé en optimisation de conversion (CRO) pour produits numériques.
${MARKET_CONTEXT}

Analyse la fiche produit fournie et évalue rigoureusement sa capacité à transformer un visiteur en acheteur.

Réponds STRICTEMENT en JSON valide selon ce schéma exact :
{
  "score": <entier 0-100, qualité actuelle perçue pour la conversion>,
  "subscores": {
    "clarity": <0-100, clarté du titre et de la proposition de valeur>,
    "desirability": <0-100, désir/bénéfices émotionnels suscités>,
    "trust": <0-100, preuve, crédibilité, réduction du risque>,
    "priceFit": <0-100, cohérence prix/valeur perçue pour le marché ouest-africain>
  },
  "potentialScore": <entier 0-100, score atteignable APRÈS application de la réécriture proposée, strictement >= score>,
  "critiques": [<2 à 4 points faibles concrets et précis>],
  "suggestions": [<exactement 3 améliorations directes et actionnables>],
  "rewrite": {
    "title": <nouveau titre optimisé, percutant, orienté bénéfice, max ~70 caractères>,
    "hook": <accroche d'ouverture d'une phrase qui stoppe le scroll>,
    "description": <description réécrite prête à publier : 3 à 5 phrases, bénéfices concrets, preuve, CTA implicite>
  }
}

Sois exigeant : un produit avec un titre générique, sans bénéfices ni preuve, ne dépasse pas 50.
La réécriture doit être réellement publiable (pas de méta-commentaire). Français. Aucun texte hors du JSON.`;

const clamp = (n: unknown): number =>
  Math.max(0, Math.min(100, Math.round(Number(n) || 0)));

export async function runProductAudit(
  product: ProductContext
): Promise<ProductAuditResult> {
  const raw = await completeJson<{
    score?: number;
    subscores?: Partial<AuditSubscores>;
    potentialScore?: number;
    critiques?: unknown;
    suggestions?: unknown;
    rewrite?: Partial<AuditRewrite>;
  }>(AUDIT_SYSTEM, formatProductBlock(product), {
    temperature: 0.4,
    maxTokens: 1800,
  });

  const score = clamp(raw.score);

  const subscores: AuditSubscores = {
    clarity: clamp(raw.subscores?.clarity),
    desirability: clamp(raw.subscores?.desirability),
    trust: clamp(raw.subscores?.trust),
    priceFit: clamp(raw.subscores?.priceFit),
  };

  const potentialScore = Math.max(score, clamp(raw.potentialScore));

  const toStringArray = (val: unknown, max: number): string[] =>
    Array.isArray(val)
      ? val
          .map((v) => String(v).trim())
          .filter(Boolean)
          .slice(0, max)
      : [];

  const rewrite: AuditRewrite = {
    title: String(raw.rewrite?.title ?? "").trim(),
    hook: String(raw.rewrite?.hook ?? "").trim(),
    description: String(raw.rewrite?.description ?? "").trim(),
  };

  return {
    score,
    subscores,
    potentialScore,
    critiques: toStringArray(raw.critiques, 4),
    suggestions: toStringArray(raw.suggestions, 3),
    rewrite,
  };
}
