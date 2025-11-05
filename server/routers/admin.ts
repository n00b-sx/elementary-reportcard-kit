import { z } from "zod";
import { router, adminProcedure } from "../trpc";
import {
  classes,
  subjects,
  students,
  gradeScales,
  userProfile,
  teacherSubjects,
} from "@/db/schema";
import { db } from "@/db";
import { eq, and, like, ilike, or, desc, asc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const adminRouter = router({
  // Classes Management
  createClass: adminProcedure
    .input(
      z.object({
        name: z.string().min(1, "Class name is required"),
        grade: z.number().min(1).max(6),
        academicYear: z.string().min(1, "Academic year is required"),
        homeroomTeacherId: z.string().uuid().optional(),
        maxStudents: z.number().min(1).max(50).default(40),
      })
    )
    .mutation(async ({ input }) => {
      const newClass = await db
        .insert(classes)
        .values({
          ...input,
          id: crypto.randomUUID(),
        })
        .returning();

      return newClass[0];
    }),

  listClasses: adminProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
        search: z.string().optional(),
        grade: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      const { page, limit, search, grade } = input;
      const offset = (page - 1) * limit;

      const whereConditions = [];
      if (search) {
        whereConditions.push(like(classes.name, `%${search}%`));
      }
      if (grade) {
        whereConditions.push(eq(classes.grade, grade));
      }

      const [data, total] = await Promise.all([
        db
          .select()
          .from(classes)
          .where(and(...whereConditions))
          .orderBy(desc(classes.academicYear), asc(classes.name))
          .limit(limit)
          .offset(offset)
          .leftJoin(userProfile, eq(classes.homeroomTeacherId, userProfile.id)),
        db
          .select({ count: classes.id })
          .from(classes)
          .where(and(...whereConditions)),
      ]);

      return {
        data: data.map(row => ({
          ...row.classes,
          homeroomTeacher: row.user_profile,
        })),
        total: total.length,
        page,
        limit,
        totalPages: Math.ceil(total.length / limit),
      };
    }),

  updateClass: adminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        name: z.string().min(1).optional(),
        grade: z.number().min(1).max(6).optional(),
        academicYear: z.string().optional(),
        homeroomTeacherId: z.string().uuid().optional(),
        maxStudents: z.number().min(1).max(50).optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...updateData } = input;

      const updated = await db
        .update(classes)
        .set({ ...updateData, updatedAt: new Date() })
        .where(eq(classes.id, id))
        .returning();

      if (!updated.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Class not found",
        });
      }

      return updated[0];
    }),

  deleteClass: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input }) => {
      const deleted = await db
        .delete(classes)
        .where(eq(classes.id, input.id))
        .returning();

      if (!deleted.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Class not found",
        });
      }

      return { success: true };
    }),

  // Teachers Management
  createTeacher: adminProcedure
    .input(
      z.object({
        name: z.string().min(1, "Teacher name is required"),
        email: z.string().email("Invalid email"),
        nip: z.string().min(1, "NIP is required"),
        role: z.enum(["HOMEROOM_TEACHER", "SUBJECT_TEACHER"]),
        phone: z.string().optional(),
        address: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      // Check if user exists with this email
      const existingUser = await db.query.user.findFirst({
        where: (user, { eq }) => eq(user.email, input.email),
      });

      if (!existingUser) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "User with this email not found. User must be registered first.",
        });
      }

      const newTeacher = await db
        .insert(userProfile)
        .values({
          id: existingUser.id,
          ...input,
        })
        .returning();

      return newTeacher[0];
    }),

  listTeachers: adminProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
        search: z.string().optional(),
        role: z.enum(["HOMEROOM_TEACHER", "SUBJECT_TEACHER"]).optional(),
      })
    )
    .query(async ({ input }) => {
      const { page, limit, search, role } = input;
      const offset = (page - 1) * limit;

      const whereConditions = [];
      if (search) {
        whereConditions.push(like(userProfile.name, `%${search}%`));
      }
      if (role) {
        whereConditions.push(eq(userProfile.role, role));
      }

      const [data, total] = await Promise.all([
        db
          .select()
          .from(userProfile)
          .where(and(...whereConditions))
          .orderBy(desc(userProfile.createdAt))
          .limit(limit)
          .offset(offset),
        db
          .select({ count: userProfile.id })
          .from(userProfile)
          .where(and(...whereConditions)),
      ]);

      return {
        data,
        total: total.length,
        page,
        limit,
        totalPages: Math.ceil(total.length / limit),
      };
    }),

  updateTeacher: adminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        name: z.string().min(1).optional(),
        nip: z.string().min(1).optional(),
        role: z.enum(["HOMEROOM_TEACHER", "SUBJECT_TEACHER"]).optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...updateData } = input;

      const updated = await db
        .update(userProfile)
        .set({ ...updateData, updatedAt: new Date() })
        .where(eq(userProfile.id, id))
        .returning();

      if (!updated.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Teacher not found",
        });
      }

      return updated[0];
    }),

  deleteTeacher: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input }) => {
      // Check if teacher is assigned as homeroom teacher
      const classAssignment = await db.query.classes.findFirst({
        where: eq(classes.homeroomTeacherId, input.id),
      });

      if (classAssignment) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Cannot delete teacher assigned as homeroom teacher",
        });
      }

      const deleted = await db
        .delete(userProfile)
        .where(eq(userProfile.id, input.id))
        .returning();

      if (!deleted.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Teacher not found",
        });
      }

      return { success: true };
    }),

  // Subjects Management
  createSubject: adminProcedure
    .input(
      z.object({
        name: z.string().min(1, "Subject name is required"),
        code: z.string().min(1, "Subject code is required"),
        description: z.string().optional(),
        isCore: z.boolean().default(false),
      })
    )
    .mutation(async ({ input }) => {
      const newSubject = await db
        .insert(subjects)
        .values({
          ...input,
          id: crypto.randomUUID(),
        })
        .returning();

      return newSubject[0];
    }),

  listSubjects: adminProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
        search: z.string().optional(),
        isCore: z.boolean().optional(),
      })
    )
    .query(async ({ input }) => {
      const { page, limit, search, isCore } = input;
      const offset = (page - 1) * limit;

      const whereConditions = [];
      if (search) {
        whereConditions.push(
          or(
            ilike(subjects.name, `%${search}%`),
            ilike(subjects.code, `%${search}%`)
          )
        );
      }
      if (isCore !== undefined) {
        whereConditions.push(eq(subjects.isCore, isCore));
      }

      const [data, total] = await Promise.all([
        db
          .select()
          .from(subjects)
          .where(and(...whereConditions))
          .orderBy(desc(subjects.isCore), asc(subjects.name))
          .limit(limit)
          .offset(offset),
        db
          .select({ count: subjects.id })
          .from(subjects)
          .where(and(...whereConditions)),
      ]);

      return {
        data,
        total: total.length,
        page,
        limit,
        totalPages: Math.ceil(total.length / limit),
      };
    }),

  updateSubject: adminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        name: z.string().min(1).optional(),
        code: z.string().min(1).optional(),
        description: z.string().optional(),
        isCore: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...updateData } = input;

      const updated = await db
        .update(subjects)
        .set({ ...updateData, updatedAt: new Date() })
        .where(eq(subjects.id, id))
        .returning();

      if (!updated.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Subject not found",
        });
      }

      return updated[0];
    }),

  deleteSubject: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input }) => {
      // Check if subject has assignments
      const assignments = await db.query.teacherSubjects.findFirst({
        where: eq(teacherSubjects.subjectId, input.id),
      });

      if (assignments) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Cannot delete subject with teacher assignments",
        });
      }

      const deleted = await db
        .delete(subjects)
        .where(eq(subjects.id, input.id))
        .returning();

      if (!deleted.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Subject not found",
        });
      }

      return { success: true };
    }),

  // Students Management
  createStudent: adminProcedure
    .input(
      z.object({
        nis: z.string().min(1, "NIS is required"),
        name: z.string().min(1, "Student name is required"),
        classId: z.string().uuid(),
        birthDate: z.string().min(1, "Birth date is required"),
        gender: z.enum(["L", "P"]),
        address: z.string().optional(),
        parentName: z.string().min(1, "Parent name is required"),
        parentPhone: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const newStudent = await db
        .insert(students)
        .values({
          ...input,
          id: crypto.randomUUID(),
        })
        .returning();

      return newStudent[0];
    }),

  listStudents: adminProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
        search: z.string().optional(),
        classId: z.string().uuid().optional(),
        grade: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      const { page, limit, search, classId, grade } = input;
      const offset = (page - 1) * limit;

      const whereConditions = [];
      if (search) {
        whereConditions.push(like(students.name, `%${search}%`));
      }
      if (classId) {
        whereConditions.push(eq(students.classId, classId));
      }
      if (grade) {
        whereConditions.push(eq(classes.grade, grade));
      }

      const [data, total] = await Promise.all([
        db
          .select()
          .from(students)
          .where(and(...whereConditions))
          .orderBy(asc(students.name))
          .limit(limit)
          .offset(offset)
          .leftJoin(classes, eq(students.classId, classes.id)),
        db
          .select({ count: students.id })
          .from(students)
          .where(and(...whereConditions))
          .leftJoin(classes, eq(students.classId, classes.id)),
      ]);

      return {
        data: data.map(row => ({
          ...row.students,
          class: row.classes,
        })),
        total: total.length,
        page,
        limit,
        totalPages: Math.ceil(total.length / limit),
      };
    }),

  updateStudent: adminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        nis: z.string().min(1).optional(),
        name: z.string().min(1).optional(),
        classId: z.string().uuid().optional(),
        birthDate: z.string().optional(),
        gender: z.enum(["L", "P"]).optional(),
        address: z.string().optional(),
        parentName: z.string().min(1).optional(),
        parentPhone: z.string().optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...updateData } = input;

      const updated = await db
        .update(students)
        .set({ ...updateData, updatedAt: new Date() })
        .where(eq(students.id, id))
        .returning();

      if (!updated.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Student not found",
        });
      }

      return updated[0];
    }),

  deleteStudent: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input }) => {
      const deleted = await db
        .delete(students)
        .where(eq(students.id, input.id))
        .returning();

      if (!deleted.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Student not found",
        });
      }

      return { success: true };
    }),

  // Grade Scales Management
  createGradeScale: adminProcedure
    .input(
      z.object({
        name: z.string().min(1, "Grade scale name is required"),
        description: z.string().optional(),
        minScore: z.number().min(0).max(100),
        maxScore: z.number().min(0).max(100),
        grade: z.string().min(1, "Grade is required"),
        predicate: z.string().min(1, "Predicate is required"),
      })
    )
    .mutation(async ({ input }) => {
      const newScale = await db
        .insert(gradeScales)
        .values({
          ...input,
          id: crypto.randomUUID(),
        })
        .returning();

      return newScale[0];
    }),

  listGradeScales: adminProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
        search: z.string().optional(),
        isActive: z.boolean().optional(),
      })
    )
    .query(async ({ input }) => {
      const { page, limit, search, isActive } = input;
      const offset = (page - 1) * limit;

      const whereConditions = [];
      if (search) {
        whereConditions.push(
          or(
            ilike(gradeScales.name, `%${search}%`),
            ilike(gradeScales.grade, `%${search}%`)
          )
        );
      }
      if (isActive !== undefined) {
        whereConditions.push(eq(gradeScales.isActive, isActive));
      }

      const [data, total] = await Promise.all([
        db
          .select()
          .from(gradeScales)
          .where(and(...whereConditions))
          .orderBy(asc(gradeScales.minScore))
          .limit(limit)
          .offset(offset),
        db
          .select({ count: gradeScales.id })
          .from(gradeScales)
          .where(and(...whereConditions)),
      ]);

      return {
        data,
        total: total.length,
        page,
        limit,
        totalPages: Math.ceil(total.length / limit),
      };
    }),

  updateGradeScale: adminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        name: z.string().min(1).optional(),
        description: z.string().optional(),
        minScore: z.number().min(0).max(100).optional(),
        maxScore: z.number().min(0).max(100).optional(),
        grade: z.string().min(1).optional(),
        predicate: z.string().min(1).optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...updateData } = input;

      const updated = await db
        .update(gradeScales)
        .set({ ...updateData, updatedAt: new Date() })
        .where(eq(gradeScales.id, id))
        .returning();

      if (!updated.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Grade scale not found",
        });
      }

      return updated[0];
    }),

  deleteGradeScale: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input }) => {
      const deleted = await db
        .delete(gradeScales)
        .where(eq(gradeScales.id, input.id))
        .returning();

      if (!deleted.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Grade scale not found",
        });
      }

      return { success: true };
    }),

  // Teacher-Subject Assignment
  assignTeacherToSubject: adminProcedure
    .input(
      z.object({
        teacherId: z.string().uuid(),
        subjectId: z.string().uuid(),
        classId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      // Check if assignment already exists
      const existing = await db.query.teacherSubjects.findFirst({
        where: and(
          eq(teacherSubjects.teacherId, input.teacherId),
          eq(teacherSubjects.subjectId, input.subjectId),
          eq(teacherSubjects.classId, input.classId)
        ),
      });

      if (existing) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This assignment already exists",
        });
      }

      const newAssignment = await db
        .insert(teacherSubjects)
        .values({
          ...input,
          id: crypto.randomUUID(),
        })
        .returning();

      return newAssignment[0];
    }),

  removeTeacherAssignment: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input }) => {
      const deleted = await db
        .delete(teacherSubjects)
        .where(eq(teacherSubjects.id, input.id))
        .returning();

      if (!deleted.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Assignment not found",
        });
      }

      return { success: true };
    }),

  listTeacherAssignments: adminProcedure
    .input(
      z.object({
        teacherId: z.string().uuid().optional(),
        subjectId: z.string().uuid().optional(),
        classId: z.string().uuid().optional(),
      })
    )
    .query(async ({ input }) => {
      const whereConditions = [];
      if (input.teacherId) {
        whereConditions.push(eq(teacherSubjects.teacherId, input.teacherId));
      }
      if (input.subjectId) {
        whereConditions.push(eq(teacherSubjects.subjectId, input.subjectId));
      }
      if (input.classId) {
        whereConditions.push(eq(teacherSubjects.classId, input.classId));
      }

      const data = await db
        .select()
        .from(teacherSubjects)
        .where(and(...whereConditions))
        .leftJoin(userProfile, eq(teacherSubjects.teacherId, userProfile.id))
        .leftJoin(subjects, eq(teacherSubjects.subjectId, subjects.id))
        .leftJoin(classes, eq(teacherSubjects.classId, classes.id));

      return data.map(row => ({
        ...row.teacher_subjects,
        teacher: row.user_profile,
        subject: row.subjects,
        class: row.classes,
      }));
    }),
});
