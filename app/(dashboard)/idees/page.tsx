import { redirect } from "next/navigation";
import { Compass } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { DeepRadarClient } from "@/components/radar/DeepRadarClient";

export default async function IdeesPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <div>
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-brand-gradient shadow-glow">
          <Compass className="h-5 w-5 text-white" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">
          <span className="gradient-text">Radar à Opportunités</span>
        </h1>
      </div>
      <p className="mt-1 max-w-2xl text-gray-400">
        Étude de marché IA en profondeur — détectez des niches info digitales
        ultra-rentables (E-book, Formation, Template) sans logiciel ni SaaS.
      </p>

      <DeepRadarClient />
    </div>
  );
}
