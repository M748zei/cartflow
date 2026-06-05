import { completeChat, DIRECT_OUTPUT_RULE } from "@/lib/ai/groq-client";
import { formatProductBlock } from "@/lib/ai/product-context";
import type { ProductContext } from "@/lib/ai/types";
import type { VisualAction } from "@/lib/ai/types";

const SYSTEM_BASE = `${DIRECT_OUTPUT_RULE}
Tu es un directeur artistique et prompt engineer pour Midjourney v6.
Réponds UNIQUEMENT en anglais. Un seul bloc de prompt — pas de titre, pas d'explication.`;

export async function runVisualSkill(
  action: VisualAction,
  product: ProductContext
): Promise<string> {
  const block = formatProductBlock(product);

  switch (action) {
    case "midjourney_prompt":
      return completeChat(
        `${SYSTEM_BASE}
Mission : Master Prompt Midjourney pour mockup premium ou logo concept du produit digital.
Inclure obligatoirement : sujet, matériaux, éclairage (studio softbox / rim light), style 3D ou glassmorphism, fond sombre luxe, ratio --ar 16:9, qualité 8k, photorealistic.
Basé sur la description produit ci-dessous.`,
        `Product context:\n${block}\n\nDigital product visual for African fintech premium brand.`,
        { temperature: 0.75, maxTokens: 500 }
      );

    case "ad_concepts":
      return completeChat(
        `${DIRECT_OUTPUT_RULE}
Tu es un directeur artistique publicitaire. Réponds en FRANÇAIS.
Mission : proposer 3 concepts visuels distincts pour des créas publicitaires (Facebook/Instagram/TikTok) de ce produit numérique.
Pour CHAQUE concept (format ## Concept N — Nom) :
- Idée visuelle (scène, composition)
- Texte à incruster (accroche courte)
- Émotion ciblée / angle
- Format conseillé (carré 1:1, story 9:16, etc.)
Adapté à une audience Afrique francophone. Direct et actionnable.`,
        `Contexte produit:\n${block}`,
        { temperature: 0.8, maxTokens: 800 }
      );

    default:
      throw new Error(`Action visual inconnue: ${action}`);
  }
}
