import { Suspense } from "react";
import { getSessionUser } from "@/lib/auth/session";
import { getProducts } from "@/lib/data/repository";
import { ProductsGrid } from "@/components/products/ProductsGrid";
import { Loader2 } from "lucide-react";
import {
  GrowthHeader,
  type GrowthStats,
} from "@/components/products/GrowthHeader";
import { redirect } from "next/navigation";

export default async function ProduitsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const products = await getProducts(user.id);

  const items = products.map((p) => ({
    id: p.id,
    title: p.title,
    price: Number(p.price),
    image_url: p.image_url,
    description: p.description,
    chariow_product_id: p.chariow_product_id,
    audit: p.audit ?? null,
  }));

  const audited = items.filter((p) => p.audit);
  const averageScore =
    audited.length > 0
      ? Math.round(
          audited.reduce((sum, p) => sum + (p.audit?.score ?? 0), 0) /
            audited.length
        )
      : null;
  const atRisk = audited.filter((p) => (p.audit?.score ?? 100) < 50).length;
  const lowest = [...audited].sort(
    (a, b) => (a.audit?.score ?? 0) - (b.audit?.score ?? 0)
  )[0];

  const stats: GrowthStats = {
    total: items.length,
    audited: audited.length,
    averageScore,
    atRisk,
    quickWin: lowest
      ? { title: lowest.title, score: lowest.audit?.score ?? 0 }
      : null,
  };

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">
        <span className="gradient-text">Mes Produits</span>
      </h1>
      <p className="mt-1 text-gray-400">
        Optimisez chaque fiche pour maximiser vos conversions
      </p>

      {items.length > 0 && <GrowthHeader stats={stats} />}

      <Suspense
        fallback={
          <div className="card-panel mt-8 flex items-center justify-center gap-2 py-12 text-gray-400">
            <Loader2 className="h-5 w-5 animate-spin" />
            Chargement…
          </div>
        }
      >
        <ProductsGrid products={items} />
      </Suspense>
    </div>
  );
}
