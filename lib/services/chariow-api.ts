import type { SyncedProductInput } from "@/lib/types/database";

const CHARIOW_API_V1 = "https://api.chariow.com/v1";
const UA = "Mozilla/5.0 (compatible; CartFlow/1.0)";

export interface ChariowSaleInput {
  chariow_product_id: string | null;
  customer_email: string | null;
  amount: number;
  status: "success" | "failed";
  payment_method: string;
  created_at: string;
}

class ChariowApiError extends Error {}

async function apiGet<T>(
  path: string,
  apiKey: string
): Promise<T> {
  const res = await fetch(`${CHARIOW_API_V1}${path}`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "User-Agent": UA,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(15_000),
  });

  if (res.status === 401) {
    throw new ChariowApiError("Clé API Chariow invalide ou révoquée");
  }
  if (res.status === 429) {
    throw new ChariowApiError("Limite de requêtes Chariow atteinte. Réessayez dans une minute.");
  }
  if (!res.ok) {
    throw new ChariowApiError(`Erreur API Chariow (${res.status})`);
  }

  return (await res.json()) as T;
}

/** Vérifie la clé API et retourne le nom de la boutique. */
export async function chariowApiVerify(
  apiKey: string
): Promise<{ ok: boolean; storeName?: string; storeSlug?: string }> {
  try {
    const json = await apiGet<{
      data?: { name?: string; slug?: string };
    }>("/store", apiKey);
    return {
      ok: true,
      storeName: json.data?.name,
      storeSlug: json.data?.slug,
    };
  } catch {
    return { ok: false };
  }
}

interface ApiProductSummary {
  id?: string;
  name?: string;
  slug?: string;
  pictures?: { thumbnail?: string | null; cover?: string | null };
  pricing?: {
    current_price?: { value?: number };
  };
}

interface ApiProductDetail extends ApiProductSummary {
  description?: string;
}

function mapPrice(p: ApiProductSummary): number {
  const v = p.pricing?.current_price?.value;
  return typeof v === "number" ? v : Number(v) || 0;
}

function mapImage(p: ApiProductSummary): string | null {
  return p.pictures?.cover || p.pictures?.thumbnail || null;
}

/**
 * Importe tous les produits publiés via l'API officielle (Bearer).
 * Enrichit chaque produit avec sa description (GET /products/{id}).
 */
export async function chariowApiImportProducts(
  apiKey: string
): Promise<SyncedProductInput[]> {
  const summaries: ApiProductSummary[] = [];
  let cursor: string | null = null;

  do {
    const qs = new URLSearchParams({ per_page: "100" });
    if (cursor) qs.set("cursor", cursor);
    const json: {
      data?: {
        data?: ApiProductSummary[];
        pagination?: { next_cursor?: string | null; has_more?: boolean };
      };
    } = await apiGet(`/products?${qs.toString()}`, apiKey);

    const batch = json.data?.data ?? [];
    summaries.push(...batch);
    const pagination = json.data?.pagination;
    cursor = pagination?.has_more ? pagination?.next_cursor ?? null : null;
  } while (cursor);

  // Enrichissement description, par lots de 5 pour respecter le rate limit.
  const enriched: SyncedProductInput[] = [];
  const CHUNK = 5;
  for (let i = 0; i < summaries.length; i += CHUNK) {
    const slice = summaries.slice(i, i + CHUNK);
    const results = await Promise.all(
      slice.map(async (p) => {
        let description = "";
        if (p.id) {
          try {
            const detail: { data?: ApiProductDetail } = await apiGet(
              `/products/${encodeURIComponent(p.id)}`,
              apiKey
            );
            description = detail.data?.description ?? "";
          } catch {
            description = "";
          }
        }
        return {
          chariow_product_id: p.id ?? p.slug ?? null,
          title: p.name ?? "Produit sans nom",
          description,
          price: mapPrice(p),
          image_url: mapImage(p),
        } satisfies SyncedProductInput;
      })
    );
    enriched.push(...results);
  }

  return enriched;
}

interface ApiSale {
  id?: string;
  status?: string;
  created_at?: string;
  amount?: { value?: number };
  original_amount?: { value?: number };
  product?: { id?: string };
  customer?: { email?: string | null };
}

function mapSaleStatus(status?: string): "success" | "failed" | null {
  if (status === "completed" || status === "settled") return "success";
  if (status === "failed" || status === "abandoned") return "failed";
  return null; // awaiting_payment / inconnu → ignoré
}

/** Importe les ventes via l'API officielle (Bearer). */
export async function chariowApiImportSales(
  apiKey: string
): Promise<ChariowSaleInput[]> {
  const sales: ChariowSaleInput[] = [];
  let cursor: string | null = null;

  do {
    const qs = new URLSearchParams({ per_page: "100" });
    if (cursor) qs.set("cursor", cursor);
    const json: {
      data?: ApiSale[];
      pagination?: { next_cursor?: string | null; has_more?: boolean };
    } = await apiGet(`/sales?${qs.toString()}`, apiKey);

    const batch = json.data ?? [];
    for (const s of batch) {
      const status = mapSaleStatus(s.status);
      if (!status) continue;
      const value = s.amount?.value ?? s.original_amount?.value ?? 0;
      sales.push({
        chariow_product_id: s.product?.id ?? null,
        customer_email: s.customer?.email ?? null,
        amount: typeof value === "number" ? value : Number(value) || 0,
        status,
        payment_method: "chariow",
        created_at: s.created_at ?? new Date().toISOString(),
      });
    }

    const pagination = json.pagination;
    cursor = pagination?.has_more ? pagination?.next_cursor ?? null : null;
  } while (cursor);

  return sales;
}
