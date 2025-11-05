"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, Edit3, BarChart3, BookOpen, Users } from "lucide-react";
import Link from "next/link";
import { trpc } from "@/lib/trpc";
import { Skeleton } from "@/components/ui/skeleton";

export default function TeacherDashboard() {
  const { data: assignments, isLoading } = trpc.teacher.getTeacherAssignments.useQuery();

  const quickActions = [
    {
      title: "Manage Objectives",
      description: "Create and manage learning objectives for your subjects",
      icon: Target,
      href: "/(teacher)/objectives",
      color: "bg-blue-500",
    },
    {
      title: "Input Grades",
      description: "Enter grades for students in your classes",
      icon: Edit3,
      href: "/(teacher)/grades",
      color: "bg-green-500",
    },
    {
      title: "View Summary",
      description: "See grade summaries and statistics",
      icon: BarChart3,
      href: "/(teacher)/summary",
      color: "bg-purple-500",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Teacher Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back! Here's your teaching dashboard.
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {quickActions.map((action) => (
          <Card key={action.title} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {action.title}
              </CardTitle>
              <div className={`p-2 rounded-md ${action.color}`}>
                <action.icon className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground mb-4">
                {action.description}
              </p>
              <Button asChild size="sm" variant="outline" className="w-full">
                <Link href={action.href}>
                  Get Started
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* My Classes and Subjects */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            My Classes and Subjects
          </CardTitle>
          <CardDescription>
            Your assigned classes and subjects for this academic term
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <Skeleton className="h-8 w-24" />
                </div>
              ))}
            </div>
          ) : assignments && assignments.length > 0 ? (
            <div className="space-y-3">
              {assignments.map((assignment) => (
                <div
                  key={`${assignment.class?.id}-${assignment.subject?.id}`}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{assignment.class?.name}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{assignment.subject?.name}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/(teacher)/objectives/${assignment.subject?.id}`}>
                        <Target className="h-4 w-4 mr-1" />
                        Objectives
                      </Link>
                    </Button>
                    <Button asChild size="sm">
                      <Link href={`/(teacher)/grades/${assignment.class?.id}/${assignment.subject?.id}`}>
                        <Edit3 className="h-4 w-4 mr-1" />
                        Grades
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                No class assignments found. Please contact the administrator for assignments.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}