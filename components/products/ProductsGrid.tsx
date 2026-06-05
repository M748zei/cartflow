"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Package, Compass, PenTool } from "lucide-react";
import { StudioFlowBar } from "@/components/shared/StudioFlowBar";
import { ideesUrl, creationUrl } from "@/lib/navigation/studio-links";
import {
  ProductSlideOver,
  type ProductDetail,
} from "@/components/products/ProductSlideOver";
import { ScoreBadge } from "@/components/products/ScoreBadge";
import { formatFcfa } from "@/lib/format";

export function ProductsGrid({ products }: { products: ProductDetail[] }) {
  const searchParams = useSearchParams();
  const [selected, setSelected] = useState<ProductDetail | null>(null);

  useEffect(() => {
    const id = searchParams.get("productId");
    if (!id) return;
    const match = products.find((p) => p.id === id);
    if (match) setSelected(match);
  }, [searchParams, products]);

  if (products.length === 0) {
    return (
      <div className="card-panel mt-10 flex flex-col items-center py-16 text-center">
        <Package className="h-12 w-12 text-gray-600" />
        <p className="mt-4 text-gray-400">
          Aucun produit n&apos;a été importé depuis votre boutique
        </p>
        <p className="mt-2 max-w-md text-sm text-gray-600">
          Lancez le Radar pour trouver une niche, créez un produit digital puis
          publiez-le ici.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={ideesUrl()} className="btn-primary gap-2 text-sm">
            <Compass className="h-4 w-4" />
            Radar à Opportunités
          </Link>
          <Link href={creationUrl()} className="btn-ghost gap-2 text-sm">
            <PenTool className="h-4 w-4" />
            Studio Création
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <StudioFlowBar
        current="produits"
        productId={selected?.id}
        className="mt-6"
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSelected(p)}
            className="card-panel card-hover group p-5 text-left focus:outline-none focus:ring-2 focus:ring-brand-purple/40"
          >
            {p.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={p.image_url}
                alt=""
                className="mb-4 h-32 w-full rounded-2xl object-cover"
              />
            )}
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold">{p.title}</h3>
              <ScoreBadge score={p.audit?.score ?? null} />
            </div>
            <p className="mt-2 font-mono text-sm text-emerald">
              {formatFcfa(Number(p.price))}
            </p>
            <p className="mt-3 inline-flex items-center gap-1 text-xs text-brand-pink/80 transition-colors group-hover:text-brand-pink">
              Ouvrir l&apos;atelier d&apos;optimisation IA →
            </p>
          </button>
        ))}
      </div>

      <ProductSlideOver product={selected} onClose={() => setSelected(null)} />
    </>
  );
}
