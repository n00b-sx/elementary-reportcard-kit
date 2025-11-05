"use client";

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
  }

  return (
    <div className="space-y-6">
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

