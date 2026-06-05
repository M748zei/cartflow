import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { CreationStudio } from "@/components/creation/CreationStudio";
import { PenTool, Loader2 } from "lucide-react";

export default async function CreationPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <div>
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-brand-gradient shadow-glow">
          <PenTool className="h-5 w-5 text-white" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">
          <span className="gradient-text">Studio Création</span>
        </h1>
      </div>
      <p className="mt-1 text-gray-400">
        Concevez un produit digital de A à Z, prêt à publier sur Chariow
      </p>

      <Suspense
        fallback={
          <div className="card-panel mt-8 flex items-center justify-center gap-2 py-16 text-gray-400">
            <Loader2 className="h-5 w-5 animate-spin" />
            Chargement du studio…
          </div>
        }
      >
        <CreationStudio />
      </Suspense>
    </div>
  );
}
