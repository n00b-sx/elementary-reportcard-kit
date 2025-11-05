"use client";

import { useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { trpc } from "@/lib/trpc";
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { z } from "zod";
import { toast } from "sonner";
import { calculateGradeBreakdown, isValidScore } from "@/utils/gradeCalculator";

const scoreSchema = z.number().min(0).max(100);

type RowData = {
  studentId: string;
  studentName: string;
  scores: Record<string, number | undefined>; // objectiveId -> score
  dirty?: boolean;
};

export default function ClassGradesPage() {
  const params = useParams<{ class: string; subject: string }>();
  const classId = params.class as string;
  const subjectId = params.subject as string;
  const search = useSearchParams();
  const academicTerm = search.get("term") || "Ganjil 2024/2025";

  const { data, isLoading } = trpc.teacher.getClassGrades.useQuery({ classId, subjectId, academicTerm });
  const utils = trpc.useUtils();
  const submitGrades = trpc.teacher.submitGrades.useMutation({
    onSuccess: async () => {
      await utils.teacher.getClassGrades.invalidate({ classId, subjectId, academicTerm });
      toast.success("Grades saved");
    },
    onError: (e) => toast.error(e.message || "Failed to save grades"),
  });

  const objectives = data?.objectives ?? [];
  const initialRows: RowData[] = useMemo(() => {
    return (data?.gradeMatrix ?? []).map((row: any) => {
      const scores: Record<string, number | undefined> = {};
      for (const obj of objectives) {
        const existing = row.grades[obj.id]?.score;
        scores[obj.id] = existing !== undefined ? Number(existing) : undefined;
      }
      return { studentId: row.student.id, studentName: row.student.name, scores };
    });
  }, [data]);

  const [rows, setRows] = useState<RowData[]>(initialRows);

  // Keep state in sync when data changes
  if (rows.length === 0 && initialRows.length > 0) {
    setRows(initialRows);
  }

  const columns: ColumnDef<RowData>[] = useMemo(() => {
    const base: ColumnDef<RowData>[] = [
      { header: "Student", accessorKey: "studentName", cell: ({ row }) => row.original.studentName },
    ];
    const objectiveCols: ColumnDef<RowData>[] = objectives.map((obj: any) => ({
      id: obj.id,
      header: () => (
        <div className="min-w-28">
          <div className="font-medium">{obj.code}</div>
          <div className="text-xs text-muted-foreground">{obj.scope}</div>
        </div>
      ),
      cell: ({ row }) => {
        const value = row.original.scores[obj.id];
        const hasError = value !== undefined && !isValidScore(Number(value));
        return (
          <div className="min-w-24">
            <Input
              inputMode="decimal"
              defaultValue={value === undefined ? "" : String(value)}
              onChange={(e) => {
                const v = e.target.value === "" ? undefined : Number(e.target.value);
                if (v !== undefined && Number.isNaN(v)) return;
                setRows((prev) =>
                  prev.map((r) =>
                    r.studentId === row.original.studentId
                      ? { ...r, scores: { ...r.scores, [obj.id]: v }, dirty: true }
                      : r
                  )
                );
              }}
              className={hasError ? "border-destructive" : ""}
              placeholder="-"
            />
            {hasError && <div className="mt-1 text-[10px] text-destructive">0–100</div>}
          </div>
        );
      },
    }));
    return [...base, ...objectiveCols];
  }, [objectives, rows]);

  const table = useReactTable({ data: rows, columns, getCoreRowModel: getCoreRowModel() });

  async function saveAll() {
    const invalid = rows.flatMap((r) =>
      Object.values(r.scores).filter((v) => v !== undefined && !scoreSchema.safeParse(Number(v)).success)
    );
    if (invalid.length > 0) {
      toast.error("Please fix invalid scores (0–100)");
      return;
    }

    // Optimistic: snapshot
    const snapshot = rows.map((r) => ({ ...r, scores: { ...r.scores } }));
    try {
      // Submit per student
      for (const r of rows) {
        if (!r.dirty) continue;
        const objectiveScores = Object.entries(r.scores)
          .filter(([_, v]) => v !== undefined)
          .map(([objectiveId, v]) => ({ objectiveId, score: Number(v), notes: undefined as string | undefined }));
        await submitGrades.mutateAsync({ studentId: r.studentId, subjectId, academicTerm, objectiveScores });
      }
      // Clear dirty flags
      setRows((prev) => prev.map((r) => ({ ...r, dirty: false })));
    } catch (e) {
      // Rollback
      setRows(snapshot);
    }
  }

  const preview = useMemo(() => {
    // Build fake objectives array for util
    const objs = objectives.map((o: any) => ({ id: o.id, scope: o.scope, code: o.code, description: o.description, weight: Number(o.weight ?? 1) }));
    // Overall preview averages per class (simple)
    const perStudent = rows.map((r) => {
      const numericScores: Record<string, number> = {};
      for (const [k, v] of Object.entries(r.scores)) if (v !== undefined) numericScores[k] = Number(v);
      const breakdown = calculateGradeBreakdown(objs, numericScores);
      return { name: r.studentName, overall: breakdown.overall };
    });
    return perStudent;
  }, [rows, objectives]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Class Grades</CardTitle>
          <CardDescription>Enter scores per objective. Inline validated, save in batch.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading && <div>Loading…</div>}
          {!isLoading && (
            <div className="w-full overflow-auto">
              <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((hg) => (
                    <TableRow key={hg.id}>
                      {hg.headers.map((h) => (
                        <TableHead key={h.id}>{h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}</TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {table.getRowModel().rows.map((r) => (
                    <TableRow key={r.id}>
                      {r.getVisibleCells().map((c) => (
                        <TableCell key={c.id}>{flexRender(c.column.columnDef.cell, c.getContext())}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          <div className="mt-4 flex items-center gap-2">
            <Button onClick={saveAll} disabled={submitGrades.isPending}>{submitGrades.isPending ? "Saving…" : "Save All"}</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Grade Preview</CardTitle>
          <CardDescription>Average and letter grade preview per student.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {preview.map((p) => (
              <div key={p.name} className="rounded-md border p-3 text-sm">
                <div className="font-medium">{p.name}</div>
                <div className="text-muted-foreground">Avg {p.overall.average} • Grade {p.overall.grade} ({p.overall.predicate})</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

