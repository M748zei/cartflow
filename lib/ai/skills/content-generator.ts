import { completeChat, DIRECT_OUTPUT_RULE } from "@/lib/ai/groq-client";
import { formatProductBlock } from "@/lib/ai/product-context";
import type { ProductContext } from "@/lib/ai/types";
import type { ContentAction } from "@/lib/ai/types";

const SYSTEM_BASE = `${DIRECT_OUTPUT_RULE}
Tu es un copywriter elite pour vendeurs de produits numériques en Afrique francophone (Chariow, Mobile Money).
Ton : viral, concret, orienté conversion. Français uniquement pour les livrables sociaux.`;

export async function runContentSkill(
  action: ContentAction,
  product: ProductContext
): Promise<string> {
  const block = formatProductBlock(product);

  switch (action) {
    case "twitter_thread":
      return completeChat(
        `${SYSTEM_BASE}
Mission : thread Twitter/X viral (4 à 6 tweets numérotés 1/, 2/, etc.).
Structure : hook choc → problème → solution (le produit) → preuve/bénéfice → CTA avec urgence légère.
Émojis : 1-2 par tweet max.`,
        block,
        { temperature: 0.8, maxTokens: 900 }
      );

    case "whatsapp_followup":
      return completeChat(
        `${SYSTEM_BASE}
Mission : message WhatsApp de relance court (max 6 lignes) pour un prospect tiède.
Inclure des émojis pertinents, ton chaleureux et persuasif, CTA clair (lien ou "réponds OUI").
Adapté au marché ouest-africain.`,
        block,
        { temperature: 0.78, maxTokens: 500 }
      );

    case "facebook_ad":
      return completeChat(
        `${SYSTEM_BASE}
Mission : écrire une publicité Facebook/Instagram prête à diffuser.
Structure :
- Accroche choc (1 ligne qui stoppe le scroll)
- Corps : problème → transformation promise par le produit → preuve/bénéfices (puces)
- CTA clair avec légère urgence
Émojis pertinents, ton persuasif. Optimisé pour audience Afrique francophone payant en Mobile Money.`,
        block,
        { temperature: 0.82, maxTokens: 700 }
      );

    case "tiktok_script":
      return completeChat(
        `${SYSTEM_BASE}
Mission : script vidéo TikTok/Reel de 20 à 30 secondes pour vendre ce produit.
Format avec timestamps :
[0-3s] Hook visuel/verbal qui accroche immédiatement
[3-15s] Déroulé : problème relatable → le produit comme solution
[15-25s] Bénéfice clé + preuve
[25-30s] CTA ("lien en bio", "commande via WhatsApp")
Ajoute une suggestion de texte à l'écran et de son tendance. Ton énergique.`,
        block,
        { temperature: 0.85, maxTokens: 800 }
      );

    case "sales_argument":
      return completeChat(
        `${SYSTEM_BASE}
Mission : argumentaire de vente complet pour convaincre un prospect hésitant.
Structure (titres ##) :
## Promesse centrale (1 phrase)
## 3 bénéfices clés (puces, orientés transformation, pas fonctionnalités)
## Preuve / réassurance (pourquoi y croire)
## Réponse à l'objection n°1
## Argument de clôture + CTA Mobile Money / WhatsApp`,
        block,
        { temperature: 0.75, maxTokens: 900 }
      );

    case "faq":
      return completeChat(
        `${SYSTEM_BASE}
Mission : FAQ produit qui lève les freins à l'achat (5 à 6 questions/réponses).
Couvre : "c'est pour qui ?", paiement Mobile Money, accès/livraison du produit numérique, garantie/remboursement, support.
Format : **Q :** … puis **R :** … . Réponses courtes, rassurantes, concrètes.`,
        block,
        { temperature: 0.6, maxTokens: 900 }
      );

    case "welcome_email":
      return completeChat(
        `${SYSTEM_BASE}
Mission : email de bienvenue / livraison après achat (le client vient de payer).
Structure :
- Objet accrocheur
- Remerciement chaleureux + confirmation
- Comment accéder au produit (étapes claires)
- 1 conseil pour bien démarrer (quick win)
- Invitation à répondre / rejoindre WhatsApp
Ton chaleureux, professionnel. Prêt à envoyer.`,
        block,
        { temperature: 0.7, maxTokens: 700 }
      );

    default:
      throw new Error(`Action content inconnue: ${action}`);
  }
}
