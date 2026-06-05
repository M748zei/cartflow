import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getProfile, importProductsFromChariowApi } from "@/lib/data/repository";

export async function POST() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const profile = await getProfile(user.id);
  const apiKey = profile?.chariow_api_key?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Aucune clé API Chariow configurée (Paramètres)" },
      { status: 400 }
    );
  }

  try {
    const count = await importProductsFromChariowApi(
      user.id,
      apiKey,
      profile?.store_url ?? ""
    );
    return NextResponse.json({ productsImported: count });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Échec de la synchronisation";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
