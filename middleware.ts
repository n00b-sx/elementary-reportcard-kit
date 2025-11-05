import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Public routes that don't require authentication
const publicRoutes = ["/", "/sign-in", "/sign-up", "/api/auth"];

// Prefixes that require authentication (role checks disabled in middleware)
const protectedPrefixes = ["/(superadmin)", "/(teacher)", "/api/admin", "/api/teacher"];

function isPublic(pathname: string) {
  return publicRoutes.some((route) => pathname.startsWith(route));
}

function requiresAuth(pathname: string) {
  return protectedPrefixes.some((prefix) => pathname.startsWith(prefix));
}

function hasSessionCookie(request: NextRequest) {
  const cookieHeader = request.headers.get("cookie") || "";
  // Matches "better-auth.session_token" or "__Secure-better-auth.session_token"
  return /(?:^|; )(__Secure-)?better-auth\.session_token=/.test(cookieHeader);
}

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isPublic(pathname)) {
    return NextResponse.next();
  }

  if (requiresAuth(pathname) && !hasSessionCookie(request)) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|public).*)",
  ],
};
