import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { checkImageQuota } from "@/lib/services/image-quota";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  const quota = await checkImageQuota(user.id);
  return NextResponse.json({ quota });
}
