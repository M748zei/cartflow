import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  accent?: "emerald" | "gold";
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = "emerald",
}: StatCardProps) {
  const glow =
    accent === "gold" ? "shadow-glow-gold" : "shadow-glow-emerald";
  const iconColor = accent === "gold" ? "text-gold" : "text-emerald";

  return (
    <div className={`card-panel ${glow}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p
            className={`mt-2 text-3xl font-mono font-semibold ${
              accent === "gold" ? "text-gold" : "text-money"
            }`}
          >
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-gray-600">{hint}</p>}
        </div>
        <div className="rounded-lg bg-white/5 p-2.5">
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
      </div>
    </div>
  );
}
