"use client";

<<<<<<< HEAD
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

=======
import { useState, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Users,
  BookOpen,
  Filter,
  Search,
  ArrowUpDown,
  Eye,
  Download,
  Award,
  AlertTriangle,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Skeleton } from "@/components/ui/skeleton";
import {
  calculateBasicStats,
  calculateGradeAndPredicate,
  formatScore,
  getScoreColor,
  getScoreBgColor,
  generateGradeDistributionData,
  type ClassStatistics,
} from "@/utils/gradeCalculator";

type SortField = "name" | "average" | "grade" | "rank";
type SortOrder = "asc" | "desc";

export default function ClassSummaryPage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const classId = searchParams.get("classId") || "";
  const subjectId = searchParams.get("subjectId") || "";
  const academicTerm = searchParams.get("academicTerm") || "Ganjil 2024/2025";

  const [searchTerm, setSearchTerm] = useState("");
  const [gradeFilter, setGradeFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [isStudentDialogOpen, setIsStudentDialogOpen] = useState(false);

  const {
    data: assignments,
    isLoading: assignmentsLoading,
  } = trpc.teacher.getTeacherAssignments.useQuery();

  const {
    data: gradeSummaries,
    isLoading: summariesLoading,
    refetch: refetchSummaries,
  } = trpc.teacher.getClassSummaries.useQuery({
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

  // Get current assignment info
  const currentAssignment = assignments?.find(
    (assignment) => assignment.classId === classId && assignment.subjectId === subjectId
  );

  // Filter and sort data
  const filteredAndSortedData = useMemo(() => {
    if (!gradeSummaries) return [];

    let filtered = gradeSummaries.filter((student) => {
      const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          student.nis?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesGrade = gradeFilter === "all" || student.summary?.grade === gradeFilter;
      return matchesSearch && matchesGrade;
    });

    // Sort data
    filtered.sort((a, b) => {
      let aValue: string | number;
      let bValue: string | number;

      switch (sortField) {
        case "name":
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case "average":
          aValue = a.summary?.averageScore || 0;
          bValue = b.summary?.averageScore || 0;
          break;
        case "grade":
          aValue = a.summary?.grade || "Z";
          bValue = b.summary?.grade || "Z";
          break;
        case "rank":
          aValue = 0; // Placeholder for rank calculation
          bValue = 0;
          break;
        default:
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
      }

      if (typeof aValue === "number" && typeof bValue === "number") {
        return sortOrder === "asc" ? aValue - bValue : bValue - aValue;
      } else {
        return sortOrder === "asc"
          ? aValue.toString().localeCompare(bValue.toString())
          : bValue.toString().localeCompare(aValue.toString());
      }
    });

    return filtered;
  }, [gradeSummaries, searchTerm, gradeFilter, sortField, sortOrder]);

  // Calculate class statistics
  const classStatistics: ClassStatistics | null = useMemo(() => {
    if (!filteredAndSortedData || filteredAndSortedData.length === 0) return null;

    const validSummaries = filteredAndSortedData.filter(s => s.summary);
    if (validSummaries.length === 0) return null;

    const scores = validSummaries.map(s => s.summary!.averageScore);
    const basicStats = calculateBasicStats(scores);

    // Calculate grade distribution
    const gradeDistribution: Record<string, number> = {};
    validSummaries.forEach(summary => {
      const grade = summary.summary!.grade;
      gradeDistribution[grade] = (gradeDistribution[grade] || 0) + 1;
    });

    // Calculate passing rate (assuming 70 is passing)
    const passingStudents = validSummaries.filter(summary =>
      summary.summary!.averageScore >= 70
    ).length;
    const passingRate = Math.round((passingStudents / validSummaries.length) * 100);

    return {
      totalStudents: validSummaries.length,
      classAverage: basicStats.average,
      highestScore: basicStats.max,
      lowestScore: basicStats.min,
      gradeDistribution,
      passingRate,
    };
  }, [filteredAndSortedData]);

  // Get unique grades for filter dropdown
  const uniqueGrades = useMemo(() => {
    const grades = new Set<string>();
    gradeSummaries?.forEach(student => {
      if (student.summary?.grade) {
        grades.add(student.summary.grade);
      }
    });
    return Array.from(grades).sort();
  }, [gradeSummaries]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const viewStudentDetails = (student: any) => {
    setSelectedStudent(student);
    setIsStudentDialogOpen(true);
  };

  if (assignmentsLoading || !classId || !subjectId) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-4 w-20" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-3 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!currentAssignment) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Grade Summary</h1>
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
            Grade Summary
          </h1>
          <p className="text-muted-foreground">
            {currentAssignment.subject?.name} - {currentAssignment.class?.name}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Class Statistics Cards */}
      {classStatistics && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Students</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{classStatistics.totalStudents}</div>
              <p className="text-xs text-muted-foreground">
                Students in class
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Class Average</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${getScoreColor(classStatistics.classAverage)}`}>
                {formatScore(classStatistics.classAverage)}
              </div>
              <p className="text-xs text-muted-foreground">
                Average score
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Passing Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${classStatistics.passingRate >= 80 ? 'text-green-600' : classStatistics.passingRate >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                {classStatistics.passingRate}%
              </div>
              <p className="text-xs text-muted-foreground">
                Students with ≥70
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Score Range</CardTitle>
              <Award className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatScore(classStatistics.lowestScore)} - {formatScore(classStatistics.highestScore)}
              </div>
              <p className="text-xs text-muted-foreground">
                Min to Max scores
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters & Search</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search by name or NIS..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={gradeFilter} onValueChange={setGradeFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Grade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Grades</SelectItem>
                  {uniqueGrades.map((grade) => (
                    <SelectItem key={grade} value={grade}>
                      Grade {grade}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={`${sortField}-${sortOrder}`} onValueChange={(value) => {
                const [field, order] = value.split("-") as [SortField, SortOrder];
                setSortField(field);
                setSortOrder(order);
              }}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                  <SelectItem value="name-desc">Name (Z-A)</SelectItem>
                  <SelectItem value="average-desc">Average (High-Low)</SelectItem>
                  <SelectItem value="average-asc">Average (Low-High)</SelectItem>
                  <SelectItem value="grade-asc">Grade (A-Z)</SelectItem>
                  <SelectItem value="grade-desc">Grade (Z-A)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Students Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Student Summaries ({filteredAndSortedData.length})
          </CardTitle>
          <CardDescription>
            Individual student grade summaries and performance metrics
          </CardDescription>
        </CardHeader>
        <CardContent>
          {summariesLoading ? (
            <div className="space-y-3">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="flex items-center space-x-4 p-3 border rounded">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-12" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-8 w-20" />
                </div>
              ))}
            </div>
          ) : filteredAndSortedData.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleSort("name")}
                      className="p-0 h-auto font-semibold"
                    >
                      Student Name
                      <ArrowUpDown className="ml-2 h-3 w-3" />
                    </Button>
                  </TableHead>
                  <TableHead>NIS</TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleSort("average")}
                      className="p-0 h-auto font-semibold"
                    >
                      Average
                      <ArrowUpDown className="ml-2 h-3 w-3" />
                    </Button>
                  </TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Predicate</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedData.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell className="font-medium">{student.name}</TableCell>
                    <TableCell>{student.nis}</TableCell>
                    <TableCell>
                      {student.summary ? (
                        <span className={`font-semibold ${getScoreColor(student.summary.averageScore)}`}>
                          {formatScore(student.summary.averageScore)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">No grades</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {student.summary ? (
                        <Badge className={getScoreBgColor(student.summary.averageScore)}>
                          {student.summary.grade}
                        </Badge>
                      ) : (
                        <Badge variant="secondary">N/A</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {student.summary?.predicate || "N/A"}
                    </TableCell>
                    <TableCell>
                      {student.summary ? (
                        student.summary.averageScore >= 70 ? (
                          <Badge className="bg-green-100 text-green-800">
                            <TrendingUp className="h-3 w-3 mr-1" />
                            Passing
                          </Badge>
                        ) : (
                          <Badge className="bg-red-100 text-red-800">
                            <TrendingDown className="h-3 w-3 mr-1" />
                            Needs Improvement
                          </Badge>
                        )
                      ) : (
                        <Badge variant="outline">
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          No Data
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => viewStudentDetails(student)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Students Found</h3>
              <p className="text-muted-foreground">
                No students match your current filters.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Student Details Dialog */}
      <Dialog open={isStudentDialogOpen} onOpenChange={setIsStudentDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Student Details</DialogTitle>
            <DialogDescription>
              Detailed grade information for {selectedStudent?.name}
            </DialogDescription>
          </DialogHeader>
          {selectedStudent && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">Name</p>
                  <p className="font-semibold">{selectedStudent.name}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">NIS</p>
                  <p className="font-semibold">{selectedStudent.nis}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Average Score</p>
                  <p className={`font-semibold ${getScoreColor(selectedStudent.summary?.averageScore || 0)}`}>
                    {formatScore(selectedStudent.summary?.averageScore || 0)}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Grade</p>
                  <Badge className={getScoreBgColor(selectedStudent.summary?.averageScore || 0)}>
                    {selectedStudent.summary?.grade || "N/A"}
                  </Badge>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 mb-2">Performance Summary</p>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="p-3 bg-green-50 rounded-lg">
                    <p className="text-2xl font-bold text-green-600">
                      {formatScore(selectedStudent.summary?.maxScore || 0)}
                    </p>
                    <p className="text-sm text-gray-600">Highest Score</p>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">
                      {formatScore(selectedStudent.summary?.averageScore || 0)}
                    </p>
                    <p className="text-sm text-gray-600">Average</p>
                  </div>
                  <div className="p-3 bg-orange-50 rounded-lg">
                    <p className="text-2xl font-bold text-orange-600">
                      {formatScore(selectedStudent.summary?.minScore || 0)}
                    </p>
                    <p className="text-sm text-gray-600">Lowest Score</p>
                  </div>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 mb-1">Predicate</p>
                <p className="font-medium">{selectedStudent.summary?.predicate || "Not Available"}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
>>>>>>> ce793340ac7a112bf820fe6d4b0ffe1d37adbc32
