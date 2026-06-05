import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { simulateDevSale } from "@/lib/data/repository";
import { isLocalMode } from "@/lib/config";

export async function POST() {
  if (!isLocalMode()) {
    return NextResponse.json(
      { error: "Route dev disponible en mode local uniquement" },
      { status: 403 }
    );
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const result = await simulateDevSale(user.id);

  if (!result.ok) {
    return NextResponse.json({ error: result.message }, { status: 422 });
  }

  return NextResponse.json({ message: result.message });
}
