import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { HUB_SESSION_COOKIE } from "@/lib/hub/auth";

const PUBLIC_PATHS = new Set(["/", "/login", "/partner/login"]);

function isPublicPath(pathname: string) {
  if (PUBLIC_PATHS.has(pathname)) return true;
  if (pathname === "/workbench" || pathname.startsWith("/workbench/")) {
    return true;
  }
  if (pathname === "/hub" || pathname.startsWith("/hub/")) {
    return true;
  }
  if (pathname === "/seller" || pathname.startsWith("/seller/")) {
    return true;
  }
  return false;
}

function isProtectedPath(pathname: string) {
  return (
    pathname.startsWith("/products") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/reseller") ||
    pathname.startsWith("/warehouse") ||
    pathname.startsWith("/app")
  );
}

function isHubPartnerPath(pathname: string) {
  return (
    pathname === "/partner/catalog" || pathname.startsWith("/partner/catalog/")
  );
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const { pathname } = request.nextUrl;

  // Hub partner portal: require server session cookie (independent of Supabase).
  if (isHubPartnerPath(pathname)) {
    const token = request.cookies.get(HUB_SESSION_COOKIE)?.value;
    if (!token) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/partner/login";
      redirectUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(redirectUrl);
    }
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    // Allow local UI to load; protected data queries will still fail clearly.
    return supabaseResponse;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtectedPath(pathname)) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.searchParams.set("next", pathname);
    const redirect = NextResponse.redirect(redirectUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirect.cookies.set(cookie);
    });
    return redirect;
  }

  if (user && pathname === "/login") {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/products";
    redirectUrl.search = "";
    const redirect = NextResponse.redirect(redirectUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirect.cookies.set(cookie);
    });
    return redirect;
  }

  if (!user && !isPublicPath(pathname) && !isProtectedPath(pathname)) {
    return supabaseResponse;
  }

  return supabaseResponse;
}
