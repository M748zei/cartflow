import { randomUUID } from "crypto";
import { mkdir, readFile, writeFile, access } from "fs/promises";
import { constants } from "fs";
import { join } from "path";
import type {
  CreationProductType,
  CreationSection,
  CreationPackage,
} from "@/lib/types/database";

const DATA_DIR = join(process.cwd(), ".data");
const DATA_FILE = join(DATA_DIR, "cartflow.json");

// ─── Schéma MVP local ───────────────────────────────────────────────────────

export interface LocalSettings {
  email: string;
  storeUrl: string | null;
  chariowApiKey: string | null;
  persona?: string | null;
}

export interface LocalAudit {
  score: number;
  critiques: string[];
  suggestions: string[];
  auditedAt: string;
  previousScore?: number;
  subscores?: {
    clarity: number;
    desirability: number;
    trust: number;
    priceFit: number;
  };
  potentialScore?: number;
  rewrite?: { title: string; hook: string; description: string };
}

export interface LocalProduct {
  id: string;
  title: string;
  price: number;
  imageUrl: string | null;
  chariowId: string | null;
  description?: string;
  audit?: LocalAudit | null;
}

export interface LocalContent {
  id: string;
  productId: string | null;
  kind: string;
  label: string;
  content: string;
  createdAt: string;
}

export type LocalSaleStatus = "success" | "failed";

export interface LocalSale {
  id: string;
  productId: string | null;
  customerEmail: string;
  amount: number;
  status: LocalSaleStatus;
  paymentMethod: string;
  createdAt: string;
}

export interface LocalImageUsage {
  id: string;
  createdAt: string;
  promptPreview?: string;
  ratio?: string;
  model?: string;
}

export interface LocalCreationProject {
  id: string;
  productType: CreationProductType;
  subject: string;
  title: string;
  tagline: string;
  sections: CreationSection[];
  package: CreationPackage | null;
  createdAt: string;
  updatedAt: string;
}

export interface LocalAuthUser {
  id: string;
  email: string;
  password: string;
}

interface UserAccount {
  settings: LocalSettings;
  products: LocalProduct[];
  sales: LocalSale[];
  contents: LocalContent[];
  creations: LocalCreationProject[];
  imageUsage: LocalImageUsage[];
}

interface CartflowDatabase {
  version: 2;
  users: LocalAuthUser[];
  accounts: Record<string, UserAccount>;
}

// Legacy v1 shape (migration)
interface LegacyDatabase {
  users?: LocalAuthUser[];
  profiles?: Array<{
    id: string;
    email: string;
    store_url: string | null;
    chariow_api_key: string | null;
  }>;
  products?: Array<{
    id: string;
    user_id: string;
    title: string;
    price: number;
    image_url: string | null;
    chariow_product_id: string | null;
    description?: string;
  }>;
  sales?: Array<{
    id: string;
    user_id: string;
    product_id: string | null;
    customer_email: string | null;
    amount: number;
    status: LocalSaleStatus;
    payment_method: string | null;
    created_at: string;
  }>;
}

function emptyAccount(email: string): UserAccount {
  return {
    settings: { email, storeUrl: null, chariowApiKey: null, persona: null },
    products: [],
    sales: [],
    contents: [],
    creations: [],
    imageUsage: [],
  };
}

function emptyDb(): CartflowDatabase {
  return { version: 2, users: [], accounts: {} };
}

async function ensureDataFile(): Promise<void> {
  try {
    await access(DATA_DIR, constants.F_OK);
  } catch {
    await mkdir(DATA_DIR, { recursive: true });
  }

  try {
    await access(DATA_FILE, constants.F_OK);
  } catch {
    await writeFile(DATA_FILE, JSON.stringify(emptyDb(), null, 2), "utf-8");
  }
}

function migrateLegacy(raw: LegacyDatabase): CartflowDatabase {
  const db = emptyDb();
  const users = raw.users ?? [];

  for (const user of users) {
    db.users.push(user);
    const profile = raw.profiles?.find((p) => p.id === user.id);
    db.accounts[user.id] = {
      settings: {
        email: profile?.email ?? user.email,
        storeUrl: profile?.store_url ?? null,
        chariowApiKey: profile?.chariow_api_key ?? null,
      },
      products: (raw.products ?? [])
        .filter((p) => p.user_id === user.id)
        .map((p) => ({
          id: p.id,
          title: p.title,
          price: Number(p.price),
          imageUrl: p.image_url,
          chariowId: p.chariow_product_id,
          description: p.description,
        })),
      sales: (raw.sales ?? [])
        .filter((s) => s.user_id === user.id)
        .map((s) => ({
          id: s.id,
          productId: s.product_id,
          customerEmail: s.customer_email ?? "client@example.com",
          amount: Number(s.amount),
          status: s.status,
          paymentMethod: s.payment_method ?? "mobile_money",
          createdAt: s.created_at,
        })),
      contents: [],
      creations: [],
      imageUsage: [],
    };
  }

  return db;
}

async function readDb(): Promise<CartflowDatabase> {
  await ensureDataFile();
  const raw = await readFile(DATA_FILE, "utf-8");
  const parsed = JSON.parse(raw) as CartflowDatabase | LegacyDatabase;

  if ("version" in parsed && parsed.version === 2) {
    return parsed as CartflowDatabase;
  }

  const migrated = migrateLegacy(parsed as LegacyDatabase);
  await writeDb(migrated);
  return migrated;
}

async function writeDb(db: CartflowDatabase): Promise<void> {
  await ensureDataFile();
  await writeFile(DATA_FILE, JSON.stringify(db, null, 2), "utf-8");
}

function getAccount(db: CartflowDatabase, userId: string): UserAccount {
  if (!db.accounts[userId]) {
    const user = db.users.find((u) => u.id === userId);
    db.accounts[userId] = emptyAccount(user?.email ?? "");
  }
  const account = db.accounts[userId];
  if (!account.contents) account.contents = [];
  if (!account.creations) account.creations = [];
  if (!account.imageUsage) account.imageUsage = [];
  return account;
}

// ─── Auth (compat session existante) ────────────────────────────────────────

export async function findUserByEmail(
  email: string
): Promise<LocalAuthUser | null> {
  const db = await readDb();
  return (
    db.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null
  );
}

export async function getUser(userId: string): Promise<LocalAuthUser | null> {
  const db = await readDb();
  return db.users.find((u) => u.id === userId) ?? null;
}

export async function createUser(
  email: string,
  password: string,
  storeUrl: string
): Promise<LocalAuthUser> {
  if (!storeUrl || !storeUrl.trim()) {
    throw new Error("L'URL de la boutique est obligatoire à l'inscription");
  }
  const db = await readDb();
  const user: LocalAuthUser = { id: randomUUID(), email, password };
  db.users.push(user);
  const account = emptyAccount(email);
  account.settings.storeUrl = storeUrl.trim();
  db.accounts[user.id] = account;
  await writeDb(db);
  return user;
}

export async function verifyLogin(
  email: string,
  password: string
): Promise<LocalAuthUser | null> {
  const user = await findUserByEmail(email);
  if (!user || user.password !== password) return null;
  return user;
}

export async function findUserIdByApiKey(
  apiKey: string
): Promise<string | null> {
  const db = await readDb();
  for (const [userId, account] of Object.entries(db.accounts)) {
    if (account.settings.chariowApiKey === apiKey) return userId;
  }
  return null;
}

// ─── Settings ───────────────────────────────────────────────────────────────

export async function getSettings(userId: string): Promise<LocalSettings> {
  const db = await readDb();
  return getAccount(db, userId).settings;
}

export async function updateSettings(
  userId: string,
  patch: Partial<LocalSettings>
): Promise<LocalSettings> {
  const db = await readDb();
  const account = getAccount(db, userId);
  account.settings = { ...account.settings, ...patch };
  await writeDb(db);
  return account.settings;
}

// ─── Produits ───────────────────────────────────────────────────────────────

export async function getProducts(userId: string): Promise<LocalProduct[]> {
  const db = await readDb();
  return [...getAccount(db, userId).products].reverse();
}

export async function replaceProducts(
  userId: string,
  storeUrl: string,
  items: Array<{
    title: string;
    price: number;
    imageUrl: string | null;
    chariowId: string | null;
    description?: string;
  }>
): Promise<LocalProduct[]> {
  const db = await readDb();
  const account = getAccount(db, userId);
  account.settings.storeUrl = storeUrl;

  account.products = items.map((item) => ({
    id: randomUUID(),
    title: item.title,
    price: item.price,
    imageUrl: item.imageUrl,
    chariowId: item.chariowId,
    description: item.description,
  }));

  await writeDb(db);
  return account.products;
}

export async function getProductById(
  userId: string,
  productId: string
): Promise<LocalProduct | null> {
  const products = await getProducts(userId);
  return products.find((p) => p.id === productId) ?? null;
}

export async function appendProduct(
  userId: string,
  item: {
    title: string;
    price: number;
    imageUrl: string | null;
    description?: string;
  }
): Promise<LocalProduct> {
  const db = await readDb();
  const account = getAccount(db, userId);
  const row: LocalProduct = {
    id: randomUUID(),
    title: item.title,
    price: item.price,
    imageUrl: item.imageUrl,
    chariowId: null,
    description: item.description ?? "",
  };
  account.products.push(row);
  await writeDb(db);
  return row;
}

// ─── Projets du Studio Création ──────────────────────────────────────────────

export async function listCreations(
  userId: string
): Promise<LocalCreationProject[]> {
  const db = await readDb();
  return [...getAccount(db, userId).creations].sort(
    (a, b) =>
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export async function getCreation(
  userId: string,
  id: string
): Promise<LocalCreationProject | null> {
  const db = await readDb();
  return getAccount(db, userId).creations.find((c) => c.id === id) ?? null;
}

export async function saveCreation(
  userId: string,
  project: Omit<LocalCreationProject, "id" | "createdAt" | "updatedAt"> & {
    id?: string;
  }
): Promise<LocalCreationProject> {
  const db = await readDb();
  const account = getAccount(db, userId);
  const now = new Date().toISOString();

  if (project.id) {
    const existing = account.creations.find((c) => c.id === project.id);
    if (existing) {
      existing.productType = project.productType;
      existing.subject = project.subject;
      existing.title = project.title;
      existing.tagline = project.tagline;
      existing.sections = project.sections;
      existing.package = project.package;
      existing.updatedAt = now;
      await writeDb(db);
      return existing;
    }
  }

  const row: LocalCreationProject = {
    id: project.id ?? randomUUID(),
    productType: project.productType,
    subject: project.subject,
    title: project.title,
    tagline: project.tagline,
    sections: project.sections,
    package: project.package,
    createdAt: now,
    updatedAt: now,
  };
  account.creations.push(row);
  await writeDb(db);
  return row;
}

export async function deleteCreation(
  userId: string,
  id: string
): Promise<boolean> {
  const db = await readDb();
  const account = getAccount(db, userId);
  const before = account.creations.length;
  account.creations = account.creations.filter((c) => c.id !== id);
  if (account.creations.length === before) return false;
  await writeDb(db);
  return true;
}

export async function replaceSales(
  userId: string,
  sales: Array<{
    chariowProductId: string | null;
    customerEmail: string | null;
    amount: number;
    status: LocalSaleStatus;
    paymentMethod: string;
    createdAt: string;
  }>
): Promise<number> {
  const db = await readDb();
  const account = getAccount(db, userId);
  account.sales = sales.map((s) => ({
    id: randomUUID(),
    productId: s.chariowProductId
      ? account.products.find((p) => p.chariowId === s.chariowProductId)?.id ??
        null
      : null,
    customerEmail: s.customerEmail ?? "client@chariow.com",
    amount: s.amount,
    status: s.status,
    paymentMethod: s.paymentMethod,
    createdAt: s.createdAt,
  }));
  await writeDb(db);
  return account.sales.length;
}

export async function saveProductAudit(
  userId: string,
  productId: string,
  audit: Omit<LocalAudit, "auditedAt" | "previousScore">
): Promise<LocalAudit | null> {
  const db = await readDb();
  const account = getAccount(db, userId);
  const product = account.products.find((p) => p.id === productId);
  if (!product) return null;

  const previousScore = product.audit?.score;
  product.audit = {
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

  await writeDb(db);
  return product.audit;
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
): Promise<LocalProduct | null> {
  const db = await readDb();
  const account = getAccount(db, userId);
  const product = account.products.find((p) => p.id === productId);
  if (!product) return null;

  if (patch.title !== undefined) product.title = patch.title;
  if (patch.description !== undefined) product.description = patch.description;
  if (patch.price !== undefined) product.price = patch.price;
  if (patch.image_url !== undefined) product.imageUrl = patch.image_url;

  await writeDb(db);
  return product;
}

// ─── Contenus générés (bibliothèque) ──────────────────────────────────────────

export async function listContents(
  userId: string,
  productId?: string
): Promise<LocalContent[]> {
  const db = await readDb();
  const contents = getAccount(db, userId).contents;
  const filtered = productId
    ? contents.filter((c) => c.productId === productId)
    : contents;
  return [...filtered].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function saveContent(
  userId: string,
  content: Omit<LocalContent, "id" | "createdAt">
): Promise<LocalContent> {
  const db = await readDb();
  const account = getAccount(db, userId);
  const row: LocalContent = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    ...content,
  };
  account.contents.push(row);
  await writeDb(db);
  return row;
}

export async function deleteContent(
  userId: string,
  contentId: string
): Promise<boolean> {
  const db = await readDb();
  const account = getAccount(db, userId);
  const before = account.contents.length;
  account.contents = account.contents.filter((c) => c.id !== contentId);
  await writeDb(db);
  return account.contents.length < before;
}

// ─── Quotas génération d'images ───────────────────────────────────────────────

function pruneImageUsage(rows: LocalImageUsage[]): LocalImageUsage[] {
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  return rows.filter((r) => new Date(r.createdAt).getTime() >= cutoff);
}

export async function getImageUsageCount(
  userId: string | null,
  sinceIso: string
): Promise<number> {
  const db = await readDb();
  const since = new Date(sinceIso).getTime();
  const accounts = userId
    ? [getAccount(db, userId)]
    : Object.values(db.accounts);

  let count = 0;
  for (const account of accounts) {
    const rows = account.imageUsage ?? [];
    count += rows.filter((r) => new Date(r.createdAt).getTime() >= since).length;
  }
  return count;
}

export async function getLastImageUsageAt(
  userId: string
): Promise<string | null> {
  const db = await readDb();
  const rows = getAccount(db, userId).imageUsage ?? [];
  if (rows.length === 0) return null;
  const sorted = [...rows].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  return sorted[0]?.createdAt ?? null;
}

export async function recordImageUsage(
  userId: string,
  meta?: { prompt?: string; ratio?: string; model?: string }
): Promise<void> {
  const db = await readDb();
  const account = getAccount(db, userId);
  account.imageUsage = pruneImageUsage(account.imageUsage ?? []);
  account.imageUsage.push({
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    promptPreview: meta?.prompt?.slice(0, 200),
    ratio: meta?.ratio,
    model: meta?.model,
  });
  await writeDb(db);
}

// ─── Données de démo ──────────────────────────────────────────────────────────

const DEMO_PRODUCTS: Omit<LocalProduct, "id">[] = [
  {
    title: "Formation Mobile Money Mastery",
    price: 15000,
    imageUrl: "https://picsum.photos/seed/cartflow-mm/600/400",
    chariowId: "demo-1",
    description:
      "Le guide complet pour encaisser sans friction via Orange Money, Wave et MTN.",
  },
  {
    title: "Ebook : Vendre sur Chariow en 2026",
    price: 5000,
    imageUrl: "https://picsum.photos/seed/cartflow-ebook/600/400",
    chariowId: "demo-2",
    description:
      "120 pages d'astuces concrètes pour lancer et scaler sa boutique digitale.",
  },
  {
    title: "Pack 50 Templates Canva Premium",
    price: 9900,
    imageUrl: "https://picsum.photos/seed/cartflow-canva/600/400",
    chariowId: "demo-3",
    description:
      "Templates posts, stories et carrousels prêts à personnaliser pour vendre.",
  },
  {
    title: "Masterclass Tunnel de Vente",
    price: 25000,
    imageUrl: "https://picsum.photos/seed/cartflow-funnel/600/400",
    chariowId: "demo-4",
    description:
      "Construire un tunnel qui convertit, du premier clic au paiement validé.",
  },
  {
    title: "Checklist Lancement Produit Digital",
    price: 2500,
    imageUrl: "https://picsum.photos/seed/cartflow-checklist/600/400",
    chariowId: "demo-5",
    description:
      "La checklist actionnable pour ne rien oublier le jour du lancement.",
  },
];

/** Génère une clé API Chariow factice pour les webhooks */
export function generateApiKey(): string {
  return `cf_${randomUUID().replace(/-/g, "")}`;
}

/**
 * Charge un catalogue de démo + un historique de ventes réaliste.
 * Permet de tester tout le flux sans boutique Chariow réelle.
 */
export async function seedDemoData(userId: string): Promise<{
  products: number;
  sales: number;
}> {
  const db = await readDb();
  const account = getAccount(db, userId);

  account.settings.storeUrl = "https://demo.mychariow.shop/";

  account.products = DEMO_PRODUCTS.map((p) => ({
    id: randomUUID(),
    ...p,
  }));

  const methods = ["mobile_money", "orange_money", "wave", "card"];
  const customers = [
    "awa.diop@gmail.com",
    "kofi.mensah@yahoo.fr",
    "fatou.sow@outlook.com",
    "ibrahim.toure@gmail.com",
    "nadia.kone@gmail.com",
  ];

  const sales: LocalSale[] = [];
  const now = Date.now();

  // 40 ventes réparties sur 30 jours, ~80% succès
  for (let i = 0; i < 40; i++) {
    const product =
      account.products[Math.floor(Math.random() * account.products.length)];
    const success = Math.random() < 0.8;
    const daysAgo = Math.floor(Math.random() * 30);
    const createdAt = new Date(
      now - daysAgo * 24 * 60 * 60 * 1000 - Math.random() * 12 * 60 * 60 * 1000
    ).toISOString();

    sales.push({
      id: randomUUID(),
      productId: product.id,
      customerEmail:
        customers[Math.floor(Math.random() * customers.length)],
      amount: success
        ? product.price
        : Math.round(product.price * (0.5 + Math.random() * 0.5)),
      status: success ? "success" : "failed",
      paymentMethod: methods[Math.floor(Math.random() * methods.length)],
      createdAt,
    });
  }

  account.sales = sales;
  await writeDb(db);

  return { products: account.products.length, sales: sales.length };
}

// ─── Ventes ─────────────────────────────────────────────────────────────────

export async function getSales(userId: string): Promise<LocalSale[]> {
  const db = await readDb();
  return [...getAccount(db, userId).sales].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function addSale(
  userId: string,
  sale: Omit<LocalSale, "id" | "createdAt">
): Promise<LocalSale> {
  const db = await readDb();
  const account = getAccount(db, userId);
  const row: LocalSale = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    ...sale,
  };
  account.sales.push(row);
  await writeDb(db);
  return row;
}

export async function simulateRandomSale(
  userId: string
): Promise<LocalSale | null> {
  const products = await getProducts(userId);
  if (products.length === 0) return null;

  const product = products[Math.floor(Math.random() * products.length)];
  const status: LocalSaleStatus = Math.random() < 0.8 ? "success" : "failed";
  const methods = ["mobile_money", "card", "orange_money", "wave"];
  const paymentMethod =
    methods[Math.floor(Math.random() * methods.length)] ?? "mobile_money";

  const domains = ["gmail.com", "yahoo.fr", "outlook.com", "chariow.buyer"];
  const customerEmail = `client${Math.floor(Math.random() * 9000) + 1000}@${
    domains[Math.floor(Math.random() * domains.length)]
  }`;

  const amount =
    status === "success"
      ? product.price
      : Math.round(product.price * (0.5 + Math.random() * 0.5));

  return addSale(userId, {
    productId: product.id,
    customerEmail,
    amount,
    status,
    paymentMethod,
  });
}

// ─── Clients (agrégation CRM) ─────────────────────────────────────────────

export interface LocalClientRow {
  email: string;
  totalSpent: number;
  purchaseCount: number;
  status: "VIP" | "Standard";
  lastPurchaseAt: string;
}

export async function getClients(userId: string): Promise<LocalClientRow[]> {
  const sales = await getSales(userId);
  const successful = sales.filter((s) => s.status === "success");

  const byEmail = new Map<
    string,
    { total: number; count: number; lastAt: string }
  >();

  for (const sale of successful) {
    const email = sale.customerEmail;
    const existing = byEmail.get(email);
    if (!existing) {
      byEmail.set(email, {
        total: sale.amount,
        count: 1,
        lastAt: sale.createdAt,
      });
    } else {
      existing.total += sale.amount;
      existing.count += 1;
      if (new Date(sale.createdAt) > new Date(existing.lastAt)) {
        existing.lastAt = sale.createdAt;
      }
    }
  }

  return Array.from(byEmail.entries())
    .map(([email, data]) => ({
      email,
      totalSpent: data.total,
      purchaseCount: data.count,
      status: data.count > 2 ? ("VIP" as const) : ("Standard" as const),
      lastPurchaseAt: data.lastAt,
    }))
    .sort(
      (a, b) =>
        new Date(b.lastPurchaseAt).getTime() -
        new Date(a.lastPurchaseAt).getTime()
    );
}

// ─── Stats dashboard ────────────────────────────────────────────────────────

export interface LocalDashboardStats {
  totalRevenue: number;
  monthlySales: number;
  failureRate: number;
  recentSales: Array<LocalSale & { productTitle: string | null }>;
}

export async function getDashboardStatsFromSales(
  userId: string
): Promise<LocalDashboardStats> {
  const sales = await getSales(userId);
  const products = await getProducts(userId);
  const productMap = new Map(products.map((p) => [p.id, p.title]));

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const successful = sales.filter((s) => s.status === "success");
  const failed = sales.filter((s) => s.status === "failed");

  const totalRevenue = successful.reduce((sum, s) => sum + s.amount, 0);
  const monthlySales = successful.filter(
    (s) => new Date(s.createdAt) >= monthStart
  ).length;
  const failureRate =
    sales.length > 0 ? Math.round((failed.length / sales.length) * 100) : 0;

  const recentSales = sales.slice(0, 10).map((s) => ({
    ...s,
    productTitle: s.productId ? productMap.get(s.productId) ?? null : null,
  }));

  return { totalRevenue, monthlySales, failureRate, recentSales };
}
