import { Gauge } from "lucide-react";

export function scoreTone(score: number): {
  text: string;
  bg: string;
  border: string;
  dot: string;
} {
  if (score < 50) {
    return {
      text: "text-red-400",
      bg: "bg-red-500/10",
      border: "border-red-500/30",
      dot: "bg-red-500",
    };
  }
  if (score < 80) {
    return {
      text: "text-gold",
      bg: "bg-gold/10",
      border: "border-gold/30",
      dot: "bg-gold",
    };
  }
  return {
    text: "text-emerald",
    bg: "bg-emerald/10",
    border: "border-emerald/30",
    dot: "bg-emerald",
  };
}

export function ScoreBadge({
  score,
  size = "sm",
}: {
  score: number | null | undefined;
  size?: "sm" | "lg";
}) {
  if (score === null || score === undefined) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-white/5 px-2.5 py-1 text-xs text-gray-500">
        <Gauge className="h-3 w-3" />
        Non audité
      </span>
    );
  }

  const tone = scoreTone(score);

  if (size === "lg") {
    return (
      <span
        className={`inline-flex items-center gap-2 rounded-xl border ${tone.border} ${tone.bg} px-3 py-1.5 font-mono text-lg font-semibold ${tone.text}`}
      >
        {score}
        <span className="text-xs font-normal opacity-70">/100</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${tone.border} ${tone.bg} px-2.5 py-1 text-xs font-medium ${tone.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      Score {score}
    </span>
  );
}
