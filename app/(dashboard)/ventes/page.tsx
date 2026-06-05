import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { getDashboardStats, getClients, getProfile } from "@/lib/data/repository";
import { StatCard } from "@/components/dashboard/StatCard";
import { FintechTable } from "@/components/dashboard/FintechTable";
import { ClientsCRMTable } from "@/components/dashboard/ClientsCRMTable";
import { SimulateSaleButton } from "@/components/dashboard/SimulateSaleButton";
import { ChariowSyncButton } from "@/components/settings/ChariowSyncButton";
import { isLocalMode } from "@/lib/config";
import { formatFcfa } from "@/lib/format";
import { Banknote, ShoppingCart, AlertTriangle, Users } from "lucide-react";

export default async function VentesPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const stats = await getDashboardStats(user.id);
  const clients = await getClients(user.id);
  const profile = await getProfile(user.id);
  const hasApiKey = !!profile?.chariow_api_key;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Ventes &amp; Sync</h1>
          <p className="mt-1 text-gray-500">
            Suivi financier et synchronisation — vue avancée
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {hasApiKey && (
            <ChariowSyncButton
              endpoint="/api/sales/sync"
              idleLabel="Synchroniser les ventes"
              busyLabel="Synchronisation…"
              unit="ventes"
              countKey="salesImported"
            />
          )}
          {isLocalMode() && <SimulateSaleButton />}
        </div>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <StatCard
          label="Revenu total"
          value={formatFcfa(stats.totalRevenue)}
          hint="Ventes réussies"
          icon={Banknote}
        />
        <StatCard
          label="Ventes du mois"
          value={String(stats.monthlySales)}
          hint="Transactions réussies ce mois-ci"
          icon={ShoppingCart}
        />
        <StatCard
          label="Taux d'échec paiements"
          value={`${stats.failureRate}%`}
          hint="Mobile Money & cartes"
          icon={AlertTriangle}
          accent={stats.failureRate > 15 ? "gold" : "emerald"}
        />
      </div>

      <div className="mt-10">
        <h2 className="mb-4 text-lg font-semibold">Transactions récentes</h2>
        <FintechTable rows={stats.recentSales} />
      </div>

      <div className="mt-12">
        <h2 className="mb-4 text-lg font-semibold">Clients (mini-CRM)</h2>
        {clients.length === 0 ? (
          <div className="card-panel flex flex-col items-center py-16 text-center">
            <Users className="h-12 w-12 text-gray-600" />
            <p className="mt-4 text-gray-400">
              Les clients apparaîtront après vos premières ventes réussies
            </p>
          </div>
        ) : (
          <ClientsCRMTable rows={clients} />
        )}
      </div>
    </div>
  );
}
