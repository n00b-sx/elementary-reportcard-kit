"use client";

<<<<<<< HEAD
import { useMemo, useState } from "react";
import { useRouter, useSearchParams, useParams } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

const objectiveSchema = z.object({
  classId: z.string().uuid({ message: "Class is required" }),
  scope: z.string().min(1, "Scope is required"),
  code: z.string().min(1, "Code is required"),
  description: z.string().min(1, "Description is required"),
  weight: z.coerce.number().min(0).max(10).default(1),
});

type ObjectiveForm = z.infer<typeof objectiveSchema>;

export default function ObjectivesPage() {
  const params = useParams<{ subject: string }>();
  const subjectId = params.subject as string;
  const search = useSearchParams();
  const router = useRouter();
  const [selectedClass, setSelectedClass] = useState<string | undefined>(search.get("class") || undefined);

  const { data: assignments } = trpc.teacher.getMyAssignments.useQuery();
  const classesForSubject = useMemo(() => {
    const list: { id: string; name: string }[] = [];
    assignments?.forEach((g: any) => {
      const has = g.subjects.some((s: any) => s.id === subjectId);
      if (has) list.push({ id: g.class.id, name: `${g.class.name} (Grade ${g.class.grade})` });
    });
    return list;
  }, [assignments, subjectId]);

  const classId = selectedClass || classesForSubject?.[0]?.id;

  const objectivesQuery = trpc.teacher.listObjectives.useQuery(
    { subjectId, classId: classId ?? "00000000-0000-0000-0000-000000000000" },
    { enabled: !!classId }
  );

  const utils = trpc.useUtils();
  const createObjective = trpc.teacher.createObjective.useMutation({
    onSuccess: async () => {
      await utils.teacher.listObjectives.invalidate({ subjectId, classId: classId! });
      form.reset({ ...form.getValues(), code: "", description: "" });
      toast.success("Objective created");
    },
    onError: (e) => toast.error(e.message || "Failed to create objective"),
  });

  const form = useForm<ObjectiveForm>({
    resolver: zodResolver(objectiveSchema),
    defaultValues: {
      classId: classId || "",
      scope: "Knowledge",
      code: "",
      description: "",
      weight: 1,
    },
  });

  if (classId && form.getValues("classId") !== classId) {
    form.setValue("classId", classId);
  }

  function onSubmit(data: ObjectiveForm) {
    if (!classId) {
      toast.error("Select a class first");
      return;
    }
    createObjective.mutate({ ...data, subjectId });
=======
import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Plus, Edit2, Trash2, MoreHorizontal, BookOpen, Target } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Skeleton } from "@/components/ui/skeleton";

const objectiveFormSchema = z.object({
  scope: z.string().min(1, "Scope is required"),
  description: z.string().min(1, "Description is required"),
  code: z.string().min(1, "Code is required"),
  weight: z.number().min(0.1, "Weight must be at least 0.1").max(10, "Weight cannot exceed 10"),
});

type ObjectiveFormValues = z.infer<typeof objectiveFormSchema>;

const SCOPES = ["Knowledge", "Skills", "Attitude"];

export default function SubjectObjectivesPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const subjectId = searchParams.get("subjectId") || "";
  const classId = searchParams.get("classId") || "";

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingObjective, setEditingObjective] = useState<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const { data: assignments, isLoading: assignmentsLoading } = trpc.teacher.getTeacherAssignments.useQuery();

  const {
    data: objectives,
    isLoading: objectivesLoading,
    refetch: refetchObjectives
  } = trpc.teacher.listObjectives.useQuery({
    subjectId,
    classId,
  }, {
    enabled: !!subjectId && !!classId,
  });

  const createObjectiveMutation = trpc.teacher.createObjective.useMutation({
    onSuccess: () => {
      toast.success("Learning objective created successfully!");
      setIsCreateDialogOpen(false);
      refetchObjectives();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updateObjectiveMutation = trpc.teacher.updateObjective.useMutation({
    onSuccess: () => {
      toast.success("Learning objective updated successfully!");
      setIsEditDialogOpen(false);
      setEditingObjective(null);
      refetchObjectives();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const deleteObjectiveMutation = trpc.teacher.deleteObjective.useMutation({
    onSuccess: () => {
      toast.success("Learning objective deleted successfully!");
      refetchObjectives();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const form = useForm<ObjectiveFormValues>({
    resolver: zodResolver(objectiveFormSchema),
    defaultValues: {
      scope: "",
      description: "",
      code: "",
      weight: 1.0,
    },
  });

  const editForm = useForm<ObjectiveFormValues>({
    resolver: zodResolver(objectiveFormSchema),
    defaultValues: {
      scope: "",
      description: "",
      code: "",
      weight: 1.0,
    },
  });

  const onCreateSubmit = (values: ObjectiveFormValues) => {
    if (!subjectId || !classId) {
      toast.error("Subject and class are required");
      return;
    }

    createObjectiveMutation.mutate({
      subjectId,
      classId,
      ...values,
    });
  };

  const onEditSubmit = (values: ObjectiveFormValues) => {
    if (!editingObjective) return;

    updateObjectiveMutation.mutate({
      id: editingObjective.id,
      ...values,
    });
  };

  const handleEdit = (objective: any) => {
    setEditingObjective(objective);
    editForm.reset({
      scope: objective.scope,
      description: objective.description,
      code: objective.code,
      weight: Number(objective.weight),
    });
    setIsEditDialogOpen(true);
  };

  const handleDelete = (objective: any) => {
    if (window.confirm("Are you sure you want to delete this objective?")) {
      deleteObjectiveMutation.mutate({ id: objective.id });
    }
  };

  // Get current subject and class info
  const currentAssignment = assignments?.find(
    (assignment) => assignment.subjectId === subjectId && assignment.classId === classId
  );

  if (assignmentsLoading || !subjectId || !classId) {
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
            <Skeleton className="h-6 w-32 mb-2" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center space-x-4 p-3 border rounded">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-12" />
                  <Skeleton className="h-8 w-20" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!currentAssignment) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Learning Objectives</h1>
          <p className="text-muted-foreground">
            Assignment not found or you don't have access to this subject and class.
          </p>
        </div>
        <Button onClick={() => router.back()} variant="outline">
          Go Back
        </Button>
      </div>
    );
>>>>>>> ce793340ac7a112bf820fe6d4b0ffe1d37adbc32
  }

  return (
    <div className="space-y-6">
<<<<<<< HEAD
      <Card>
        <CardHeader>
          <CardTitle>Learning Objectives</CardTitle>
          <CardDescription>Define scopes, codes, and weights for assessments.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <Label>Class</Label>
              <Select
                value={classId}
                onValueChange={(val) => {
                  setSelectedClass(val);
                  router.replace(`?class=${val}`);
                  form.setValue("classId", val);
                }}
              >
                <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                <SelectContent>
                  {classesForSubject?.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Scope</Label>
              <Select value={form.watch("scope")} onValueChange={(v) => form.setValue("scope", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Knowledge">Knowledge</SelectItem>
                  <SelectItem value="Skills">Skills</SelectItem>
                  <SelectItem value="Attitude">Attitude</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Weight</Label>
              <Input type="number" step="0.1" {...form.register("weight", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1 sm:col-span-2 lg:col-span-1">
              <Label>Code</Label>
              <Input placeholder="e.g., 1.1" {...form.register("code")} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Description</Label>
              <Input placeholder="Describe the objective" {...form.register("description")} />
            </div>
          </div>
          <Button onClick={form.handleSubmit(onSubmit)} disabled={createObjective.isPending || !classId}>
            {createObjective.isPending ? "Saving..." : "Add Objective"}
          </Button>
          {form.formState.errors && (
            <div className="text-sm text-destructive">
              {Object.values(form.formState.errors).map((e, i) => (
                <div key={i}>{e?.message as string}</div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle>Existing Objectives</CardTitle>
          <CardDescription>Active objectives for the selected class and subject.</CardDescription>
        </CardHeader>
        <CardContent>
          {!classId && <div className="text-sm text-muted-foreground">Select a class to view objectives.</div>}
          {classId && objectivesQuery.isLoading && <div>Loading…</div>}
          {classId && objectivesQuery.data && objectivesQuery.data.length === 0 && (
            <div className="text-sm text-muted-foreground">No objectives yet.</div>
          )}
          <ul className="space-y-2">
            {objectivesQuery.data?.map((obj) => (
              <li key={obj.id} className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <div className="font-medium">{obj.code} — {obj.description}</div>
                  <div className="text-xs text-muted-foreground">{obj.scope} • weight {obj.weight}</div>
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

=======
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Learning Objectives
          </h1>
          <p className="text-muted-foreground">
            {currentAssignment.subject?.name} - {currentAssignment.class?.name}
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Objective
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Learning Objective</DialogTitle>
              <DialogDescription>
                Add a new learning objective for {currentAssignment.subject?.name}
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onCreateSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Code</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., 1.1, 2.3" {...field} />
                      </FormControl>
                      <FormDescription>
                        Unique code for this objective (e.g., "1.1", "2.3")
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="scope"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Scope</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select scope" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {SCOPES.map((scope) => (
                            <SelectItem key={scope} value={scope}>
                              {scope}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        The scope or domain of this objective
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe the learning objective..."
                          rows={3}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Clear description of what students should achieve
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="weight"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Weight</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          min="0.1"
                          max="10"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value))}
                        />
                      </FormControl>
                      <FormDescription>
                        Relative weight for grade calculation (0.1 - 10)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createObjectiveMutation.isPending}>
                    {createObjectiveMutation.isPending ? "Creating..." : "Create"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Objectives List
          </CardTitle>
          <CardDescription>
            Learning objectives for {currentAssignment.subject?.name} in {currentAssignment.class?.name}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {objectivesLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center space-x-4 p-3 border rounded">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-12" />
                  <Skeleton className="h-8 w-20" />
                </div>
              ))}
            </div>
          ) : objectives && objectives.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Weight</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {objectives.map((objective) => (
                  <TableRow key={objective.id}>
                    <TableCell className="font-medium">{objective.code}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{objective.scope}</Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {objective.description}
                    </TableCell>
                    <TableCell>{objective.weight}</TableCell>
                    <TableCell>
                      <Badge variant={objective.isActive ? "default" : "secondary"}>
                        {objective.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => handleEdit(objective)}>
                            <Edit2 className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleDelete(objective)}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8">
              <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Learning Objectives</h3>
              <p className="text-muted-foreground mb-4">
                Start by creating your first learning objective for this subject.
              </p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Objective
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Learning Objective</DialogTitle>
            <DialogDescription>
              Update the learning objective details
            </DialogDescription>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Code</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., 1.1, 2.3" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="scope"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Scope</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select scope" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {SCOPES.map((scope) => (
                          <SelectItem key={scope} value={scope}>
                            {scope}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Describe the learning objective..."
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="weight"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Weight</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.1"
                        min="0.1"
                        max="10"
                        {...field}
                        onChange={(e) => field.onChange(parseFloat(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updateObjectiveMutation.isPending}>
                  {updateObjectiveMutation.isPending ? "Updating..." : "Update"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
>>>>>>> ce793340ac7a112bf820fe6d4b0ffe1d37adbc32
