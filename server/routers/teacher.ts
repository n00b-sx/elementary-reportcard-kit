import { z } from "zod";
import { router, teacherProcedure } from "../trpc";
import {
  learningObjectives,
  grades,
  gradeSummaries,
  gradeScales,
  teacherSubjects,
  students,
  subjects,
  classes,
} from "@/db/schema";
import { db } from "@/db";
import { eq, and, asc, desc, avg, max, min } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const teacherRouter = router({
  // Learning Objectives Management
  createObjective: teacherProcedure
    .input(
      z.object({
        subjectId: z.string().uuid(),
        classId: z.string().uuid(),
        scope: z.string().min(1, "Scope is required"),
        description: z.string().min(1, "Description is required"),
        code: z.string().min(1, "Code is required"),
        weight: z.number().min(0).max(10).default(1.0),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // Check if teacher is assigned to this subject and class
      const assignment = await db.query.teacherSubjects.findFirst({
        where: and(
          eq(teacherSubjects.teacherId, ctx.user.id),
          eq(teacherSubjects.subjectId, input.subjectId),
          eq(teacherSubjects.classId, input.classId)
        ),
      });

      if (!assignment) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not assigned to teach this subject in this class",
        });
      }

      const newObjective = await db
        .insert(learningObjectives)
        .values({
          ...input,
          id: crypto.randomUUID(),
        })
        .returning();

      return newObjective[0];
    }),

  listObjectives: teacherProcedure
    .input(
      z.object({
        subjectId: z.string().uuid(),
        classId: z.string().uuid(),
        scope: z.string().optional(),
        isActive: z.boolean().default(true),
      })
    )
    .query(async ({ input, ctx }) => {
      // Check if teacher is assigned to this subject and class
      const assignment = await db.query.teacherSubjects.findFirst({
        where: and(
          eq(teacherSubjects.teacherId, ctx.user.id),
          eq(teacherSubjects.subjectId, input.subjectId),
          eq(teacherSubjects.classId, input.classId)
        ),
      });

      if (!assignment) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not assigned to teach this subject in this class",
        });
      }

      const whereConditions = [
        eq(learningObjectives.subjectId, input.subjectId),
        eq(learningObjectives.classId, input.classId),
        eq(learningObjectives.isActive, input.isActive),
      ];

      if (input.scope) {
        whereConditions.push(eq(learningObjectives.scope, input.scope));
      }

      const data = await db
        .select()
        .from(learningObjectives)
        .where(and(...whereConditions))
        .orderBy(asc(learningObjectives.code));

      return data;
    }),

  updateObjective: teacherProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        scope: z.string().min(1).optional(),
        description: z.string().min(1).optional(),
        code: z.string().min(1).optional(),
        weight: z.number().min(0).max(10).optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...updateData } = input;

      // Check if teacher owns this objective
      const objective = await db.query.learningObjectives.findFirst({
        where: eq(learningObjectives.id, id),
      });

      if (!objective) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Learning objective not found",
        });
      }

      const assignment = await db.query.teacherSubjects.findFirst({
        where: and(
          eq(teacherSubjects.teacherId, ctx.user.id),
          eq(teacherSubjects.subjectId, objective.subjectId),
          eq(teacherSubjects.classId, objective.classId)
        ),
      });

      if (!assignment) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not authorized to modify this objective",
        });
      }

      const updated = await db
        .update(learningObjectives)
        .set({ ...updateData, updatedAt: new Date() })
        .where(eq(learningObjectives.id, id))
        .returning();

      return updated[0];
    }),

  deleteObjective: teacherProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input, ctx }) => {
      // Check if teacher owns this objective
      const objective = await db.query.learningObjectives.findFirst({
        where: eq(learningObjectives.id, input.id),
      });

      if (!objective) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Learning objective not found",
        });
      }

      const assignment = await db.query.teacherSubjects.findFirst({
        where: and(
          eq(teacherSubjects.teacherId, ctx.user.id),
          eq(teacherSubjects.subjectId, objective.subjectId),
          eq(teacherSubjects.classId, objective.classId)
        ),
      });

      if (!assignment) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not authorized to delete this objective",
        });
      }

      // Check if there are existing grades for this objective
      const existingGrades = await db.query.grades.findFirst({
        where: eq(grades.objectiveId, input.id),
      });

      if (existingGrades) {
        // Soft delete instead
        await db
          .update(learningObjectives)
          .set({ isActive: false, updatedAt: new Date() })
          .where(eq(learningObjectives.id, input.id));
      } else {
        await db.delete(learningObjectives).where(eq(learningObjectives.id, input.id));
      }

      return { success: true };
    }),

  // Grade Management
  submitGrades: teacherProcedure
    .input(
      z.object({
        studentId: z.string().uuid(),
        subjectId: z.string().uuid(),
        academicTerm: z.string().min(1),
        objectiveScores: z.array(
          z.object({
            objectiveId: z.string().uuid(),
            score: z.number().min(0).max(100),
            notes: z.string().optional(),
          })
        ),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { studentId, subjectId, academicTerm, objectiveScores } = input;

      // Verify teacher assignment
      const student = await db.query.students.findFirst({
        where: eq(students.id, studentId),
        with: {
          class: true,
        },
      });

      if (!student) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Student not found",
        });
      }

      const assignment = await db.query.teacherSubjects.findFirst({
        where: and(
          eq(teacherSubjects.teacherId, ctx.user.id),
          eq(teacherSubjects.subjectId, subjectId),
          eq(teacherSubjects.classId, student.classId)
        ),
      });

      if (!assignment) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not assigned to teach this subject to this student",
        });
      }

      // Process each objective score
      const results = [];
      for (const objectiveScore of objectiveScores) {
        // Verify objective exists and is accessible
        const objective = await db.query.learningObjectives.findFirst({
          where: and(
            eq(learningObjectives.id, objectiveScore.objectiveId),
            eq(learningObjectives.subjectId, subjectId),
            eq(learningObjectives.classId, student.classId)
          ),
        });

        if (!objective) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: `Learning objective ${objectiveScore.objectiveId} not found`,
          });
        }

        // Upsert grade
        const existingGrade = await db.query.grades.findFirst({
          where: and(
            eq(grades.studentId, studentId),
            eq(grades.subjectId, subjectId),
            eq(grades.objectiveId, objectiveScore.objectiveId),
            eq(grades.academicTerm, academicTerm)
          ),
        });

        if (existingGrade) {
          const updated = await db
            .update(grades)
            .set({
              score: objectiveScore.score,
              notes: objectiveScore.notes,
              teacherId: ctx.user.id,
              gradedAt: new Date(),
            })
            .where(eq(grades.id, existingGrade.id))
            .returning();
          results.push(updated[0]);
        } else {
          const created = await db
            .insert(grades)
            .values({
              id: crypto.randomUUID(),
              studentId,
              subjectId,
              objectiveId: objectiveScore.objectiveId,
              score: objectiveScore.score,
              notes: objectiveScore.notes,
              teacherId: ctx.user.id,
              academicTerm,
            })
            .returning();
          results.push(created[0]);
        }
      }

      // Calculate and update grade summary
      await calculateGradeSummary(studentId, subjectId, academicTerm);

      return results;
    }),

  getStudentGrades: teacherProcedure
    .input(
      z.object({
        studentId: z.string().uuid(),
        subjectId: z.string().uuid(),
        academicTerm: z.string().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      const { studentId, subjectId, academicTerm } = input;

      // Verify student exists and teacher has access
      const student = await db.query.students.findFirst({
        where: eq(students.id, studentId),
        with: {
          class: true,
        },
      });

      if (!student) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Student not found",
        });
      }

      const assignment = await db.query.teacherSubjects.findFirst({
        where: and(
          eq(teacherSubjects.teacherId, ctx.user.id),
          eq(teacherSubjects.subjectId, subjectId),
          eq(teacherSubjects.classId, student.classId)
        ),
      });

      if (!assignment) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not authorized to view grades for this student",
        });
      }

      const whereConditions = [
        eq(grades.studentId, studentId),
        eq(grades.subjectId, subjectId),
      ];

      if (academicTerm) {
        whereConditions.push(eq(grades.academicTerm, academicTerm));
      }

      const data = await db
        .select()
        .from(grades)
        .where(and(...whereConditions))
        .leftJoin(learningObjectives, eq(grades.objectiveId, learningObjectives.id))
        .orderBy(asc(learningObjectives.code));

      return data.map(row => ({
        ...row.grades,
        objective: row.learning_objectives,
      }));
    }),

  getClassGrades: teacherProcedure
    .input(
      z.object({
        classId: z.string().uuid(),
        subjectId: z.string().uuid(),
        academicTerm: z.string().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      const { classId, subjectId, academicTerm } = input;

      // Verify teacher assignment
      const assignment = await db.query.teacherSubjects.findFirst({
        where: and(
          eq(teacherSubjects.teacherId, ctx.user.id),
          eq(teacherSubjects.subjectId, subjectId),
          eq(teacherSubjects.classId, classId)
        ),
      });

      if (!assignment) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not assigned to teach this subject in this class",
        });
      }

      // Get all students in the class
      const classStudents = await db.query.students.findMany({
        where: eq(students.classId, classId),
        orderBy: asc(students.name),
      });

      // Get learning objectives for this subject and class
      const objectives = await db.query.learningObjectives.findMany({
        where: and(
          eq(learningObjectives.subjectId, subjectId),
          eq(learningObjectives.classId, classId),
          eq(learningObjectives.isActive, true)
        ),
        orderBy: asc(learningObjectives.code),
      });

      // Build grade matrix
      const gradeMatrix = [];
      for (const student of classStudents) {
        const studentGrades = {};
        const whereConditions = [
          eq(grades.studentId, student.id),
          eq(grades.subjectId, subjectId),
        ];

        if (academicTerm) {
          whereConditions.push(eq(grades.academicTerm, academicTerm));
        }

        const studentGradeRecords = await db
          .select()
          .from(grades)
          .where(and(...whereConditions))
          .leftJoin(learningObjectives, eq(grades.objectiveId, learningObjectives.id));

        for (const grade of studentGradeRecords) {
          studentGrades[grade.objective_id] = {
            score: grade.grades.score,
            notes: grade.grades.notes,
            gradedAt: grade.grades.gradedAt,
          };
        }

        gradeMatrix.push({
          student,
          grades: studentGrades,
        });
      }

      return {
        objectives,
        gradeMatrix,
      };
    }),

  getGradeSummary: teacherProcedure
    .input(
      z.object({
        studentId: z.string().uuid(),
        subjectId: z.string().uuid(),
        academicTerm: z.string().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      const { studentId, subjectId, academicTerm } = input;

      // Verify student exists and teacher has access
      const student = await db.query.students.findFirst({
        where: eq(students.id, studentId),
        with: {
          class: true,
        },
      });

      if (!student) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Student not found",
        });
      }

      const assignment = await db.query.teacherSubjects.findFirst({
        where: and(
          eq(teacherSubjects.teacherId, ctx.user.id),
          eq(teacherSubjects.subjectId, subjectId),
          eq(teacherSubjects.classId, student.classId)
        ),
      });

      if (!assignment) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not authorized to view this grade summary",
        });
      }

      const whereConditions = [
        eq(gradeSummaries.studentId, studentId),
        eq(gradeSummaries.subjectId, subjectId),
      ];

      if (academicTerm) {
        whereConditions.push(eq(gradeSummaries.academicTerm, academicTerm));
      }

      const summary = await db.query.gradeSummaries.findFirst({
        where: and(...whereConditions),
        orderBy: desc(gradeSummaries.calculatedAt),
      });

      if (!summary) {
        // Calculate if doesn't exist
        await calculateGradeSummary(studentId, subjectId, academicTerm || "");
        const newSummary = await db.query.gradeSummaries.findFirst({
          where: and(...whereConditions),
          orderBy: desc(gradeSummaries.calculatedAt),
        });
        return newSummary;
      }

      return summary;
    }),

  getClassSummaries: teacherProcedure
    .input(
      z.object({
        classId: z.string().uuid(),
        subjectId: z.string().uuid(),
        academicTerm: z.string().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      const { classId, subjectId, academicTerm } = input;

      // Verify teacher assignment
      const assignment = await db.query.teacherSubjects.findFirst({
        where: and(
          eq(teacherSubjects.teacherId, ctx.user.id),
          eq(teacherSubjects.subjectId, subjectId),
          eq(teacherSubjects.classId, classId)
        ),
      });

      if (!assignment) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not assigned to teach this subject in this class",
        });
      }

      // Get all students in the class with their summaries
      const data = await db
        .select({
          student: students,
          summary: gradeSummaries,
        })
        .from(students)
        .leftJoin(gradeSummaries, and(
          eq(gradeSummaries.studentId, students.id),
          eq(gradeSummaries.subjectId, subjectId),
          academicTerm ? eq(gradeSummaries.academicTerm, academicTerm) : undefined
        ))
        .where(eq(students.classId, classId))
        .orderBy(asc(students.name));

      return data.map(row => ({
        ...row.student,
        summary: row.summary,
      }));
    }),

  // Get teacher's assigned subjects and classes (for sidebar)
  getTeacherAssignments: teacherProcedure.query(async ({ ctx }) => {
    const assignments = await db
      .select()
      .from(teacherSubjects)
      .where(eq(teacherSubjects.teacherId, ctx.user.id))
      .leftJoin(subjects, eq(teacherSubjects.subjectId, subjects.id))
      .leftJoin(classes, eq(teacherSubjects.classId, classes.id));

    return assignments.map(row => ({
      ...row.teacher_subjects,
      class: row.classes,
      subject: row.subjects,
    }));
  }),

  getMyAssignments: teacherProcedure.query(async ({ ctx }) => {
    const assignments = await db
      .select()
      .from(teacherSubjects)
      .where(eq(teacherSubjects.teacherId, ctx.user.id))
      .leftJoin(subjects, eq(teacherSubjects.subjectId, subjects.id))
      .leftJoin(classes, eq(teacherSubjects.classId, classes.id));

    // Group by class and subject
    const grouped = {};
    for (const assignment of assignments) {
      const classId = assignment.class_id;
      const subjectId = assignment.subject_id;

      if (!grouped[classId]) {
        grouped[classId] = {
          class: assignment.classes,
          subjects: [],
        };
      }

      grouped[classId].subjects.push({
        ...assignment.subjects,
        assignmentId: assignment.teacher_subjects.id,
      });
    }

    return Object.values(grouped);
  }),
});

// Helper function to calculate grade summary
async function calculateGradeSummary(
  studentId: string,
  subjectId: string,
  academicTerm: string
) {
  // Get all grades for this student, subject, and term
  const gradeData = await db
    .select({
      score: grades.score,
    })
    .from(grades)
    .where(
      and(
        eq(grades.studentId, studentId),
        eq(grades.subjectId, subjectId),
        eq(grades.academicTerm, academicTerm)
      )
    );

  if (gradeData.length === 0) return;

  // Calculate statistics
  const scores = gradeData.map(g => Number(g.score));
  const average = scores.reduce((a, b) => a + b, 0) / scores.length;
  const maxScore = Math.max(...scores);
  const minScore = Math.min(...scores);

  // Find appropriate grade scale
  const gradeScale = await db.query.gradeScales.findFirst({
    where: and(
      eq(gradeScales.isActive, true),
      `(${gradeScales.minScore} <= ${average} AND ${gradeScales.maxScore} >= ${average})`
    ),
    orderBy: desc(gradeScales.minScore),
  });

  const grade = gradeScale?.grade || "N/A";
  const predicate = gradeScale?.predicate || "Not Available";

  // Upsert grade summary
  const existingSummary = await db.query.gradeSummaries.findFirst({
    where: and(
      eq(gradeSummaries.studentId, studentId),
      eq(gradeSummaries.subjectId, subjectId),
      eq(gradeSummaries.academicTerm, academicTerm)
    ),
  });

  if (existingSummary) {
    await db
      .update(gradeSummaries)
      .set({
        averageScore: average.toString(),
        maxScore: maxScore.toString(),
        minScore: minScore.toString(),
        grade,
        predicate,
        calculatedAt: new Date(),
      })
      .where(eq(gradeSummaries.id, existingSummary.id));
  } else {
    await db.insert(gradeSummaries).values({
      id: crypto.randomUUID(),
      studentId,
      subjectId,
      academicTerm,
      averageScore: average.toString(),
      maxScore: maxScore.toString(),
      minScore: minScore.toString(),
      grade,
      predicate,
    });
  }
}