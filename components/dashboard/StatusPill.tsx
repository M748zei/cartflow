import type { SaleStatus } from "@/lib/types/database";

export function StatusPill({ status }: { status: SaleStatus }) {
  const isSuccess = status === "success";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
        isSuccess
          ? "bg-emerald/10 text-emerald"
          : "bg-red-500/10 text-red-400"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isSuccess ? "bg-emerald" : "bg-red-400"
        }`}
      />
      {isSuccess ? "Succès" : "Échec"}
    </span>
  );
}
