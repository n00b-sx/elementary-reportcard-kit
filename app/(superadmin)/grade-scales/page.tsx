"use client";

import { useState } from "react";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Edit, Trash2, Scale } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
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
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";

const gradeScaleFormSchema = z.object({
  name: z.string().min(1, "Grade scale name is required"),
  description: z.string().optional(),
  minScore: z.number().min(0).max(100),
  maxScore: z.number().min(0).max(100),
  grade: z.string().min(1, "Grade is required"),
  predicate: z.string().min(1, "Predicate is required"),
}).refine((data) => data.minScore <= data.maxScore, {
  message: "Minimum score must be less than or equal to maximum score",
  path: ["minScore"],
});

type GradeScaleFormValues = z.infer<typeof gradeScaleFormSchema>;

export default function GradeScalesPage() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingGradeScale, setEditingGradeScale] = useState<any>(null);

  const utils = trpc.useUtils();

  // Queries
  const { data: gradeScalesData, isLoading } = trpc.admin.listGradeScales.useQuery({
    page: 1,
    limit: 50,
  });

  // Mutations
  const createGradeScaleMutation = trpc.admin.createGradeScale.useMutation({
    onSuccess: () => {
      toast.success("Grade scale created successfully");
      setIsCreateDialogOpen(false);
      utils.admin.listGradeScales.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updateGradeScaleMutation = trpc.admin.updateGradeScale.useMutation({
    onSuccess: () => {
      toast.success("Grade scale updated successfully");
      setIsEditDialogOpen(false);
      setEditingGradeScale(null);
      utils.admin.listGradeScales.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const deleteGradeScaleMutation = trpc.admin.deleteGradeScale.useMutation({
    onSuccess: () => {
      toast.success("Grade scale deleted successfully");
      utils.admin.listGradeScales.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Forms
  const createForm = useForm<GradeScaleFormValues>({
    resolver: zodResolver(gradeScaleFormSchema),
    defaultValues: {
      name: "",
      description: "",
      minScore: 0,
      maxScore: 100,
      grade: "",
      predicate: "",
    },
  });

  const editForm = useForm<GradeScaleFormValues>({
    resolver: zodResolver(gradeScaleFormSchema),
  });

  const handleCreateGradeScale = (data: GradeScaleFormValues) => {
    createGradeScaleMutation.mutate(data);
  };

  const handleEditGradeScale = (data: GradeScaleFormValues) => {
    if (!editingGradeScale) return;
    updateGradeScaleMutation.mutate({
      id: editingGradeScale.id,
      ...data,
    });
  };

  const handleEditClick = (gradeScaleData: any) => {
    setEditingGradeScale(gradeScaleData);
    editForm.reset({
      name: gradeScaleData.name,
      description: gradeScaleData.description || "",
      minScore: Number(gradeScaleData.minScore),
      maxScore: Number(gradeScaleData.maxScore),
      grade: gradeScaleData.grade,
      predicate: gradeScaleData.predicate,
    });
    setIsEditDialogOpen(true);
  };

  const handleDeleteClick = (gradeScaleData: any) => {
    if (window.confirm(`Are you sure you want to delete ${gradeScaleData.name}? This may affect existing grade calculations.`)) {
      deleteGradeScaleMutation.mutate({ id: gradeScaleData.id });
    }
  };

  // Table columns
  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "name",
      header: "Scale Name",
    },
    {
      accessorKey: "grade",
      header: "Grade",
      cell: ({ row }) => {
        const grade = row.getValue("grade") as string;
        return (
          <Badge variant="outline" className="font-mono text-lg px-3 py-1">
            {grade}
          </Badge>
        );
      },
    },
    {
      accessorKey: "predicate",
      header: "Predicate",
      cell: ({ row }) => {
        const predicate = row.getValue("predicate") as string;
        return (
          <Badge variant="secondary">
            {predicate}
          </Badge>
        );
      },
    },
    {
      accessorKey: "scoreRange",
      header: "Score Range",
      cell: ({ row }) => {
        const minScore = row.getValue("minScore");
        const maxScore = row.getValue("maxScore");
        return `${minScore} - ${maxScore}`;
      },
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => {
        const description = row.getValue("description") as string;
        return description ? (
          <span className="max-w-xs truncate" title={description}>
            {description}
          </span>
        ) : (
          <span className="text-muted-foreground">-</span>
        );
      },
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) => {
        const isActive = row.getValue("isActive");
        return (
          <Badge
            variant={isActive ? "default" : "secondary"}
            className={isActive ? "bg-green-100 text-green-800" : ""}
          >
            {isActive ? "Active" : "Inactive"}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const gradeScaleData = row.original;
        return (
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleEditClick(gradeScaleData)}
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleDeleteClick(gradeScaleData)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Grade Scales</h2>
          <p className="text-muted-foreground">
            Configure grading scales and assessment criteria
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Grade Scale
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Grade Scale</DialogTitle>
              <DialogDescription>
                Define a new grading scale for student assessment.
              </DialogDescription>
            </DialogHeader>
            <Form {...createForm}>
              <form onSubmit={createForm.handleSubmit(handleCreateGradeScale)} className="space-y-4">
                <FormField
                  control={createForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Scale Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Excellent" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={createForm.control}
                    name="grade"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Grade Letter</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., A" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createForm.control}
                    name="predicate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Predicate</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Sangat Baik" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={createForm.control}
                    name="minScore"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Minimum Score</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            placeholder="0"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createForm.control}
                    name="maxScore"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Maximum Score</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            placeholder="100"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={createForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Brief description of this grade scale"
                          className="resize-none"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={createGradeScaleMutation.isPending}>
                    {createGradeScaleMutation.isPending ? "Creating..." : "Create Grade Scale"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Grade Scales</CardTitle>
          <CardDescription>
            Current grading system configuration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={gradeScalesData?.data || []}
            isLoading={isLoading}
          />
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Grade Scale</DialogTitle>
            <DialogDescription>
              Update grade scale configuration.
            </DialogDescription>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(handleEditGradeScale)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Scale Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Excellent" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="grade"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Grade Letter</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., A" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="predicate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Predicate</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Sangat Baik" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="minScore"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Minimum Score</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          placeholder="0"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="maxScore"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Maximum Score</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          placeholder="100"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={editForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Brief description of this grade scale"
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="submit" disabled={updateGradeScaleMutation.isPending}>
                  {updateGradeScaleMutation.isPending ? "Updating..." : "Update Grade Scale"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}