"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Plus, Target } from "lucide-react";
import Link from "next/link";
import { trpc } from "@/lib/trpc";
import { Skeleton } from "@/components/ui/skeleton";

export default function ObjectivesPage() {
  const { data: assignments, isLoading } = trpc.teacher.getTeacherAssignments.useQuery();

  // Group assignments by subject
  const subjectsMap = new Map();
  assignments?.forEach((assignment) => {
    if (!subjectsMap.has(assignment.subject?.id)) {
      subjectsMap.set(assignment.subject?.id, {
        subject: assignment.subject,
        classes: [],
      });
    }
    subjectsMap.get(assignment.subject?.id).classes.push(assignment.class);
  });

  const subjects = Array.from(subjectsMap.values());

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Learning Objectives</h1>
          <p className="text-muted-foreground">
            Manage learning objectives for your subjects and classes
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
                <div className="space-y-2">
                  {[...Array(3)].map((_, j) => (
                    <Skeleton key={j} className="h-3 w-20" />
                  ))}
                </div>
                <Skeleton className="h-8 w-full mt-4" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : subjects.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {subjects.map((item) => (
            <Card key={item.subject.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">{item.subject.name}</CardTitle>
                  </div>
                  <Badge variant="secondary">{item.subject.code}</Badge>
                </div>
                {item.subject.description && (
                  <CardDescription>{item.subject.description}</CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">
                    Classes ({item.classes.length}):
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {item.classes.map((cls) => (
                      <Badge key={cls.id} variant="outline" className="text-xs">
                        {cls.name}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  {item.classes.map((cls) => (
                    <Button
                      key={cls.id}
                      asChild
                      size="sm"
                      variant="outline"
                      className="w-full justify-start"
                    >
                      <Link href={`/(teacher)/objectives/${item.subject.id}?classId=${cls.id}`}>
                        <Target className="h-4 w-4 mr-2" />
                        {cls.name} Objectives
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
            <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <CardTitle>No Subject Assignments</CardTitle>
            <CardDescription>
              You don't have any subject assignments yet. Please contact the administrator.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}