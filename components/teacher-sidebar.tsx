"use client";

<<<<<<< HEAD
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
=======
import { ChevronUp, Target, Edit3, BarChart3, BookOpen, Users, Home, Settings } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuthSession } from "@/hooks/use-auth-session";
import { SignOutButton } from "@/components/auth-buttons";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { trpc } from "@/lib/trpc";
import { Skeleton } from "@/components/ui/skeleton";

export function TeacherSidebar() {
  const { user } = useAuthSession();
  const pathname = usePathname();

  const { data: assignments, isLoading } = trpc.teacher.getTeacherAssignments.useQuery();

  const isActive = (path: string) => {
    return pathname === path;
  };

  const menuItems = [
    {
      title: "Dashboard",
      icon: Home,
      url: "/(teacher)",
    },
    {
      title: "Learning",
      icon: Target,
      items: [
        {
          title: "Objectives",
          icon: BookOpen,
          url: "/(teacher)/objectives",
        },
      ],
    },
    {
      title: "Grading",
      icon: Edit3,
      items: [
        {
          title: "Grade Input",
          icon: Edit3,
          url: "/(teacher)/grades",
        },
        {
          title: "Grade Summary",
          icon: BarChart3,
          url: "/(teacher)/summary",
        },
      ],
    },
  ];

  return (
    <Sidebar variant="inset">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Teacher Portal</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.title}
                  >
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                  {item.items && (
                    <SidebarMenuSub>
                      {item.items.map((subItem) => (
                        <SidebarMenuSubItem key={subItem.title}>
                          <SidebarMenuSubButton
                            asChild
                            isActive={isActive(subItem.url)}
                          >
                            <Link href={subItem.url}>
                              <subItem.icon />
                              <span>{subItem.title}</span>
                            </Link>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Teacher's Classes and Subjects */}
        {!isLoading && assignments && assignments.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>My Classes & Subjects</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {assignments.map((assignment) => (
                  <SidebarMenuItem key={`${assignment.class?.id}-${assignment.subject?.id}`}>
                    <SidebarMenuButton tooltip={`${assignment.class?.name} - ${assignment.subject?.name}`}>
                      <Users className="h-4 w-4" />
                      <span className="text-sm">{assignment.class?.name}</span>
                      <span className="text-xs text-muted-foreground">- {assignment.subject?.name}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {isLoading && (
          <SidebarGroup>
            <SidebarGroupLabel>My Classes & Subjects</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {[...Array(3)].map((_, i) => (
                  <SidebarMenuItem key={i}>
                    <SidebarMenuButton>
                      <Skeleton className="h-4 w-4" />
                      <Skeleton className="h-4 w-24" />
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    {user?.name?.charAt(0).toUpperCase() || "T"}
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">{user?.name || "Teacher"}</span>
                    <span className="truncate text-xs">{user?.role || "Teacher"}</span>
                  </div>
                  <ChevronUp className="ml-auto size-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
                side="bottom"
                align="end"
                sideOffset={4}
              >
                <DropdownMenuItem asChild>
                  <Link href="/dashboard" className="cursor-pointer">
                    <Home className="mr-2 h-4 w-4" />
                    Main Dashboard
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <div className="cursor-pointer w-full">
                    <SignOutButton />
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
>>>>>>> ce793340ac7a112bf820fe6d4b0ffe1d37adbc32
