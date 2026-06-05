import { getProductById } from "@/lib/local-db";
import { isLocalMode } from "@/lib/config";
import { getProducts, getPersona } from "@/lib/data/repository";
import type { ProductContext } from "@/lib/ai/types";

export type { ProductContext };

export async function resolveProductContext(
  userId: string,
  productId: string
): Promise<ProductContext | null> {
  const persona = await getPersona(userId);

  if (isLocalMode()) {
    const local = await getProductById(userId, productId);
    if (!local) return null;
    return {
      id: local.id,
      title: local.title,
      description: local.description ?? "",
      priceFcfa: local.price,
      imageUrl: local.imageUrl,
      chariowId: local.chariowId,
      persona,
    };
  }

  const products = await getProducts(userId);
  const found = products.find((p) => p.id === productId);
  if (!found) return null;

  return {
    id: found.id,
    title: found.title,
    description: found.description,
    priceFcfa: Number(found.price),
    imageUrl: found.image_url,
    chariowId: found.chariow_product_id,
    persona,
  };
}

/** Contexte marché commun injecté dans tous les prompts marketing */
export const MARKET_CONTEXT = `Marché cible : Afrique francophone. Paiements via Mobile Money (Orange Money, Wave, MTN). WhatsApp est le canal #1. Ton adapté, concret, orienté résultats.`;

export function formatProductBlock(ctx: ProductContext): string {
  const price = new Intl.NumberFormat("fr-FR").format(ctx.priceFcfa);
  const personaLine = ctx.persona
    ? `\nAudience cible du vendeur: ${ctx.persona}`
    : "";
  return `Titre: ${ctx.title}
Description: ${ctx.description || "(vide)"}
Prix: ${price} FCFA
ID Chariow: ${ctx.chariowId ?? "N/A"}${personaLine}`;
}
