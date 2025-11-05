"use client";

import { useSession } from "@/lib/auth-client";
import { trpc } from "@/lib/trpc";
import { useMemo } from "react";

export function useAuthSession() {
  const { data: session, isPending, error } = useSession();
  const { data: userProfile } = trpc.admin.listTeachers.useQuery(
    {
      page: 1,
      limit: 1,
      search: session?.user?.email
    },
    {
      enabled: !!session?.user?.email,
      select: (data) => data.data[0]
    }
  );

  const user = useMemo(() => {
    if (!session?.user) return null;

    return {
      ...session.user,
      role: userProfile?.role || null,
      nip: userProfile?.nip || null,
      profile: userProfile || null,
    };
  }, [session, userProfile]);

  const isAuthenticated = !!user;
  const isAdmin = user?.role === "ADMIN";
  const isHomeroomTeacher = user?.role === "HOMEROOM_TEACHER";
  const isSubjectTeacher = user?.role === "SUBJECT_TEACHER";
  const isTeacher = isHomeroomTeacher || isSubjectTeacher;

  const hasRole = (roles: string[]) => {
    return user?.role ? roles.includes(user.role) : false;
  };

  const canAccessAdmin = hasRole(["ADMIN"]);
  const canAccessTeacher = hasRole(["HOMEROOM_TEACHER", "SUBJECT_TEACHER"]);

  return {
    user,
    isAuthenticated,
    isPending,
    error,
    isAdmin,
    isHomeroomTeacher,
    isSubjectTeacher,
    isTeacher,
    hasRole,
    canAccessAdmin,
    canAccessTeacher,
  };
}