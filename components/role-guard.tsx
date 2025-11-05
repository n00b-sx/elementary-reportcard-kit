"use client";

import { useAuthSession } from "@/hooks/use-auth-session";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, AlertTriangle } from "lucide-react";
import Link from "next/link";

interface RoleGuardProps {
  children: ReactNode;
  allowedRoles: string[];
  fallback?: ReactNode;
  redirectTo?: string;
}

export function RoleGuard({
  children,
  allowedRoles,
  fallback,
  redirectTo
}: RoleGuardProps) {
  const { user, isAuthenticated, isPending, hasRole } = useAuthSession();
  const router = useRouter();

  useEffect(() => {
    if (!isPending && !isAuthenticated) {
      router.push(`/sign-in?redirect=${encodeURIComponent(window.location.pathname)}`);
    }
  }, [isAuthenticated, isPending, router]);

  useEffect(() => {
    if (!isPending && isAuthenticated && !hasRole(allowedRoles)) {
      if (redirectTo) {
        router.push(redirectTo);
      }
    }
  }, [isAuthenticated, isPending, hasRole, allowedRoles, redirectTo, router]);

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect automatically
  }

  if (!hasRole(allowedRoles)) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md mx-4">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900">
              Access Denied
            </CardTitle>
            <CardDescription>
              You don't have permission to access this page.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600 text-center">
              Your current role: <span className="font-medium">{user?.role}</span>
            </p>
            <p className="text-sm text-gray-600 text-center">
              Required roles: <span className="font-medium">{allowedRoles.join(", ")}</span>
            </p>
            <div className="flex flex-col gap-2 pt-4">
              <Button asChild variant="default" className="w-full">
                <Link href="/dashboard">Go to Dashboard</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link href="/sign-in">Sign In with Different Account</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}

// Specific role guards for convenience
export function AdminGuard({ children }: { children: ReactNode }) {
  return (
    <RoleGuard
      allowedRoles={["ADMIN"]}
      redirectTo="/dashboard"
    >
      {children}
    </RoleGuard>
  );
}

export function TeacherGuard({ children }: { children: ReactNode }) {
  return (
    <RoleGuard
      allowedRoles={["HOMEROOM_TEACHER", "SUBJECT_TEACHER"]}
      redirectTo="/dashboard"
    >
      {children}
    </RoleGuard>
  );
}