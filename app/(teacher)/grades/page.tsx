"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit3, BookOpen, Users } from "lucide-react";
import Link from "next/link";
import { trpc } from "@/lib/trpc";
import { Skeleton } from "@/components/ui/skeleton";

export default function GradesPage() {
  const { data: assignments, isLoading } = trpc.teacher.getTeacherAssignments.useQuery();

  // Group assignments by class and subject for navigation
  const classSubjectPairs = assignments?.map((assignment) => ({
    class: assignment.class,
    subject: assignment.subject,
    classId: assignment.classId,
    subjectId: assignment.subjectId,
  })) || [];

  // Group by class
  const classesMap = new Map();
  classSubjectPairs.forEach((pair) => {
    if (!classesMap.has(pair.classId)) {
      classesMap.set(pair.classId, {
        class: pair.class,
        subjects: [],
      });
    }
    classesMap.get(pair.classId).subjects.push(pair.subject);
  });

  const classes = Array.from(classesMap.values());

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Grade Input</h1>
          <p className="text-muted-foreground">
            Enter and manage grades for your students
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
                    <p className="text-sm font-medium text-muted-foreground">Available Subjects:</p>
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
                      className="w-full justify-start"
                    >
                      <Link href={`/(teacher)/grades/${item.class.id}/${subject.id}`}>
                        <Edit3 className="h-4 w-4 mr-2" />
                        Grade {subject.name}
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
            <Edit3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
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