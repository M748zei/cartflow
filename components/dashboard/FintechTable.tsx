import { StatusPill } from "@/components/dashboard/StatusPill";
import { formatFcfa, formatDateFr } from "@/lib/format";
import type { SaleStatus } from "@/lib/types/database";

export interface TransactionRow {
  id: string;
  customer_email: string | null;
  amount: number;
  payment_method: string | null;
  status: SaleStatus;
  created_at: string;
  product_title?: string | null;
}

export function FintechTable({ rows }: { rows: TransactionRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="card-panel py-16 text-center text-gray-500">
        Aucune transaction pour le moment. Les ventes apparaîtront via Magic
        Sync ou les webhooks Chariow.
      </div>
    );
  }

  return (
    <div className="card-panel overflow-hidden p-0">
      <div className="border-b border-border-subtle px-6 py-4">
        <h2 className="text-lg font-semibold">Transactions récentes</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border-subtle text-gray-500">
              <th className="px-6 py-3 font-medium">Client</th>
              <th className="px-6 py-3 font-medium">Produit</th>
              <th className="px-6 py-3 font-medium">Montant</th>
              <th className="px-6 py-3 font-medium">Paiement</th>
              <th className="px-6 py-3 font-medium">Statut</th>
              <th className="px-6 py-3 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className="border-b border-border-subtle/50 transition-colors hover:bg-white/[0.02]"
              >
                <td className="px-6 py-4 font-mono text-xs text-gray-400">
                  {row.customer_email ?? "—"}
                </td>
                <td className="px-6 py-4 text-gray-300">
                  {row.product_title ?? "—"}
                </td>
                <td className="px-6 py-4 font-mono text-emerald">
                  {formatFcfa(row.amount)}
                </td>
                <td className="px-6 py-4 capitalize text-gray-500">
                  {row.payment_method?.replace("_", " ") ?? "—"}
                </td>
                <td className="px-6 py-4">
                  <StatusPill status={row.status} />
                </td>
                <td className="px-6 py-4 font-mono text-xs text-gray-500">
                  {formatDateFr(row.created_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
