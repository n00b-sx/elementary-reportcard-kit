<<<<<<< HEAD
import { TeacherSidebar } from "@/components/teacher-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
=======
import { TeacherGuard } from "@/components/role-guard";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { TeacherSidebar } from "@/components/teacher-sidebar";
import { Separator } from "@/components/ui/separator";
>>>>>>> ce793340ac7a112bf820fe6d4b0ffe1d37adbc32

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
<<<<<<< HEAD
    <SidebarProvider>
      <TeacherSidebar />
      <main className="flex-1 p-4 md:p-6">
        <div className="mb-4">
          <SidebarTrigger />
        </div>
        {children}
      </main>
    </SidebarProvider>
  );
}

=======
    <TeacherGuard>
      <SidebarProvider>
        <TeacherSidebar />
        <SidebarInset>
          <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
            <div className="flex items-center gap-2 px-4">
              <SidebarTrigger className="-ml-1" />
              <Separator orientation="vertical" className="mr-2 h-4" />
              <h1 className="text-lg font-semibold">Teacher Dashboard</h1>
            </div>
          </header>
          <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TeacherGuard>
  );
}
>>>>>>> ce793340ac7a112bf820fe6d4b0ffe1d37adbc32
