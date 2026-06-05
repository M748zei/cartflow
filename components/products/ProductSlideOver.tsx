"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { StudioBridgeActions } from "@/components/shared/StudioBridgeActions";
import { ImageUploadZone } from "@/components/shared/ImageUploadZone";
import { formatFcfa } from "@/lib/format";
import { AIAssistantPanel } from "@/components/ai/AIAssistantPanel";
import { ProductOptimizer } from "@/components/products/ProductOptimizer";
import { ScoreBadge } from "@/components/products/ScoreBadge";
import type { ProductAudit } from "@/lib/types/database";

export interface ProductDetail {
  id: string;
  title: string;
  price: number;
  image_url: string | null;
  description: string;
  chariow_product_id: string | null;
  audit: ProductAudit | null;
}

export function ProductSlideOver({
  product,
  onClose,
}: {
  product: ProductDetail | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [imageUrl, setImageUrl] = useState<string | null>(
    product?.image_url ?? null
  );

  useEffect(() => {
    setImageUrl(product?.image_url ?? null);
  }, [product?.id, product?.image_url]);

  async function applyProductImage(url: string) {
    if (!product) return;
    const res = await fetch(`/api/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_url: url }),
    });
    if (res.ok) {
      setImageUrl(url);
      router.refresh();
    }
  }

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [product, onClose]);

  return (
    <AnimatePresence>
      {product && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-2xl flex-col overflow-hidden border-l border-white/10 bg-abyss/95 backdrop-blur-2xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
          >
            {/* Halos lumineux — ambiance "logiciel de création" */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-pink/15 blur-3xl" />
              <div className="absolute -left-20 top-1/3 h-72 w-72 rounded-full bg-brand-purple/15 blur-3xl" />
              <div className="absolute bottom-0 right-1/4 h-64 w-64 rounded-full bg-brand-orange/10 blur-3xl" />
            </div>

            <div className="relative z-10 flex items-center justify-between border-b border-white/10 px-6 py-4">
              <h2 className="text-lg font-bold">
                <span className="gradient-text">Atelier produit</span>
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-2 text-gray-400 transition-colors hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative z-10 flex-1 overflow-y-auto p-6">
              <div className="mb-6">
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl}
                    alt=""
                    className="mb-3 h-40 w-full rounded-2xl object-cover"
                  />
                ) : (
                  <div className="mb-3 flex h-40 w-full items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] text-sm text-gray-500">
                    Aucun visuel produit
                  </div>
                )}
                <ImageUploadZone
                  compact
                  label="Importer un visuel"
                  onUploaded={applyProductImage}
                />
              </div>
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-xl font-semibold">{product.title}</h3>
                <ScoreBadge score={product.audit?.score ?? null} />
              </div>
              <p className="mt-2 font-mono text-2xl text-money">
                {formatFcfa(Number(product.price))}
              </p>
              {product.chariow_product_id && (
                <p className="mt-2 font-mono text-xs text-gray-600">
                  Chariow ID: {product.chariow_product_id}
                </p>
              )}

              <StudioBridgeActions
                productId={product.id}
                productTitle={product.title}
              />

              <div className="mt-6">
                <ProductOptimizer
                  productId={product.id}
                  initialTitle={product.title}
                  initialDescription={product.description}
                  initialPrice={Number(product.price)}
                  initialAudit={product.audit}
                />
              </div>

              <div className="mt-6">
                <AIAssistantPanel productId={product.id} />
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
