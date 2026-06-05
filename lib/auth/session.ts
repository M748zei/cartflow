import { cookies } from "next/headers";
import { isLocalMode } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { localGetUser } from "@/lib/local/store";
import { SESSION_COOKIE } from "@/lib/auth/constants";

export { SESSION_COOKIE };

export interface SessionUser {
  id: string;
  email: string;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  if (isLocalMode()) {
    const cookieStore = cookies();
    const userId = cookieStore.get(SESSION_COOKIE)?.value;
    if (!userId) return null;

    const user = await localGetUser(userId);
    return user
      ? { id: user.id, email: user.email }
      : { id: userId, email: "demo@cartflow.local" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;
  return { id: user.id, email: user.email ?? "" };
}

export async function setLocalSession(userId: string): Promise<void> {
  const cookieStore = cookies();
  cookieStore.set(SESSION_COOKIE, userId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearLocalSession(): Promise<void> {
  const cookieStore = cookies();
  cookieStore.delete(SESSION_COOKIE);
}
