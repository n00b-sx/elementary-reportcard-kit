"use client";

<<<<<<< HEAD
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
=======
import { useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  createColumnHelper,
  type ColumnDef,
  type SortingState,
  type ColumnFiltersState,
} from "@tanstack/react-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Save,
  Upload,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Edit3,
  Eye,
  Calculator,
  FileText,
  Search,
  Download,
  ArrowUpDown,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Skeleton } from "@/components/ui/skeleton";
import {
  validateGradeInput,
  formatScore,
  getScoreColor,
  getScoreBgColor,
  calculateWeightedAverage,
} from "@/utils/gradeCalculator";

// Form validation schema for grade input
const gradeFormSchema = z.object({
  score: z.number().min(0, "Score cannot be negative").max(100, "Score cannot exceed 100"),
  notes: z.string().optional(),
});

type GradeFormValues = z.infer<typeof gradeFormSchema>;

declare module "@tanstack/table-core" {
  interface ColumnMeta<TData, TValue> {
    isEditable?: boolean;
    isObjectiveColumn?: boolean;
    objectiveId?: string;
  }
}

// Custom cell component for editable grade input
const EditableCell = ({
  getValue,
  row,
  column,
  table,
  onUpdateGrade,
  gradeScales,
}: {
  getValue: () => any;
  row: any;
  column: any;
  table: any;
  onUpdateGrade: (studentId: string, objectiveId: string, score: number, notes?: string) => void;
  gradeScales: any[];
}) => {
  const initialValue = getValue();
  const [value, setValue] = useState(initialValue?.score || initialValue);
  const [isEditing, setIsEditing] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const studentId = row.original.id;
  const objectiveId = column.columnDef.meta?.objectiveId;

  const handleSave = useCallback(() => {
    const numValue = Number(value);
    const validation = validateGradeInput(numValue, gradeScales);

    if (!validation.isValid) {
      setValidationError(validation.errors[0] || "Invalid score");
      return;
    }

    setValidationError(null);
    onUpdateGrade(studentId, objectiveId, numValue);
    setIsEditing(false);
  }, [value, studentId, objectiveId, onUpdateGrade, gradeScales]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSave();
    } else if (e.key === "Escape") {
      setValue(initialValue?.score || initialValue || "");
      setIsEditing(false);
      setValidationError(null);
    }
  }, [handleSave, initialValue]);

  const displayValue = value || (initialValue?.score || initialValue);

  return (
    <div className="relative">
      {isEditing ? (
        <div className="space-y-1">
          <Input
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleSave}
            className={`w-20 text-center ${validationError ? 'border-red-500' : ''}`}
            min="0"
            max="100"
            step="0.5"
            autoFocus
          />
          {validationError && (
            <p className="text-xs text-red-500">{validationError}</p>
          )}
        </div>
      ) : (
        <div
          className={`
            cursor-pointer text-center p-1 rounded min-h-[28px] flex items-center justify-center
            ${displayValue ? 'hover:bg-gray-100' : 'hover:bg-blue-50 text-blue-600'}
            ${displayValue ? getScoreBgColor(displayValue) : ''}
          `}
          onClick={() => setIsEditing(true)}
        >
          {displayValue ? (
            <span className={`font-medium ${displayValue ? '' : 'text-blue-600'}`}>
              {formatScore(displayValue)}
            </span>
          ) : (
            <span className="text-blue-600 text-sm">Add grade</span>
          )}
        </div>
      )}
    </div>
  );
};

export default function GradeInputPage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const classId = searchParams.get("classId") || "";
  const subjectId = searchParams.get("subjectId") || "";
  const academicTerm = searchParams.get("academicTerm") || "Ganjil 2024/2025";

  // State management
  const [searchTerm, setSearchTerm] = useState("");
  const [sorting, setSorting] = useState<SortingState>([{ id: "name", desc: false }]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [pendingChanges, setPendingChanges] = useState<Map<string, any>>(new Map());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);

  // tRPC queries
  const {
    data: assignments,
    isLoading: assignmentsLoading,
  } = trpc.teacher.getTeacherAssignments.useQuery();

  const {
    data: gradeData,
    isLoading: gradeDataLoading,
    refetch: refetchGradeData,
  } = trpc.teacher.getGradeData.useQuery({
    classId,
    subjectId,
    academicTerm,
  }, {
    enabled: !!classId && !!subjectId,
  });

  const {
    data: gradeScales,
    isLoading: scalesLoading,
  } = trpc.teacher.getGradeScales.useQuery();

  const submitGradesMutation = trpc.teacher.submitGrades.useMutation({
    onSuccess: (data) => {
      toast.success(`Successfully saved ${data.submittedGrades.length} grades!`);
      setPendingChanges(new Map());
      refetchGradeData();
    },
    onError: (error) => {
      toast.error(error.message);
    },
    onSettled: () => {
      setIsSubmitting(false);
      setIsSaveDialogOpen(false);
    },
  });

  // Get current assignment info
  const currentAssignment = assignments?.find(
    (assignment) => assignment.classId === classId && assignment.subjectId === subjectId
  );

  // Build grade matrix for table data
  const tableData = useMemo(() => {
    if (!gradeData?.students || !gradeData?.objectives) return [];

    return gradeData.students.map(student => {
      const studentGrades: Record<string, any> = {};

      // Map existing grades by objective
      gradeData.grades?.forEach(grade => {
        if (grade.studentId === student.id) {
          studentGrades[grade.objectiveId] = {
            score: Number(grade.score),
            notes: grade.notes,
            gradedAt: grade.gradedAt,
          };
        }
      });

      // Add pending changes
      pendingChanges.forEach((change, key) => {
        const [changeStudentId, changeObjectiveId] = key.split('-');
        if (changeStudentId === student.id) {
          studentGrades[changeObjectiveId] = {
            ...studentGrades[changeObjectiveId],
            score: change.score,
            notes: change.notes,
            hasPendingChange: true,
          };
        }
      });

      return {
        ...student,
        ...studentGrades,
      };
    });
  }, [gradeData, pendingChanges]);

  // Create dynamic columns based on learning objectives
  const columns = useMemo<ColumnDef<any>[]>(() => {
    const columnHelper = createColumnHelper<any>();

    const baseColumns: ColumnDef<any>[] = [
      columnHelper.accessor("name", {
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="p-0 h-auto font-semibold"
          >
            Student Name
            <ArrowUpDown className="ml-2 h-3 w-3" />
          </Button>
        ),
        cell: (info) => info.getValue(),
        enableSorting: true,
      }),
      columnHelper.accessor("nis", {
        header: "NIS",
        cell: (info) => info.getValue(),
        enableSorting: false,
      }),
    ];

    // Dynamic objective columns
    const objectiveColumns = gradeData?.objectives.map((objective) =>
      columnHelper.accessor(objective.id, {
        header: () => (
          <div className="text-center min-w-[100px]">
            <div className="font-semibold">{objective.code}</div>
            <div className="text-xs text-muted-foreground">{objective.scope}</div>
            <div className="text-xs font-medium text-blue-600">w: {objective.weight}</div>
          </div>
        ),
        cell: (info) => {
          const student = info.row.original;
          const gradeData = student[objective.id];

          return (
            <EditableCell
              getValue={() => gradeData}
              row={info.row}
              column={info.column}
              table={info.table}
              onUpdateGrade={handleGradeUpdate}
              gradeScales={gradeScales || []}
            />
          );
        },
        meta: {
          isEditable: true,
          isObjectiveColumn: true,
          objectiveId: objective.id,
        },
        enableSorting: false,
      })
    ) || [];

    // Summary columns
    const summaryColumns = [
      columnHelper.display({
        id: "average",
        header: () => (
          <div className="text-center font-semibold">
            Average
            <div className="text-xs text-muted-foreground">Weighted</div>
          </div>
        ),
        cell: (info) => {
          const student = info.row.original;
          const grades: Array<{ score: number; weight: number }> = [];

          gradeData?.objectives.forEach((objective) => {
            const grade = student[objective.id];
            if (grade && typeof grade.score === "number") {
              grades.push({ score: grade.score, weight: objective.weight });
            }
          });

          const average = grades.length > 0 ? calculateWeightedAverage(grades) : 0;

          return (
            <div className="text-center">
              <span className={`font-semibold ${getScoreColor(average)}`}>
                {formatScore(average)}
              </span>
              {student[gradeData?.objectives[0]?.id]?.hasPendingChange && (
                <div className="text-xs text-blue-600">Pending</div>
              )}
            </div>
          );
        },
      }),
      columnHelper.display({
        id: "status",
        header: "Status",
        cell: (info) => {
          const student = info.row.original;
          const grades: Array<{ score: number; weight: number }> = [];

          gradeData?.objectives.forEach((objective) => {
            const grade = student[objective.id];
            if (grade && typeof grade.score === "number") {
              grades.push({ score: grade.score, weight: objective.weight });
            }
          });

          const average = grades.length > 0 ? calculateWeightedAverage(grades) : 0;
          const totalObjectives = gradeData?.objectives.length || 0;
          const gradedObjectives = grades.length;

          if (gradedObjectives === 0) {
            return <Badge variant="outline">Not Graded</Badge>;
          } else if (gradedObjectives < totalObjectives) {
            return <Badge variant="secondary">In Progress ({gradedObjectives}/{totalObjectives})</Badge>;
          } else if (average >= 70) {
            return <Badge className="bg-green-100 text-green-800">Passing</Badge>;
          } else {
            return <Badge className="bg-red-100 text-red-800">Needs Improvement</Badge>;
          }
        },
      }),
    ];

    return [...baseColumns, ...objectiveColumns, ...summaryColumns];
  }, [gradeData, gradeScales, handleGradeUpdate]);

  // Create table instance
  const table = useReactTable({
    data: tableData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    state: {
      sorting,
      columnFilters,
    },
  });

  // Handle grade updates
  const handleGradeUpdate = useCallback((
    studentId: string,
    objectiveId: string,
    score: number,
    notes?: string
  ) => {
    const key = `${studentId}-${objectiveId}`;
    setPendingChanges(prev => new Map(prev.set(key, { score, notes })));
  }, []);

  // Save all pending changes
  const handleSaveAll = useCallback(() => {
    if (pendingChanges.size === 0) {
      toast.info("No changes to save");
      return;
    }

    setIsSubmitting(true);
    const gradesToSubmit = Array.from(pendingChanges.entries()).map(([key, data]) => {
      const [studentId, objectiveId] = key.split('-');
      return {
        studentId,
        objectiveId,
        score: data.score,
        notes: data.notes,
      };
    });

    submitGradesMutation.mutate({
      classId,
      subjectId,
      academicTerm,
      grades: gradesToSubmit,
    });
  }, [pendingChanges, classId, subjectId, academicTerm, submitGradesMutation]);

  // Reset all pending changes
  const handleResetAll = useCallback(() => {
    setPendingChanges(new Map());
    toast.info("All pending changes have been reset");
    setIsResetDialogOpen(false);
  }, []);

  // Calculate progress
  const totalCells = useMemo(() => {
    const totalStudents = gradeData?.students?.length || 0;
    const totalObjectives = gradeData?.objectives?.length || 0;
    return totalStudents * totalObjectives;
  }, [gradeData]);

  const gradedCells = useMemo(() => {
    let count = 0;
    tableData.forEach(student => {
      gradeData?.objectives.forEach(objective => {
        const grade = student[objective.id];
        if (grade && typeof grade.score === "number") {
          count++;
        }
      });
    });
    return count;
  }, [tableData, gradeData]);

  const progressPercentage = totalCells > 0 ? (gradedCells / totalCells) * 100 : 0;

  if (assignmentsLoading || !classId || !subjectId) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-96 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!currentAssignment) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Grade Input</h1>
          <p className="text-muted-foreground">
            Assignment not found or you don't have access to this subject and class.
          </p>
        </div>
        <Button onClick={() => router.back()} variant="outline">
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Grade Input
          </h1>
          <p className="text-muted-foreground">
            {currentAssignment.subject?.name} - {currentAssignment.class?.name}
          </p>
        </div>
        <div className="flex gap-2">
          {pendingChanges.size > 0 && (
            <Badge variant="secondary" className="text-sm">
              {pendingChanges.size} pending changes
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsSaveDialogOpen(true)}
            disabled={pendingChanges.size === 0}
          >
            <Save className="h-4 w-4 mr-2" />
            Save All ({pendingChanges.size})
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsResetDialogOpen(true)}
            disabled={pendingChanges.size === 0}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset
          </Button>
        </div>
      </div>

      {/* Progress and Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Progress</CardTitle>
            <Calculator className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="text-2xl font-bold">{Math.round(progressPercentage)}%</div>
              <Progress value={progressPercentage} className="w-full" />
              <p className="text-xs text-muted-foreground">
                {gradedCells} of {totalCells} grades entered
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Students</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{gradeData?.students?.length || 0}</div>
            <p className="text-xs text-muted-foreground">
              Total students in class
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Objectives</CardTitle>
            <Edit3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{gradeData?.objectives?.length || 0}</div>
            <p className="text-xs text-muted-foreground">
              Learning objectives to grade
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingChanges.size}</div>
            <p className="text-xs text-muted-foreground">
              Changes awaiting save
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search students..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
              onValueChange={(value) =>
                setColumnFilters([{ id: "name", value }])
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Grade Input Table */}
      <Card>
        <CardHeader>
          <CardTitle>Grade Input Table</CardTitle>
          <CardDescription>
            Click on any cell to enter or edit grades. Press Enter to save or Escape to cancel.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {gradeDataLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center space-x-4 p-3 border rounded">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-16" />
                  {[...Array(3)].map((_, j) => (
                    <Skeleton key={j} className="h-8 w-16" />
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <TableHead key={header.id} className="text-center">
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                        </TableHead>
>>>>>>> ce793340ac7a112bf820fe6d4b0ffe1d37adbc32
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
<<<<<<< HEAD
                  {table.getRowModel().rows.map((r) => (
                    <TableRow key={r.id}>
                      {r.getVisibleCells().map((c) => (
                        <TableCell key={c.id}>{flexRender(c.column.columnDef.cell, c.getContext())}</TableCell>
                      ))}
                    </TableRow>
                  ))}
=======
                  {table.getRowModel().rows?.length ? (
                    table.getRowModel().rows.map((row) => (
                      <TableRow
                        key={row.id}
                        data-state={row.getIsSelected() && "selected"}
                        className="hover:bg-muted/50"
                      >
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id} className="text-center p-2">
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={columns.length}
                        className="h-24 text-center"
                      >
                        No students found for this class.
                      </TableCell>
                    </TableRow>
                  )}
>>>>>>> ce793340ac7a112bf820fe6d4b0ffe1d37adbc32
                </TableBody>
              </Table>
            </div>
          )}
<<<<<<< HEAD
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

=======
        </CardContent>
      </Card>

      {/* Save Confirmation Dialog */}
      <Dialog open={isSaveDialogOpen} onOpenChange={setIsSaveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save All Changes</DialogTitle>
            <DialogDescription>
              You have {pendingChanges.size} grade changes ready to save. This will update the grade records in the database.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="text-sm text-muted-foreground">
              Changes will be applied to:
            </div>
            <ul className="text-sm list-disc list-inside mt-2 space-y-1">
              <li>{new Set(Array.from(pendingChanges.keys()).map(key => key.split('-')[0])).size} students</li>
              <li>{new Set(Array.from(pendingChanges.keys()).map(key => key.split('-')[1])).size} objectives</li>
            </ul>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsSaveDialogOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSaveAll}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save {pendingChanges.size} Changes
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Confirmation Dialog */}
      <AlertDialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset All Changes?</AlertDialogTitle>
            <AlertDialogDescription>
              This will discard all {pendingChanges.size} pending grade changes. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleResetAll}>
              Reset Changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
>>>>>>> ce793340ac7a112bf820fe6d4b0ffe1d37adbc32
