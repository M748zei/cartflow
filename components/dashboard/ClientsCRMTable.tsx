import type { LocalClientRow } from "@/lib/local-db";
import { formatFcfa, formatDateFr } from "@/lib/format";

export function ClientsCRMTable({ rows }: { rows: LocalClientRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="card-panel py-16 text-center text-gray-500">
        Aucun client pour le moment. Simulez des ventes ou attendez vos
        premières transactions.
      </div>
    );
  }

  return (
    <div className="card-panel overflow-hidden p-0">
      <div className="border-b border-border-subtle px-6 py-4">
        <h2 className="text-lg font-semibold">Mini-CRM Clients</h2>
        <p className="mt-1 text-sm text-gray-500">
          Agrégation dynamique depuis l&apos;historique des ventes
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border-subtle text-gray-500">
              <th className="px-6 py-3 font-medium">Email</th>
              <th className="px-6 py-3 font-medium">Total dépensé</th>
              <th className="px-6 py-3 font-medium">Produits achetés</th>
              <th className="px-6 py-3 font-medium">Statut</th>
              <th className="px-6 py-3 font-medium">Dernier achat</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.email}
                className="border-b border-border-subtle/50 transition-colors hover:bg-white/[0.02]"
              >
                <td className="px-6 py-4 font-mono text-xs text-gray-300">
                  {row.email}
                </td>
                <td className="px-6 py-4 font-mono text-emerald">
                  {formatFcfa(row.totalSpent)}
                </td>
                <td className="px-6 py-4 font-mono text-gray-400">
                  {row.purchaseCount}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                      row.status === "VIP"
                        ? "bg-gold/15 text-gold shadow-glow-gold"
                        : "bg-white/5 text-gray-400"
                    }`}
                  >
                    {row.status}
                  </span>
                </td>
                <td className="px-6 py-4 font-mono text-xs text-gray-500">
                  {formatDateFr(row.lastPurchaseAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
