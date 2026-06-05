import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { getProducts } from "@/lib/data/repository";
import { StudioClient } from "@/components/studio/StudioClient";
import { Rocket, Sparkles, Compass, PenTool, Loader2 } from "lucide-react";
import { ideesUrl, creationUrl } from "@/lib/navigation/studio-links";

export default async function StudioPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const products = await getProducts(user.id);

  return (
    <div>
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-brand-gradient shadow-glow">
          <Rocket className="h-5 w-5 text-white" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">
          <span className="gradient-text">Studio Marketing</span>
        </h1>
      </div>
      <p className="mt-1 text-gray-400">
        Générez un kit de lancement complet pour chaque produit en un clic
      </p>

      {products.length === 0 ? (
        <div className="card-panel mt-10 flex flex-col items-center py-16 text-center">
          <Sparkles className="h-12 w-12 text-gray-600" />
          <p className="mt-4 text-gray-400">
            Aucun produit n&apos;a été importé depuis votre boutique
          </p>
          <p className="mt-2 max-w-md text-sm text-gray-600">
            Créez d&apos;abord un produit via le Radar ou le Studio Création,
            puis revenez lancer votre campagne.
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
      ) : (
        <Suspense
          fallback={
            <div className="card-panel mt-8 flex items-center justify-center gap-2 py-12 text-gray-400">
              <Loader2 className="h-5 w-5 animate-spin" />
              Chargement…
            </div>
          }
        >
          <StudioClient
            products={products.map((p) => ({ id: p.id, title: p.title }))}
          />
        </Suspense>
      )}
    </div>
  );
}
