import { completeChat, DIRECT_OUTPUT_RULE } from "@/lib/ai/groq-client";
import { formatProductBlock } from "@/lib/ai/product-context";
import type { ProductContext } from "@/lib/ai/types";
import type { RetentionAction } from "@/lib/ai/types";

const SYSTEM_BASE = `${DIRECT_OUTPUT_RULE}
Tu es un expert support client pour paiements Mobile Money en Afrique (Orange, MTN, Moov, Wave).
Ton : ultra-empathique, rassurant, jamais accusateur. Français.`;

export async function runRetentionSkill(
  action: RetentionAction,
  product: ProductContext
): Promise<string> {
  const block = formatProductBlock(product);

  switch (action) {
    case "failed_payment_message":
      return completeChat(
        `${SYSTEM_BASE}
Mission : message de support pour un client dont le paiement a échoué sur ce produit.
Mentionner avec tact des causes fréquentes : plafond journalier opérateur, solde insuffisant, code USSD non validé, timeout réseau.
Guider vers une 2e tentative en 3 étapes simples. Inclure un CTA clair.
Format : message prêt à envoyer (WhatsApp ou SMS), 8-12 lignes max.`,
        `${block}

Le paiement concerné ce produit vient d'échouer (status: failed).`,
        { temperature: 0.7, maxTokens: 700 }
      );

    case "abandoned_cart":
      return completeChat(
        `${SYSTEM_BASE}
Mission : séquence de relance pour un panier abandonné (le client a montré de l'intérêt mais n'a pas payé).
Livrable : 3 messages WhatsApp prêts à envoyer, espacés dans le temps :
**Message 1 (immédiat)** : rappel doux + lien
**Message 2 (J+1)** : lever l'objection + réassurance (paiement Mobile Money simple)
**Message 3 (J+2)** : incitation finale (bonus ou rareté crédible) + CTA
Chaque message court (max 5 lignes), chaleureux, jamais insistant.`,
        block,
        { temperature: 0.72, maxTokens: 800 }
      );

    default:
      throw new Error(`Action retention inconnue: ${action}`);
  }
}
