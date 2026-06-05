import { completeChat, DIRECT_OUTPUT_RULE } from "@/lib/ai/groq-client";
import { formatProductBlock } from "@/lib/ai/product-context";
import type { ProductContext } from "@/lib/ai/types";
import type { ConversionAction } from "@/lib/ai/types";

const SYSTEM_BASE = `${DIRECT_OUTPUT_RULE}
Tu es un consultant CRO (Conversion Rate Optimization) pour e-commerce digital Afrique.
Réponds en français structuré (titres ## ou listes). Direct, actionnable, sans blabla.`;

export async function runConversionSkill(
  action: ConversionAction,
  product: ProductContext
): Promise<string> {
  const block = formatProductBlock(product);

  switch (action) {
    case "copy_audit":
      return completeChat(
        `${SYSTEM_BASE}
Mission : audit copywriting de la fiche produit.
Livrable obligatoire :
## Diagnostic (2-3 phrases)
## 3 titres alternatifs plus accrocheurs (numérotés)
## Angle de description recommandé
## CTA suggéré`,
        block,
        { temperature: 0.65, maxTokens: 800 }
      );

    case "pricing_strategy":
      return completeChat(
        `${SYSTEM_BASE}
Mission : stratégie de prix psychologique pour maximiser les conversions Mobile Money.
Livrable :
## Analyse du prix actuel
## 2-3 ajustements psychologiques (ex: ancrage, bundle, paliers FCFA)
## Prix recommandé(s) avec justification courte
## Risque à éviter (plafonds opérateurs, perception "trop cher")`,
        block,
        { temperature: 0.68, maxTokens: 800 }
      );

    case "bundle_offer":
      return completeChat(
        `${SYSTEM_BASE}
Mission : concevoir une OFFRE IRRÉSISTIBLE (style Alex Hormozi) autour de ce produit.
Livrable :
## Nom de l'offre (accrocheur)
## L'offre empilée (produit principal + 2-3 bonus à forte valeur perçue, chacun chiffré en FCFA)
## Valeur totale barrée vs prix de vente (ancrage)
## Garantie qui annule le risque
## Urgence / rareté crédible
## Pitch de vente en 3 phrases
Chiffre tout en FCFA, adapté au pouvoir d'achat ouest-africain.`,
        block,
        { temperature: 0.78, maxTokens: 1000 }
      );

    case "upsell_offer":
      return completeChat(
        `${SYSTEM_BASE}
Mission : concevoir une stratégie d'upsell / vente additionnelle après l'achat de ce produit.
Livrable :
## Produit/offre complémentaire à proposer (cohérent avec le produit principal)
## Le moment idéal pour le proposer (post-achat, page de remerciement, relance J+3)
## Le pitch d'upsell (2-3 phrases, ancrage de valeur)
## Prix d'upsell recommandé en FCFA (avec logique)
## Message WhatsApp prêt à envoyer pour déclencher l'upsell`,
        block,
        { temperature: 0.75, maxTokens: 900 }
      );

    default:
      throw new Error(`Action conversion inconnue: ${action}`);
  }
}
