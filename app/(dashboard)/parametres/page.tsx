import { getSessionUser } from "@/lib/auth/session";
import { getProfile } from "@/lib/data/repository";
import { isLocalMode } from "@/lib/config";
import { redirect } from "next/navigation";
import { SettingsForm } from "@/components/settings/SettingsForm";
import { PersonaForm } from "@/components/settings/PersonaForm";
import { ChariowSyncButton } from "@/components/settings/ChariowSyncButton";
import { RefreshCw } from "lucide-react";

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const profile = await getProfile(user.id);
  const local = isLocalMode();

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
    "http://localhost:3000";
  const webhookUrl = `${siteUrl}/api/webhooks/chariow`;

  return (
    <div>
      <h1 className="text-3xl font-semibold">Paramètres</h1>
      <p className="mt-1 text-gray-500">Configuration de votre compte CartFlow</p>

      <div className="card-panel mt-10 max-w-xl space-y-6">
        {local && (
          <div className="rounded-lg border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-gold">
            Mode local actif — données stockées dans{" "}
            <code className="font-mono text-xs">.data/cartflow.json</code>.
            Passez à Supabase en définissant{" "}
            <code className="font-mono text-xs">NEXT_PUBLIC_DATA_MODE=supabase</code>.
          </div>
        )}

        <div>
          <label className="text-sm text-gray-500">Email</label>
          <p className="mt-1 font-mono text-sm">
            {profile?.email ?? user.email}
          </p>
        </div>

        <SettingsForm
          initialStoreUrl={profile?.store_url ?? ""}
          initialApiKey={profile?.chariow_api_key ?? ""}
          webhookUrl={webhookUrl}
        />
      </div>

      <div className="card-panel mt-6 max-w-xl">
        <PersonaForm initialPersona={profile?.marketing_persona ?? ""} />
      </div>

      <div className="card-panel mt-6 max-w-xl">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4 text-emerald" />
          <h3 className="text-sm font-semibold">
            Synchronisation Chariow (API officielle)
          </h3>
        </div>
        {profile?.chariow_api_key ? (
          <>
            <p className="mt-2 text-xs text-gray-500">
              Réimporte votre catalogue depuis l&apos;API authentifiée Chariow
              (titres, prix et descriptions exacts). Remplace les produits
              actuels.
            </p>
            <div className="mt-4">
              <ChariowSyncButton
                endpoint="/api/products/sync"
                idleLabel="Re-synchroniser le catalogue"
                busyLabel="Synchronisation…"
                unit="produits"
                countKey="productsImported"
                variant="primary"
              />
            </div>
          </>
        ) : (
          <p className="mt-2 text-xs text-gray-500">
            Ajoutez votre clé API Chariow ci-dessus pour activer la
            synchronisation officielle (import catalogue et ventes fiables).
          </p>
        )}
      </div>
    </div>
  );
}
