/**
 * Mode local : données en fichier JSON, auth par cookie.
 * Passez NEXT_PUBLIC_DATA_MODE=supabase quand Supabase est prêt.
 */
export function isLocalMode(): boolean {
  const mode = process.env.NEXT_PUBLIC_DATA_MODE;
  if (mode === "supabase") return false;
  if (mode === "local") return true;
  // Par défaut : local si pas d'URL Supabase configurée
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  return !url || url === "disabled";
}
