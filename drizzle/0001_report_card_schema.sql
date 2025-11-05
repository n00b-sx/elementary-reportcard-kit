-- Report Card Schema Migration (fixed order)
-- Enum must be created before any table that uses it

-- Enums (moved to the top)
DO $$ BEGIN
    CREATE TYPE "user_role" AS ENUM('ADMIN', 'HOMEROOM_TEACHER', 'SUBJECT_TEACHER');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- User Profile Extension
CREATE TABLE IF NOT EXISTS "user_profile" (
	"id" text PRIMARY KEY NOT NULL,
	"role" "user_role" NOT NULL,
	"nip" text,
	"phone" text,
	"address" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

-- Classes Table
CREATE TABLE IF NOT EXISTS "classes" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"grade" integer NOT NULL,
	"academic_year" text NOT NULL,
	"homeroom_teacher_id" text,
	"max_students" integer DEFAULT 40 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

-- Subjects Table
CREATE TABLE IF NOT EXISTS "subjects" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"description" text,
	"is_core" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

-- Students Table
CREATE TABLE IF NOT EXISTS "students" (
	"id" text PRIMARY KEY NOT NULL,
	"nis" text NOT NULL,
	"name" text NOT NULL,
	"class_id" text NOT NULL,
	"birth_date" text NOT NULL,
	"gender" text NOT NULL,
	"address" text,
	"parent_name" text NOT NULL,
	"parent_phone" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

-- Teacher Subjects Assignment
CREATE TABLE IF NOT EXISTS "teacher_subjects" (
	"id" text PRIMARY KEY NOT NULL,
	"teacher_id" text NOT NULL,
	"subject_id" text NOT NULL,
	"class_id" text NOT NULL,
	"assigned_at" timestamp DEFAULT now() NOT NULL
);

-- Grade Scales Table
CREATE TABLE IF NOT EXISTS "grade_scales" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"min_score" decimal(5,2) NOT NULL,
	"max_score" decimal(5,2) NOT NULL,
	"grade" text NOT NULL,
	"predicate" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

-- Learning Objectives Table
CREATE TABLE IF NOT EXISTS "learning_objectives" (
	"id" text PRIMARY KEY NOT NULL,
	"subject_id" text NOT NULL,
	"class_id" text NOT NULL,
	"scope" text NOT NULL,
	"description" text NOT NULL,
	"code" text NOT NULL,
	"weight" decimal(5,2) DEFAULT 1.0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

-- Grades Table
CREATE TABLE IF NOT EXISTS "grades" (
	"id" text PRIMARY KEY NOT NULL,
	"student_id" text NOT NULL,
	"subject_id" text NOT NULL,
	"objective_id" text NOT NULL,
	"score" decimal(5,2) NOT NULL,
	"teacher_id" text,
	"graded_at" timestamp DEFAULT now() NOT NULL,
	"notes" text,
	"academic_term" text NOT NULL
);

-- Grade Summaries Table
CREATE TABLE IF NOT EXISTS "grade_summaries" (
	"id" text PRIMARY KEY NOT NULL,
	"student_id" text NOT NULL,
	"subject_id" text NOT NULL,
	"academic_term" text NOT NULL,
	"average_score" decimal(5,2) NOT NULL,
	"max_score" decimal(5,2) NOT NULL,
	"min_score" decimal(5,2) NOT NULL,
	"grade" text NOT NULL,
	"predicate" text NOT NULL,
	"calculated_at" timestamp DEFAULT now() NOT NULL
);

-- Attendance Table
CREATE TABLE IF NOT EXISTS "attendance" (
	"id" text PRIMARY KEY NOT NULL,
	"student_id" text NOT NULL,
	"date" text NOT NULL,
	"status" text NOT NULL,
	"notes" text,
	"recorded_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);

-- Behavior Assessments Table
CREATE TABLE IF NOT EXISTS "behavior_assessments" (
	"id" text PRIMARY KEY NOT NULL,
	"student_id" text NOT NULL,
	"academic_term" text NOT NULL,
	"discipline" text NOT NULL,
	"cleanliness" text NOT NULL,
	"politeness" text NOT NULL,
	"responsibility" text NOT NULL,
	"notes" text,
	"teacher_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);

-- Teacher Comments Table
CREATE TABLE IF NOT EXISTS "teacher_comments" (
	"id" text PRIMARY KEY NOT NULL,
	"student_id" text NOT NULL,
	"subject_id" text,
	"academic_term" text NOT NULL,
	"comment" text NOT NULL,
	"teacher_id" text NOT NULL,
	"is_homeroom_comment" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

-- Foreign Key Constraints (kept idempotent)
DO $$ BEGIN
    ALTER TABLE "user_profile" ADD CONSTRAINT "user_profile_id_fkey" FOREIGN KEY ("id") REFERENCES "user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "classes" ADD CONSTRAINT "classes_homeroom_teacher_id_fkey" FOREIGN KEY ("homeroom_teacher_id") REFERENCES "user_profile"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "students" ADD CONSTRAINT "students_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "teacher_subjects" ADD CONSTRAINT "teacher_subjects_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "user_profile"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "teacher_subjects" ADD CONSTRAINT "teacher_subjects_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "teacher_subjects" ADD CONSTRAINT "teacher_subjects_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "learning_objectives" ADD CONSTRAINT "learning_objectives_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "learning_objectives" ADD CONSTRAINT "learning_objectives_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "grades" ADD CONSTRAINT "grades_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "grades" ADD CONSTRAINT "grades_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "grades" ADD CONSTRAINT "grades_objective_id_fkey" FOREIGN KEY ("objective_id") REFERENCES "learning_objectives"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "grades" ADD CONSTRAINT "grades_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "user_profile"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "grade_summaries" ADD CONSTRAINT "grade_summaries_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "grade_summaries" ADD CONSTRAINT "grade_summaries_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "attendance" ADD CONSTRAINT "attendance_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "attendance" ADD CONSTRAINT "attendance_recorded_by_fkey" FOREIGN KEY ("recorded_by") REFERENCES "user_profile"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "behavior_assessments" ADD CONSTRAINT "behavior_assessments_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "behavior_assessments" ADD CONSTRAINT "behavior_assessments_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "user_profile"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "teacher_comments" ADD CONSTRAINT "teacher_comments_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "teacher_comments" ADD CONSTRAINT "teacher_comments_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "teacher_comments" ADD CONSTRAINT "teacher_comments_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "user_profile"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Unique Constraints
DO $$ BEGIN
    ALTER TABLE "subjects" ADD CONSTRAINT "subjects_code_unique" UNIQUE ("code");
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "user_profile" ADD CONSTRAINT "user_profile_nip_unique" UNIQUE ("nip");
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "students" ADD CONSTRAINT "students_nis_unique" UNIQUE ("nis");
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
