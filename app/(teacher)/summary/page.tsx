"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BarChart3, Users, BookOpen, TrendingUp, AlertCircle } from "lucide-react";
import Link from "next/link";
import { trpc } from "@/lib/trpc";
import { Skeleton } from "@/components/ui/skeleton";

export default function SummaryPage() {
  const { data: assignments, isLoading } = trpc.teacher.getTeacherAssignments.useQuery();

  // Group assignments by class
  const classesMap = new Map();
  assignments?.forEach((assignment) => {
    if (!classesMap.has(assignment.class?.id)) {
      classesMap.set(assignment.class?.id, {
        class: assignment.class,
        subjects: [],
      });
    }
    classesMap.get(assignment.class?.id).subjects.push(assignment.subject);
  });

  const classes = Array.from(classesMap.values());

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Grade Summaries</h1>
          <p className="text-muted-foreground">
            View comprehensive grade summaries and statistics for your classes
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                  <div className="space-y-2">
                    {[...Array(3)].map((_, j) => (
                      <div key={j} className="flex items-center gap-2">
                        <Skeleton className="h-3 w-16" />
                        <Skeleton className="h-3 w-12" />
                      </div>
                    ))}
                  </div>
                  <Skeleton className="h-8 w-full mt-4" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : classes.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {classes.map((item) => (
            <Card key={item.class.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">{item.class.name}</CardTitle>
                  </div>
                  <Badge variant="outline">{item.class.grade}</Badge>
                </div>
                <CardDescription>
                  Grade {item.class.grade} • {item.subjects.length} subjects
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Subjects:</span>
                    <span className="font-medium">{item.subjects.length}</span>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">Assigned Subjects:</p>
                    <div className="flex flex-wrap gap-1">
                      {item.subjects.map((subject) => (
                        <Badge key={subject.id} variant="outline" className="text-xs">
                          {subject.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  {item.subjects.map((subject) => (
                    <Button
                      key={subject.id}
                      asChild
                      size="sm"
                      variant="outline"
                      className="w-full justify-start"
                    >
                      <Link href={`/(teacher)/summary/${item.class.id}?subjectId=${subject.id}`}>
                        <BarChart3 className="h-4 w-4 mr-2" />
                        {subject.name} Summary
                      </Link>
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardHeader className="text-center">
            <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <CardTitle>No Class Assignments</CardTitle>
            <CardDescription>
              You don't have any class assignments yet. Please contact the administrator.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Quick Stats Cards */}
      {assignments && assignments.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Classes</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{classes.length}</div>
              <p className="text-xs text-muted-foreground">
                Assigned to your teaching
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Subjects</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{assignments.length}</div>
              <p className="text-xs text-muted-foreground">
                Across all classes
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Grade Levels</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {new Set(classes.map(c => c.class.grade)).size}
              </div>
              <p className="text-xs text-muted-foreground">
                Different grade levels
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Status</CardTitle>
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">Active</div>
              <p className="text-xs text-muted-foreground">
                Ready for grading
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}