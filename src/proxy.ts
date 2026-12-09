import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";

/**
 * Optimistic check only (Next.js 16 "proxy", formerly middleware): sends
 * visitors without a session cookie to /login. The real authorization runs on
 * the server for every page and action (src/lib/auth/session.ts).
 */
const public_paths = ["/login", "/register", "/forgot_password", "/reset_password"];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const is_public = public_paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  const has_session_cookie = Boolean(getSessionCookie(request));

  if (!is_public && !has_session_cookie) {
    const login_url = new URL("/login", request.url);
    if (pathname !== "/" && pathname !== "/dashboard") login_url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login_url);
  }
  return NextResponse.next();
}

export const config = {
  // Everything except auth API, Next internals and static files.
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};
