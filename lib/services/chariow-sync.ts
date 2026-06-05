import * as cheerio from "cheerio";
import type { SyncedProductInput } from "@/lib/types/database";

const CHARIOW_API = "https://api-edge.chariow.com";

export interface ChariowSyncResult {
  storeUrl: string;
  storeName: string;
  products: SyncedProductInput[];
  source: "api" | "cheerio";
}

/** Strip HTML tags for product descriptions */
function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Coerce a Chariow field (string OR localized/wrapped object) into a clean string.
 * Chariow storefronts sometimes return `name`/`description` as objects
 * ({ value }, { fr/en }, { rendered }, …) which naively stringify to
 * "[object Object]". This walks common shapes to recover the real text.
 */
function coerceText(value: unknown, fallback = ""): string {
  if (value == null) return fallback;
  if (typeof value === "string") return value.trim() || fallback;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const keys = [
      "value",
      "text",
      "rendered",
      "content",
      "label",
      "name",
      "title",
      "fr",
      "fr_FR",
      "en",
      "default",
    ];
    for (const k of keys) {
      const v = obj[k];
      if (typeof v === "string" && v.trim()) return v.trim();
    }
    // Premier champ string non vide trouvé
    for (const v of Object.values(obj)) {
      if (typeof v === "string" && v.trim()) return v.trim();
    }
  }
  return fallback;
}

/**
 * Extract slug from Chariow storefront URL.
 * e.g. https://myshop.mychariow.shop/ → myshop
 */
export function extractChariowSlug(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith(".mychariow.shop")) return null;
    const slug = parsed.hostname.replace(".mychariow.shop", "");
    if (!slug || slug.length < 2) return null;
    return slug;
  } catch {
    return null;
  }
}

/**
 * Validate and normalize a Chariow store URL.
 */
export function sanitizeChariowUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith(".mychariow.shop")) return null;
    if (parsed.pathname.includes("..")) return null;
    return parsed.origin + "/";
  } catch {
    return null;
  }
}

/**
 * Primary sync: Chariow JSON API (SPA-safe).
 * Chariow storefronts are Next.js SPAs — HTML scraping often returns empty product lists.
 */
async function syncFromApi(
  storeUrl: string,
  slug: string
): Promise<ChariowSyncResult | null> {
  const timeout = AbortSignal.timeout(12_000);

  try {
    const [storefrontRes, productsRes] = await Promise.all([
      fetch(`${CHARIOW_API}/storefront/${slug}`, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; CartFlow/1.0)" },
        signal: timeout,
      }),
      fetch(`${CHARIOW_API}/storefront/${slug}/products?per_page=100`, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; CartFlow/1.0)" },
        signal: timeout,
      }),
    ]);

    if (!storefrontRes.ok || !productsRes.ok) return null;

    const [storefrontJson, productsJson] = await Promise.all([
      storefrontRes.json(),
      productsRes.json(),
    ]);

    const store = storefrontJson?.data?.store;
    const rawProducts: unknown[] = productsJson?.data ?? [];

    if (!store) return null;

    const products: SyncedProductInput[] = (
      rawProducts as Record<string, unknown>[]
    )
      .filter((p) => p && typeof p === "object")
      .slice(0, 100)
      .map((p) => {
        const pricing = p.pricing as Record<string, unknown> | undefined;
        const currentPrice = pricing?.current_price as
          | Record<string, unknown>
          | undefined;
        const priceValue =
          typeof currentPrice?.value === "number" ? currentPrice.value : 0;
        const pictures = p.pictures as Record<string, unknown> | undefined;
        const thumbnail = pictures?.thumbnail as string | undefined;
        const cover = pictures?.cover as string | undefined;
        const image = (cover || thumbnail || null) as string | null;

        return {
          chariow_product_id: coerceText(p.id ?? p.slug, ""),
          title: coerceText(p.name, "Produit sans nom"),
          description: stripHtml(coerceText(p.description, "")),
          price: priceValue,
          image_url: image,
        };
      })
      .filter((p) => p.title.length > 0);

    return {
      storeUrl,
      storeName: String(store.name ?? slug),
      products,
      source: "api",
    };
  } catch {
    return null;
  }
}

/**
 * Fallback: cheerio HTML scrape.
 * Chariow SPAs may embed __NEXT_DATA__ or minimal product cards in SSR shell.
 */
async function syncFromCheerio(
  storeUrl: string
): Promise<ChariowSyncResult | null> {
  try {
    const res = await fetch(storeUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
      },
      signal: AbortSignal.timeout(12_000),
    });

    if (!res.ok) return null;

    const html = await res.text();
    const $ = cheerio.load(html);
    const products: SyncedProductInput[] = [];

    // Strategy 1: __NEXT_DATA__ JSON blob (common in Next.js SPAs)
    const nextDataScript = $("#__NEXT_DATA__").html();
    if (nextDataScript) {
      try {
        const nextData = JSON.parse(nextDataScript) as Record<string, unknown>;
        const pageProps = (nextData.props as Record<string, unknown>)
          ?.pageProps as Record<string, unknown> | undefined;
        const maybeProducts =
          (pageProps?.products as unknown[]) ??
          (pageProps?.initialProducts as unknown[]) ??
          [];

        for (const item of maybeProducts) {
          if (!item || typeof item !== "object") continue;
          const p = item as Record<string, unknown>;
          const name = coerceText(p.name ?? p.title, "");
          if (!name) continue;
          products.push({
            chariow_product_id: coerceText(p.id ?? p.slug, ""),
            title: name,
            description: stripHtml(coerceText(p.description, "")),
            price:
              typeof p.price === "number"
                ? p.price
                : parseFloat(String(p.price ?? "0")) || 0,
            image_url: String(
              (p.image as string) ??
                (p.thumbnail as string) ??
                (p.image_url as string) ??
                ""
            ) || null,
          });
        }
      } catch {
        // JSON parse failed — continue to DOM selectors
      }
    }

    // Strategy 2: DOM product cards (selectors may vary by Chariow theme)
    if (products.length === 0) {
      $("[data-product], .product-card, article.product").each((_, el) => {
        const card = $(el);
        const title =
          card.find("h2, h3, .product-title, [data-product-name]").first().text().trim() ||
          card.attr("data-product-name") ||
          "";
        if (!title) return;

        const priceText = card
          .find(".price, [data-price], .product-price")
          .first()
          .text()
          .replace(/[^\d.,]/g, "")
          .replace(",", ".");
        const price = parseFloat(priceText) || 0;

        const img =
          card.find("img").first().attr("src") ||
          card.find("img").first().attr("data-src") ||
          null;

        products.push({
          chariow_product_id: card.attr("data-product-id") ?? null,
          title,
          description: card.find(".description, p").first().text().trim(),
          price,
          image_url: img,
        });
      });
    }

    if (products.length === 0) return null;

    const slug = extractChariowSlug(storeUrl) ?? "store";

    return {
      storeUrl,
      storeName: slug,
      products: products.slice(0, 100),
      source: "cheerio",
    };
  } catch {
    return null;
  }
}

/**
 * Magic Sync entry point: API first, cheerio fallback.
 */
export async function chariowSyncFromUrl(
  rawUrl: string
): Promise<ChariowSyncResult> {
  const storeUrl = sanitizeChariowUrl(rawUrl);
  if (!storeUrl) {
    throw new Error("URL invalide. Utilisez une boutique *.mychariow.shop");
  }

  const slug = extractChariowSlug(storeUrl);
  if (!slug) {
    throw new Error("Impossible d'extraire le slug de la boutique");
  }

  const apiResult = await syncFromApi(storeUrl, slug);
  if (apiResult && apiResult.products.length > 0) {
    return apiResult;
  }

  const cheerioResult = await syncFromCheerio(storeUrl);
  if (cheerioResult && cheerioResult.products.length > 0) {
    return cheerioResult;
  }

  if (apiResult) return apiResult;

  throw new Error(
    "Aucun produit trouvé. Vérifiez que la boutique est publique et contient des produits."
  );
}
