import { isLocalMode } from "@/lib/config";

export function LocalModeBanner() {
  if (!isLocalMode()) return null;

  return (
    <div className="mb-6 rounded-lg border border-emerald/20 bg-emerald/5 px-4 py-2.5 text-sm text-emerald">
      Mode local — aucune connexion Supabase requise. Magic Sync et données
      sont persistées dans <span className="font-mono text-xs">.data/</span>.
    </div>
  );
}
