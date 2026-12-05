import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { authConfig, sessionCookie } from "@/features/auth/config";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const config = process.env.APP_DATA_MODE === "supabase" ? authConfig() : null;
  if (!config || !request.cookies.getAll().some(({ name }) => name === sessionCookie || name.startsWith(sessionCookie + "."))) {
    return response;
  }

  const client = createServerClient(config.url, config.key, {
    cookieOptions: config.cookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (updates) => {
        for (const { name, value } of updates) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of updates) response.cookies.set(name, value, options);
      },
    },
  });
  const { data: { user } } = await client.auth.getUser();
  if (!user && !request.nextUrl.pathname.startsWith("/connexion")) {
    const redirect = NextResponse.redirect(new URL("/connexion?etat=session-expiree", request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    response = redirect;
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/agenda/:path*", "/lieux/:path*", "/signalements/:path*", "/compte/:path*",
    "/administration/:path*", "/connexion/:path*", "/activation/:path*"],
};
