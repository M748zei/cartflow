import { isLocalMode } from "@/lib/config";
import type {
  DashboardStats,
  Product,
  Profile,
  Sale,
  SyncedProductInput,
} from "@/lib/types/database";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  localGetProfile,
  localGetProducts,
  localInsertSale,
  localReplaceProducts,
  localFindUserByApiKey,
  localFindProductByChariowId,
} from "@/lib/local/store";
import {
  getClients as getLocalClients,
  getDashboardStatsFromSales,
  simulateRandomSale,
  seedDemoData as localSeedDemoData,
  updateSettings as localUpdateSettings,
  saveProductAudit as localSaveProductAudit,
  updateProductFields as localUpdateProductFields,
  replaceSales as localReplaceSales,
  listContents as localListContents,
  saveContent as localSaveContent,
  deleteContent as localDeleteContent,
  appendProduct as localAppendProduct,
  listCreations as localListCreations,
  getCreation as localGetCreation,
  saveCreation as localSaveCreation,
  deleteCreation as localDeleteCreation,
  type LocalCreationProject,
} from "@/lib/local-db";
import type {
  SaleStatus,
  ProductAudit,
  GeneratedContent,
  CreationProject,
} from "@/lib/types/database";
import type { LocalClientRow } from "@/lib/local-db";
import {
  chariowApiImportProducts,
  chariowApiImportSales,
} from "@/lib/services/chariow-api";

function computeDashboardStats(
  sales: Array<Sale & { product_title?: string | null }>
): DashboardStats {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const successful = sales.filter((s) => s.status === "success");
  const failed = sales.filter((s) => s.status === "failed");

  const totalRevenue = successful.reduce(
    (sum, s) => sum + Number(s.amount),
    0
  );

  const monthlySales = successful.filter(
    (s) => new Date(s.created_at) >= monthStart
  ).length;

  const totalCount = sales.length;
  const failureRate =
    totalCount > 0 ? Math.round((failed.length / totalCount) * 100) : 0;

  return {
    totalRevenue,
    monthlySales,
    failureRate,
    recentSales: sales.slice(0, 10),
  };
}

export async function getProfile(userId: string): Promise<Profile | null> {
  if (isLocalMode()) return localGetProfile(userId);

  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  return data;
}

export async function getProducts(userId: string): Promise<Product[]> {
  if (isLocalMode()) return localGetProducts(userId);

  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getProductCount(userId: string): Promise<number> {
  const products = await getProducts(userId);
  return products.length;
}

export async function syncProducts(
  userId: string,
  storeUrl: string,
  items: SyncedProductInput[]
): Promise<Product[]> {
  if (isLocalMode()) {
    return localReplaceProducts(userId, storeUrl, items);
  }

  const supabase = await createClient();
  await supabase
    .from("profiles")
    .update({ store_url: storeUrl })
    .eq("id", userId);
  await supabase.from("products").delete().eq("user_id", userId);

  if (items.length === 0) return [];

  const rows = items.map((p) => ({
    user_id: userId,
    chariow_product_id: p.chariow_product_id,
    title: p.title,
    description: p.description,
    price: p.price,
    image_url: p.image_url,
  }));

  const { data, error } = await supabase.from("products").insert(rows).select();
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getDashboardStats(
  userId: string
): Promise<DashboardStats> {
  if (isLocalMode()) {
    const stats = await getDashboardStatsFromSales(userId);
    return {
      totalRevenue: stats.totalRevenue,
      monthlySales: stats.monthlySales,
      failureRate: stats.failureRate,
      recentSales: stats.recentSales.map((s) => ({
        id: s.id,
        user_id: userId,
        product_id: s.productId,
        customer_email: s.customerEmail,
        amount: s.amount,
        payment_method: s.paymentMethod,
        status: s.status,
        created_at: s.createdAt,
        product_title: s.productTitle,
      })),
    };
  }

  const supabase = await createClient();
  const { data: sales, error } = await supabase
    .from("sales")
    .select(
      `id, user_id, product_id, customer_email, amount, payment_method, status, created_at, products ( title )`
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    return computeDashboardStats([]);
  }

  type SaleRow = Sale & {
    products: { title: string } | { title: string }[] | null;
  };

  const allSales = (sales ?? []) as unknown as SaleRow[];

  const enriched = allSales.map((s) => {
    let title: string | null = null;
    const p = s.products;
    if (p && !Array.isArray(p)) title = p.title;
    if (Array.isArray(p) && p[0]) title = p[0].title;

    return {
      id: s.id,
      user_id: s.user_id,
      product_id: s.product_id,
      customer_email: s.customer_email,
      amount: Number(s.amount),
      payment_method: s.payment_method,
      status: s.status,
      created_at: s.created_at,
      product_title: title,
    };
  });

  return computeDashboardStats(enriched);
}

export async function getClients(userId: string): Promise<LocalClientRow[]> {
  if (isLocalMode()) {
    return getLocalClients(userId);
  }

  const supabase = await createClient();
  const { data: sales } = await supabase
    .from("sales")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "success");

  const byEmail = new Map<
    string,
    { total: number; count: number; lastAt: string }
  >();

  for (const sale of sales ?? []) {
    const email = sale.customer_email;
    if (!email) continue;
    const existing = byEmail.get(email);
    const amount = Number(sale.amount);
    const createdAt = sale.created_at;
    if (!existing) {
      byEmail.set(email, { total: amount, count: 1, lastAt: createdAt });
    } else {
      existing.total += amount;
      existing.count += 1;
      if (new Date(createdAt) > new Date(existing.lastAt)) {
        existing.lastAt = createdAt;
      }
    }
  }

  return Array.from(byEmail.entries()).map(([email, data]) => ({
    email,
    totalSpent: data.total,
    purchaseCount: data.count,
    status: data.count > 2 ? ("VIP" as const) : ("Standard" as const),
    lastPurchaseAt: data.lastAt,
  }));
}

export async function simulateDevSale(
  userId: string
): Promise<{ ok: boolean; message: string }> {
  if (!isLocalMode()) {
    return { ok: false, message: "Disponible en mode local uniquement" };
  }

  const sale = await simulateRandomSale(userId);
  if (!sale) {
    return {
      ok: false,
      message:
        "Importez des produits (Magic Sync ou données démo) avant de simuler une vente",
    };
  }

  return {
    ok: true,
    message:
      sale.status === "success"
        ? `Vente réussie — ${sale.amount} FCFA`
        : `Paiement échoué (Mobile Money)`,
  };
}

export async function recordWebhookSale(payload: {
  api_key: string;
  product_id?: string;
  customer_email?: string | null;
  amount: number;
  payment_method?: string | null;
  status: SaleStatus;
}): Promise<{ ok: boolean; message: string }> {
  if (isLocalMode()) {
    const userId = await localFindUserByApiKey(payload.api_key);
    if (!userId) return { ok: false, message: "Unknown API key" };

    let productId: string | null = null;
    if (payload.product_id) {
      productId = await localFindProductByChariowId(userId, payload.product_id);
    }

    await localInsertSale(userId, {
      product_id: productId,
      customer_email: payload.customer_email ?? null,
      amount: payload.amount,
      payment_method: payload.payment_method ?? null,
      status: payload.status,
    });

    return { ok: true, message: `Sale recorded (${payload.status})` };
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .eq("chariow_api_key", payload.api_key)
    .single();

  if (!profile) return { ok: false, message: "Unknown API key" };

  let productId: string | null = null;
  if (payload.product_id) {
    const { data: product } = await admin
      .from("products")
      .select("id")
      .eq("user_id", profile.id)
      .eq("chariow_product_id", payload.product_id)
      .maybeSingle();
    productId = product?.id ?? null;
  }

  const { error } = await admin.from("sales").insert({
    user_id: profile.id,
    product_id: productId,
    customer_email: payload.customer_email ?? null,
    amount: payload.amount,
    payment_method: payload.payment_method ?? null,
    status: payload.status,
  });

  if (error) return { ok: false, message: "Failed to record sale" };
  return { ok: true, message: `Sale recorded (${payload.status})` };
}

export async function updateUserSettings(
  userId: string,
  patch: { storeUrl?: string | null; chariowApiKey?: string | null }
): Promise<{ ok: boolean; message: string }> {
  if (isLocalMode()) {
    await localUpdateSettings(userId, {
      storeUrl: patch.storeUrl ?? undefined,
      chariowApiKey: patch.chariowApiKey ?? undefined,
    });
    return { ok: true, message: "Paramètres enregistrés" };
  }

  const supabase = await createClient();
  const update: Record<string, string | null> = {};
  if (patch.storeUrl !== undefined) update.store_url = patch.storeUrl;
  if (patch.chariowApiKey !== undefined)
    update.chariow_api_key = patch.chariowApiKey;

  const { error } = await supabase
    .from("profiles")
    .update(update)
    .eq("id", userId);

  if (error) return { ok: false, message: "Échec de l'enregistrement" };
  return { ok: true, message: "Paramètres enregistrés" };
}

export async function seedDemoData(
  userId: string
): Promise<{ ok: boolean; message: string }> {
  if (!isLocalMode()) {
    return { ok: false, message: "Disponible en mode local uniquement" };
  }
  const result = await localSeedDemoData(userId);
  return {
    ok: true,
    message: `${result.products} produits et ${result.sales} ventes de démo chargés`,
  };
}

export async function getProductById(
  userId: string,
  productId: string
): Promise<Product | null> {
  if (isLocalMode()) {
    const products = await localGetProducts(userId);
    return products.find((p) => p.id === productId) ?? null;
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("*")
    .eq("id", productId)
    .eq("user_id", userId)
    .single();
  return data;
}

export async function saveProductAudit(
  userId: string,
  productId: string,
  audit: Pick<
    ProductAudit,
    | "score"
    | "critiques"
    | "suggestions"
    | "subscores"
    | "potentialScore"
    | "rewrite"
  >
): Promise<ProductAudit | null> {
  if (isLocalMode()) {
    return localSaveProductAudit(userId, productId, audit);
  }

  const supabase = await createClient();
  const current = await getProductById(userId, productId);
  const previousScore = current?.audit?.score;
  const record: ProductAudit = {
    score: audit.score,
    critiques: audit.critiques,
    suggestions: audit.suggestions,
    auditedAt: new Date().toISOString(),
    ...(previousScore !== undefined ? { previousScore } : {}),
    ...(audit.subscores ? { subscores: audit.subscores } : {}),
    ...(audit.potentialScore !== undefined
      ? { potentialScore: audit.potentialScore }
      : {}),
    ...(audit.rewrite ? { rewrite: audit.rewrite } : {}),
  };
  const { error } = await supabase
    .from("products")
    .update({ audit: record })
    .eq("id", productId)
    .eq("user_id", userId);
  if (error) return null;
  return record;
}

export async function updateProductFields(
  userId: string,
  productId: string,
  patch: {
    title?: string;
    description?: string;
    price?: number;
    image_url?: string | null;
  }
): Promise<Product | null> {
  if (isLocalMode()) {
    const updated = await localUpdateProductFields(userId, productId, patch);
    if (!updated) return null;
    return getProductById(userId, productId);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .update(patch)
    .eq("id", productId)
    .eq("user_id", userId)
    .select("*")
    .single();
  if (error) return null;
  return data;
}

export async function getPersona(userId: string): Promise<string | null> {
  const profile = await getProfile(userId);
  return profile?.marketing_persona ?? null;
}

export async function setPersona(
  userId: string,
  persona: string | null
): Promise<{ ok: boolean }> {
  if (isLocalMode()) {
    await localUpdateSettings(userId, { persona });
    return { ok: true };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ marketing_persona: persona })
    .eq("id", userId);
  return { ok: !error };
}

export async function listContents(
  userId: string,
  productId?: string
): Promise<GeneratedContent[]> {
  if (isLocalMode()) {
    const rows = await localListContents(userId, productId);
    return rows.map((c) => ({
      id: c.id,
      user_id: userId,
      product_id: c.productId,
      kind: c.kind,
      label: c.label,
      content: c.content,
      created_at: c.createdAt,
    }));
  }

  const supabase = await createClient();
  let query = supabase
    .from("generated_contents")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (productId) query = query.eq("product_id", productId);
  const { data } = await query;
  return data ?? [];
}

export async function saveContent(
  userId: string,
  input: { productId: string | null; kind: string; label: string; content: string }
): Promise<GeneratedContent | null> {
  if (isLocalMode()) {
    const row = await localSaveContent(userId, {
      productId: input.productId,
      kind: input.kind,
      label: input.label,
      content: input.content,
    });
    return {
      id: row.id,
      user_id: userId,
      product_id: row.productId,
      kind: row.kind,
      label: row.label,
      content: row.content,
      created_at: row.createdAt,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("generated_contents")
    .insert({
      user_id: userId,
      product_id: input.productId,
      kind: input.kind,
      label: input.label,
      content: input.content,
    })
    .select("*")
    .single();
  if (error) return null;
  return data;
}

export async function deleteContent(
  userId: string,
  contentId: string
): Promise<boolean> {
  if (isLocalMode()) {
    return localDeleteContent(userId, contentId);
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("generated_contents")
    .delete()
    .eq("id", contentId)
    .eq("user_id", userId);
  return !error;
}

// ─── Ajout d'un produit unique au catalogue (Studio Création) ────────────────

export async function addProduct(
  userId: string,
  input: {
    title: string;
    description: string;
    price: number;
    image_url?: string | null;
  }
): Promise<Product | null> {
  if (isLocalMode()) {
    await localAppendProduct(userId, {
      title: input.title,
      price: input.price,
      imageUrl: input.image_url ?? null,
      description: input.description,
    });
    const products = await getProducts(userId);
    return products[0] ?? null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .insert({
      user_id: userId,
      chariow_product_id: null,
      title: input.title,
      description: input.description,
      price: input.price,
      image_url: input.image_url ?? null,
    })
    .select("*")
    .single();
  if (error) return null;
  return data;
}

// ─── Projets du Studio Création ──────────────────────────────────────────────

function mapLocalCreation(
  userId: string,
  c: LocalCreationProject
): CreationProject {
  return {
    id: c.id,
    user_id: userId,
    product_type: c.productType,
    subject: c.subject,
    title: c.title,
    tagline: c.tagline,
    sections: c.sections,
    package: c.package,
    created_at: c.createdAt,
    updated_at: c.updatedAt,
  };
}

export async function listCreationProjects(
  userId: string
): Promise<CreationProject[]> {
  if (isLocalMode()) {
    const rows = await localListCreations(userId);
    return rows.map((c) => mapLocalCreation(userId, c));
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("creation_projects")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  return data ?? [];
}

export async function getCreationProject(
  userId: string,
  id: string
): Promise<CreationProject | null> {
  if (isLocalMode()) {
    const row = await localGetCreation(userId, id);
    return row ? mapLocalCreation(userId, row) : null;
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("creation_projects")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .single();
  return data;
}

export async function saveCreationProject(
  userId: string,
  input: Omit<
    CreationProject,
    "id" | "user_id" | "created_at" | "updated_at"
  > & { id?: string }
): Promise<CreationProject | null> {
  if (isLocalMode()) {
    const row = await localSaveCreation(userId, {
      id: input.id,
      productType: input.product_type,
      subject: input.subject,
      title: input.title,
      tagline: input.tagline,
      sections: input.sections,
      package: input.package,
    });
    return mapLocalCreation(userId, row);
  }

  const supabase = await createClient();
  const payload = {
    user_id: userId,
    product_type: input.product_type,
    subject: input.subject,
    title: input.title,
    tagline: input.tagline,
    sections: input.sections,
    package: input.package,
    updated_at: new Date().toISOString(),
  };

  if (input.id) {
    const { data, error } = await supabase
      .from("creation_projects")
      .update(payload)
      .eq("id", input.id)
      .eq("user_id", userId)
      .select("*")
      .single();
    if (error) return null;
    return data;
  }

  const { data, error } = await supabase
    .from("creation_projects")
    .insert(payload)
    .select("*")
    .single();
  if (error) return null;
  return data;
}

export async function deleteCreationProject(
  userId: string,
  id: string
): Promise<boolean> {
  if (isLocalMode()) {
    return localDeleteCreation(userId, id);
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("creation_projects")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  return !error;
}

// ─── Synchronisation via l'API officielle Chariow ────────────────────────────

/** Réimporte le catalogue via l'API officielle (Bearer). */
export async function importProductsFromChariowApi(
  userId: string,
  apiKey: string,
  storeUrl: string
): Promise<number> {
  const products = await chariowApiImportProducts(apiKey);
  await syncProducts(userId, storeUrl, products);
  return products.length;
}

/** Remplace les ventes par celles récupérées via l'API officielle. */
export async function importSalesFromChariowApi(
  userId: string,
  apiKey: string
): Promise<number> {
  const sales = await chariowApiImportSales(apiKey);

  if (isLocalMode()) {
    return localReplaceSales(
      userId,
      sales.map((s) => ({
        chariowProductId: s.chariow_product_id,
        customerEmail: s.customer_email,
        amount: s.amount,
        status: s.status,
        paymentMethod: s.payment_method,
        createdAt: s.created_at,
      }))
    );
  }

  const supabase = await createClient();

  // Mapping chariow_product_id → product.id (CartFlow)
  const products = await getProducts(userId);
  const byChariowId = new Map<string, string>();
  for (const p of products) {
    if (p.chariow_product_id) byChariowId.set(p.chariow_product_id, p.id);
  }

  await supabase.from("sales").delete().eq("user_id", userId);

  if (sales.length === 0) return 0;

  const rows = sales.map((s) => ({
    user_id: userId,
    product_id: s.chariow_product_id
      ? byChariowId.get(s.chariow_product_id) ?? null
      : null,
    customer_email: s.customer_email,
    amount: s.amount,
    payment_method: s.payment_method,
    status: s.status,
    created_at: s.created_at,
  }));

  const { error } = await supabase.from("sales").insert(rows);
  if (error) throw new Error("Échec de l'enregistrement des ventes");
  return rows.length;
}
