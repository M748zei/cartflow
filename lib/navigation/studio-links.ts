/** Liens profonds entre les studios CartFlow */

export type StudioId = "radar" | "creation" | "produits" | "marketing";

export function ideesUrl(): string {
  return "/idees";
}

export function creationUrl(params?: {
  type?: string;
  subject?: string;
  title?: string;
  audience?: string;
}): string {
  if (!params) return "/creation";
  const q = new URLSearchParams();
  if (params.type) q.set("type", params.type);
  if (params.subject) q.set("subject", params.subject.slice(0, 900));
  if (params.title) q.set("title", params.title);
  if (params.audience) q.set("audience", params.audience);
  const s = q.toString();
  return s ? `/creation?${s}` : "/creation";
}

export function produitsUrl(productId?: string): string {
  if (!productId) return "/produits";
  return `/produits?productId=${encodeURIComponent(productId)}`;
}

export function studioUrl(productId?: string, objective?: string): string {
  const q = new URLSearchParams();
  if (productId) q.set("productId", productId);
  if (objective) q.set("objective", objective);
  const s = q.toString();
  return s ? `/studio?${s}` : "/studio";
}
