import { TeacherSidebar } from "@/components/teacher-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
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

