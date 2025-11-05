"use client";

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