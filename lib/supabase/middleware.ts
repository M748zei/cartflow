import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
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

  if (!user && isDashboard) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // Connecté : rediriger login/register vers le dashboard, mais laisser / visible
  if (user && isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/produits";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
