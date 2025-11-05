"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { trpc } from "@/lib/trpc";
import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarFooter } from "@/components/ui/sidebar";
import { NavUser } from "@/components/nav-user";
import { useSession } from "@/lib/auth-client";

export function TeacherSidebar() {
  const { data: session } = useSession();
  const { data, isLoading } = trpc.teacher.getMyAssignments.useQuery();
  const pathname = usePathname();
  const search = useSearchParams();

  const userData = session?.user
    ? {
        name: session.user.name || "Guru",
        email: session.user.email,
        avatar: session.user.image || "/codeguide-logo.png",
      }
    : { name: "Guest", email: "guest@example.com", avatar: "/codeguide-logo.png" };

  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader>
        <div className="px-4 py-3">
          <div className="font-semibold">Teacher Workspace</div>
          <div className="text-xs text-muted-foreground">Manage objectives and grades</div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {isLoading && (
          <div className="px-4 py-2 text-sm text-muted-foreground">Loading assignments…</div>
        )}
        {data?.map((group: any) => (
          <div key={group.class.id} className="px-2 py-2">
            <div className="px-2 text-xs font-medium text-muted-foreground">
              {group.class.name} • Grade {group.class.grade}
            </div>
            <SidebarMenu>
              {group.subjects.map((subj: any) => {
                const objectivesHref = `/objectives/${subj.id}`;
                const gradesHref = `/grades/${group.class.id}/${subj.id}`;
                const summaryHref = `/summary/${group.class.id}?subject=${subj.id}`;
                return (
                  <SidebarMenuItem key={subj.assignmentId}>
                    <SidebarMenuButton asChild isActive={pathname?.includes(subj.id)}>
                      <div className="flex flex-col gap-1 py-2">
                        <div className="text-sm font-medium">{subj.name}</div>
                        <div className="flex gap-2 text-xs text-muted-foreground">
                          <Link href={objectivesHref} className="hover:underline">Objectives</Link>
                          <span>•</span>
                          <Link href={gradesHref} className="hover:underline">Grades</Link>
                          <span>•</span>
                          <Link href={summaryHref} className="hover:underline">Summary</Link>
                        </div>
                      </div>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </div>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={userData} />
      </SidebarFooter>
    </Sidebar>
  );
}
