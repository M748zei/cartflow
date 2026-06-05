export type SaleStatus = "success" | "failed";

export interface Profile {
  id: string;
  email: string;
  store_url: string | null;
  chariow_api_key: string | null;
  marketing_persona: string | null;
  created_at: string;
}

export interface AuditSubscores {
  clarity: number;
  desirability: number;
  trust: number;
  priceFit: number;
}

export interface AuditRewrite {
  title: string;
  hook: string;
  description: string;
}

export interface ProductAudit {
  score: number;
  critiques: string[];
  suggestions: string[];
  auditedAt: string;
  previousScore?: number;
  subscores?: AuditSubscores;
  potentialScore?: number;
  rewrite?: AuditRewrite;
}

export interface Product {
  id: string;
  user_id: string;
  chariow_product_id: string | null;
  title: string;
  description: string;
  price: number;
  image_url: string | null;
  audit: ProductAudit | null;
  created_at: string;
}

export interface GeneratedContent {
  id: string;
  user_id: string;
  product_id: string | null;
  kind: string;
  label: string;
  content: string;
  created_at: string;
}

export interface Sale {
  id: string;
  user_id: string;
  product_id: string | null;
  customer_email: string | null;
  amount: number;
  payment_method: string | null;
  status: SaleStatus;
  created_at: string;
}

export type CreationProductType = "ebook" | "formation" | "template" | "logiciel";

export interface CreationItem {
  id: string;
  title: string;
  description: string;
  content: string;
}

export interface CreationSection {
  id: string;
  title: string;
  description: string;
  content: string;
  items: CreationItem[];
}

export interface CreationPackage {
  coverPrompt: string;
  concepts: string[];
  recommendedPrice: number;
  description: string;
}

export interface CreationProject {
  id: string;
  user_id: string;
  product_type: CreationProductType;
  subject: string;
  title: string;
  tagline: string;
  sections: CreationSection[];
  package: CreationPackage | null;
  created_at: string;
  updated_at: string;
}

export interface SyncedProductInput {
  chariow_product_id: string | null;
  title: string;
  description: string;
  price: number;
  image_url: string | null;
}

export interface DashboardStats {
  totalRevenue: number;
  monthlySales: number;
  failureRate: number;
  recentSales: Array<
    Sale & {
      product_title?: string | null;
    }
  >;
}
