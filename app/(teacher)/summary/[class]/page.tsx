"use client";

import { useParams, useSearchParams, useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMemo } from "react";

export default function ClassSummaryPage() {
  const params = useParams<{ class: string }>();
  const classId = params.class as string;
  const search = useSearchParams();
  const router = useRouter();
  const subjectParam = search.get("subject") || undefined;
  const term = search.get("term") || "Ganjil 2024/2025";

  const { data: assignments } = trpc.teacher.getMyAssignments.useQuery();
  const subjectsForClass = useMemo(() => {
    const group = assignments?.find((g: any) => g.class.id === classId);
    return group?.subjects ?? [];
  }, [assignments, classId]);

  const subjectId = subjectParam || subjectsForClass?.[0]?.id;
  const { data, isLoading } = trpc.teacher.getClassSummaries.useQuery(
    { classId, subjectId: subjectId ?? "00000000-0000-0000-0000-000000000000", academicTerm: term },
    { enabled: !!subjectId }
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Grade Summaries</CardTitle>
          <CardDescription>Per-student calculated metrics for the class.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <div className="w-64">
              <div className="text-xs text-muted-foreground mb-1">Subject</div>
              <Select
                value={subjectId}
                onValueChange={(v) => router.replace(`?subject=${v}&term=${encodeURIComponent(term)}`)}
              >
                <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                <SelectContent>
                  {subjectsForClass?.map((s: any) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {!subjectId && <div className="text-sm text-muted-foreground">Select a subject to view summaries.</div>}
          {subjectId && isLoading && <div>Loading…</div>}
          {subjectId && data && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.map((row: any) => (
                <div key={row.id} className="rounded-md border p-3 text-sm">
                  <div className="font-medium">{row.name}</div>
                  {row.summary ? (
                    <div className="text-muted-foreground">
                      Avg {Number(row.summary.averageScore)} • Grade {row.summary.grade} ({row.summary.predicate})
                    </div>
                  ) : (
                    <div className="text-muted-foreground">No summary yet</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

