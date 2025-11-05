"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, GraduationCap, BookOpen, Building } from "lucide-react";
import { trpc } from "@/lib/trpc";

export default function SuperadminDashboard() {
  const { data: classesData, isLoading: classesLoading } = trpc.admin.listClasses.useQuery({
    page: 1,
    limit: 1,
  });

  const { data: teachersData, isLoading: teachersLoading } = trpc.admin.listTeachers.useQuery({
    page: 1,
    limit: 1,
  });

  const { data: studentsData, isLoading: studentsLoading } = trpc.admin.listStudents.useQuery({
    page: 1,
    limit: 1,
  });

  const { data: subjectsData, isLoading: subjectsLoading } = trpc.admin.listSubjects.useQuery({
    page: 1,
    limit: 1,
  });

  const statsCards = [
    {
      title: "Total Classes",
      value: classesData?.total || 0,
      description: "Active classes this academic year",
      icon: Building,
      loading: classesLoading,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      title: "Total Teachers",
      value: teachersData?.total || 0,
      description: "Registered teachers",
      icon: GraduationCap,
      loading: teachersLoading,
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
    {
      title: "Total Students",
      value: studentsData?.total || 0,
      description: "Enrolled students",
      icon: Users,
      loading: studentsLoading,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
    },
    {
      title: "Total Subjects",
      value: subjectsData?.total || 0,
      description: "Available subjects",
      icon: BookOpen,
      loading: subjectsLoading,
      color: "text-orange-600",
      bgColor: "bg-orange-50",
    },
  ];

  return (
    <div className="flex-1 space-y-4">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Admin Dashboard</h2>
        <p className="text-muted-foreground">
          Manage your school's report card system
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statsCards.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <div className={`p-2 rounded-md ${stat.bgColor}`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stat.loading ? (
                  <div className="h-8 w-16 bg-gray-200 animate-pulse rounded" />
                ) : (
                  stat.value.toLocaleString()
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Common administrative tasks
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">Add New Class</span>
              <Badge variant="outline">Classes</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Register Teacher</span>
              <Badge variant="outline">Teachers</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Enroll Student</span>
              <Badge variant="outline">Students</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Create Subject</span>
              <Badge variant="outline">Subjects</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Status</CardTitle>
            <CardDescription>
              Current system information
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">Database</span>
              <Badge variant="default" className="bg-green-100 text-green-800">
                Connected
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Authentication</span>
              <Badge variant="default" className="bg-green-100 text-green-800">
                Active
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">API Status</span>
              <Badge variant="default" className="bg-green-100 text-green-800">
                Online
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Last Backup</span>
              <Badge variant="outline">
                Today
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              Latest system updates
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-sm space-y-2">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full" />
                <span className="text-muted-foreground">System initialized</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full" />
                <span className="text-muted-foreground">Database schema created</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full" />
                <span className="text-muted-foreground">Authentication configured</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-orange-500 rounded-full" />
                <span className="text-muted-foreground">tRPC API deployed</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}