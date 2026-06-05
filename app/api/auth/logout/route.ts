import { NextResponse } from "next/server";
import { isLocalMode } from "@/lib/config";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  if (isLocalMode()) {
    const res = NextResponse.json({ ok: true });
    res.cookies.delete(SESSION_COOKIE);
    return res;
  }

  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
