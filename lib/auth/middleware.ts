import { NextResponse, type NextRequest } from "next/server";
import { isLocalMode } from "@/lib/config";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { updateSession } from "@/lib/supabase/middleware";

function routeGuards(pathname: string) {
  const isAuthRoute =
    pathname.startsWith("/login") || pathname.startsWith("/register");
  const isDashboard =
    pathname.startsWith("/produits") ||
    pathname.startsWith("/idees") ||
    pathname.startsWith("/creation") ||
    pathname.startsWith("/studio") ||
    pathname.startsWith("/ventes") ||
    pathname.startsWith("/parametres") ||
    pathname.startsWith("/products") ||
    pathname.startsWith("/clients") ||
    pathname.startsWith("/settings");
  return { isAuthRoute, isDashboard };
}

export async function handleAuthMiddleware(request: NextRequest) {
  const { isAuthRoute, isDashboard } = routeGuards(
    request.nextUrl.pathname
  );

  if (isLocalMode()) {
    const userId = request.cookies.get(SESSION_COOKIE)?.value;
    const loggedIn = !!userId;

    if (!loggedIn && isDashboard) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }

    if (loggedIn && isAuthRoute) {
      const url = request.nextUrl.clone();
      url.pathname = "/produits";
      return NextResponse.redirect(url);
    }

    return NextResponse.next({ request });
  }

  return updateSession(request);
}
