import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { userProfile } from "@/db/schema/report-card";
import { eq } from "drizzle-orm";

// Define protected routes and required roles
const protectedRoutes = {
  "/(superadmin)": ["ADMIN"],
  "/(teacher)": ["HOMEROOM_TEACHER", "SUBJECT_TEACHER"],
  "/api/admin": ["ADMIN"],
  "/api/teacher": ["HOMEROOM_TEACHER", "SUBJECT_TEACHER"],
};

// Public routes that don't require authentication
const publicRoutes = [
  "/",
  "/sign-in",
  "/sign-up",
  "/api/auth",
];

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip middleware for public routes
  if (publicRoutes.some(route => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // Check if user is authenticated
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.user) {
    // Redirect to sign-in for unauthenticated users
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(signInUrl);
  }

  // Get user profile with role
  const user = await db.query.userProfile.findFirst({
    where: eq(userProfile.id, session.user.id),
  });

  if (!user) {
    // User exists but no profile - redirect to sign-in with error
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("error", "profile_not_found");
    return NextResponse.redirect(signInUrl);
  }

  // Check role-based access for protected routes
  for (const [routePattern, requiredRoles] of Object.entries(protectedRoutes)) {
    // Convert Next.js route pattern to regex
    const routeRegex = new RegExp(
      "^" + routePattern.replace(/\[.*?\]/g, ".*").replace(/\//g, "\\/") + ".*$"
    );

    if (routeRegex.test(pathname)) {
      if (!requiredRoles.includes(user.role)) {
        // User doesn't have required role
        const unauthorizedUrl = new URL("/unauthorized", request.url);
        unauthorizedUrl.searchParams.set("required", requiredRoles.join(","));
        return NextResponse.redirect(unauthorizedUrl);
      }
    }
  }

  // Add user role and profile to headers for client-side access
  const response = NextResponse.next();
  response.headers.set("x-user-role", user.role);
  response.headers.set("x-user-id", user.id);

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public (public files)
     */
    "/((?!_next/static|_next/image|favicon.ico|public).*)",
  ],
};