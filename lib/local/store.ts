/**
 * Couche de compatibilité — délègue à lib/local-db.ts
 */
import type { Product, Profile, Sale, SyncedProductInput } from "@/lib/types/database";
import * as db from "@/lib/local-db";

export type { LocalAuthUser } from "@/lib/local-db";
export type LocalUser = db.LocalAuthUser;

export const localFindUserByEmail = db.findUserByEmail;
export const localGetUser = db.getUser;
export const localCreateUser = db.createUser;
export const localVerifyLogin = db.verifyLogin;
export const localFindUserByApiKey = db.findUserIdByApiKey;

export async function localGetProfile(userId: string): Promise<Profile | null> {
  const settings = await db.getSettings(userId);
  return {
    id: userId,
    email: settings.email,
    store_url: settings.storeUrl,
    chariow_api_key: settings.chariowApiKey,
    marketing_persona: settings.persona ?? null,
    created_at: new Date().toISOString(),
  };
}

export async function localUpdateProfile(
  userId: string,
  patch: Partial<Pick<Profile, "store_url" | "chariow_api_key" | "email">>
): Promise<Profile | null> {
  await db.updateSettings(userId, {
    email: patch.email,
    storeUrl: patch.store_url ?? undefined,
    chariowApiKey: patch.chariow_api_key ?? undefined,
  });
  return localGetProfile(userId);
}

export async function localGetProducts(userId: string): Promise<Product[]> {
  const products = await db.getProducts(userId);
  const now = new Date().toISOString();
  return products.map((p) => ({
    id: p.id,
    user_id: userId,
    chariow_product_id: p.chariowId,
    title: p.title,
    description: p.description ?? "",
    price: p.price,
    image_url: p.imageUrl,
    audit: p.audit ?? null,
    created_at: now,
  }));
}

export async function localReplaceProducts(
  userId: string,
  storeUrl: string,
  items: SyncedProductInput[]
): Promise<Product[]> {
  await db.replaceProducts(
    userId,
    storeUrl,
    items.map((item) => ({
      title: item.title,
      price: item.price,
      imageUrl: item.image_url,
      chariowId: item.chariow_product_id,
      description: item.description,
    }))
  );
  return localGetProducts(userId);
}

export async function localGetSales(userId: string): Promise<Sale[]> {
  const sales = await db.getSales(userId);
  return sales.map((s) => ({
    id: s.id,
    user_id: userId,
    product_id: s.productId,
    customer_email: s.customerEmail,
    amount: s.amount,
    payment_method: s.paymentMethod,
    status: s.status,
    created_at: s.createdAt,
  }));
}

export async function localInsertSale(
  userId: string,
  sale: Omit<Sale, "id" | "user_id" | "created_at">
): Promise<Sale> {
  const row = await db.addSale(userId, {
    productId: sale.product_id,
    customerEmail: sale.customer_email ?? "client@example.com",
    amount: Number(sale.amount),
    status: sale.status,
    paymentMethod: sale.payment_method ?? "mobile_money",
  });
  return {
    id: row.id,
    user_id: userId,
    product_id: row.productId,
    customer_email: row.customerEmail,
    amount: row.amount,
    payment_method: row.paymentMethod,
    status: row.status,
    created_at: row.createdAt,
  };
}

export async function localFindProductByChariowId(
  userId: string,
  chariowProductId: string
): Promise<string | null> {
  const products = await db.getProducts(userId);
  return products.find((p) => p.chariowId === chariowProductId)?.id ?? null;
}
