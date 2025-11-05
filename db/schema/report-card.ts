import {
  pgTable,
  text,
  integer,
  decimal,
  timestamp,
  boolean,
  pgEnum,
  primaryKey
} from "drizzle-orm/pg-core";
import { user } from "./auth";

// Enums for role-based access control
export const userRoleEnum = pgEnum("user_role", ["ADMIN", "HOMEROOM_TEACHER", "SUBJECT_TEACHER"]);

// Extended user profile with roles
export const userProfile = pgTable("user_profile", {
  id: text("id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  role: userRoleEnum("role").notNull(),
  nip: text("nip").unique(), // Teacher identification number
  phone: text("phone"),
  address: text("address"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Classes table
export const classes = pgTable("classes", {
  id: text("id").primaryKey().default(crypto.randomUUID()),
  name: text("name").notNull(),
  grade: integer("grade").notNull(), // 1-6 for elementary
  academicYear: text("academic_year").notNull(), // e.g., "2024-2025"
  homeroomTeacherId: text("homeroom_teacher_id").references(() => userProfile.id),
  maxStudents: integer("max_students").default(40),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Subjects table
export const subjects = pgTable("subjects", {
  id: text("id").primaryKey().default(crypto.randomUUID()),
  name: text("name").notNull(),
  code: text("code").unique().notNull(),
  description: text("description"),
  isCore: boolean("is_core").default(false), // Core subjects vs optional
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Students table
export const students = pgTable("students", {
  id: text("id").primaryKey().default(crypto.randomUUID()),
  nis: text("nis").unique().notNull(), // Student identification number
  name: text("name").notNull(),
  classId: text("class_id").references(() => classes.id, { onDelete: "restrict" }),
  birthDate: text("birth_date").notNull(), // ISO date string
  gender: text("gender").notNull(), // "L" or "P"
  address: text("address"),
  parentName: text("parent_name").notNull(),
  parentPhone: text("parent_phone"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Teacher-subject assignments
export const teacherSubjects = pgTable("teacher_subjects", {
  id: text("id").primaryKey().default(crypto.randomUUID()),
  teacherId: text("teacher_id").notNull().references(() => userProfile.id, { onDelete: "cascade" }),
  subjectId: text("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  classId: text("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
  assignedAt: timestamp("assigned_at").defaultNow().notNull(),
});

// Grade scales table
export const gradeScales = pgTable("grade_scales", {
  id: text("id").primaryKey().default(crypto.randomUUID()),
  name: text("name").notNull(),
  description: text("description"),
  minScore: decimal("min_score", { precision: 5, scale: 2 }).notNull(),
  maxScore: decimal("max_score", { precision: 5, scale: 2 }).notNull(),
  grade: text("grade").notNull(), // A, B, C, D
  predicate: text("predicate").notNull(), // Excellent, Good, Fair, Poor
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Learning objectives table
export const learningObjectives = pgTable("learning_objectives", {
  id: text("id").primaryKey().default(crypto.randomUUID()),
  subjectId: text("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  classId: text("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
  scope: text("scope").notNull(), // e.g., "Knowledge", "Skills", "Attitude"
  description: text("description").notNull(),
  code: text("code").notNull(), // e.g., "1.1", "2.3"
  weight: decimal("weight", { precision: 5, scale: 2 }).default(1.0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Grades table with composite primary key
export const grades = pgTable("grades", {
  id: text("id").primaryKey().default(crypto.randomUUID()),
  studentId: text("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  subjectId: text("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  objectiveId: text("objective_id").notNull().references(() => learningObjectives.id, { onDelete: "cascade" }),
  score: decimal("score", { precision: 5, scale: 2 }).notNull(),
  teacherId: text("teacher_id").notNull().references(() => userProfile.id, { onDelete: "set null" }),
  gradedAt: timestamp("graded_at").defaultNow().notNull(),
  notes: text("notes"),
  academicTerm: text("academic_term").notNull(), // e.g., "Ganjil 2024/2025"
});

// Grade summaries (calculated per student per subject)
export const gradeSummaries = pgTable("grade_summaries", {
  id: text("id").primaryKey().default(crypto.randomUUID()),
  studentId: text("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  subjectId: text("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  academicTerm: text("academic_term").notNull(),
  averageScore: decimal("average_score", { precision: 5, scale: 2 }).notNull(),
  maxScore: decimal("max_score", { precision: 5, scale: 2 }).notNull(),
  minScore: decimal("min_score", { precision: 5, scale: 2 }).notNull(),
  grade: text("grade").notNull(),
  predicate: text("predicate").notNull(),
  calculatedAt: timestamp("calculated_at").defaultNow().notNull(),
});

// Attendance table
export const attendance = pgTable("attendance", {
  id: text("id").primaryKey().default(crypto.randomUUID()),
  studentId: text("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  date: text("date").notNull(), // ISO date string
  status: text("status").notNull(), // "HADIR", "SAKIT", "IZIN", "ALFA"
  notes: text("notes"),
  recordedBy: text("recorded_by").references(() => userProfile.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Behavioral assessments
export const behaviorAssessments = pgTable("behavior_assessments", {
  id: text("id").primaryKey().default(crypto.randomUUID()),
  studentId: text("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  academicTerm: text("academic_term").notNull(),
  discipline: text("discipline").notNull(), // e.g., "Baik", "Cukup"
  cleanliness: text("cleanliness").notNull(),
  politeness: text("politeness").notNull(),
  responsibility: text("responsibility").notNull(),
  notes: text("notes"),
  teacherId: text("teacher_id").references(() => userProfile.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Teacher comments
export const teacherComments = pgTable("teacher_comments", {
  id: text("id").primaryKey().default(crypto.randomUUID()),
  studentId: text("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  subjectId: text("subject_id").references(() => subjects.id, { onDelete: "cascade" }),
  academicTerm: text("academic_term").notNull(),
  comment: text("comment").notNull(),
  teacherId: text("teacher_id").notNull().references(() => userProfile.id, { onDelete: "set null" }),
  isHomeroomComment: boolean("is_homeroom_comment").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});