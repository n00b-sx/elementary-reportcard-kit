# Backend Structure Document for elementary-reportcard-kit

This document outlines the backend setup of the **elementary-reportcard-kit** project. It covers architecture, database design, APIs, hosting, infrastructure, security, monitoring, and maintenance details in everyday language.

## 1. Backend Architecture

**Overall Design**  
The backend is built on **TypeScript** and uses the **Next.js App Router**. It combines two approaches:
- **Next.js API Routes** for standalone serverless functions (e.g., PDF generation).  
- **tRPC** for end-to-end type-safe procedures between client and server.

**How It Works**  
- The Next.js API routes live under `app/api/`. They handle discrete tasks like sending emails or producing PDFs.  
- The tRPC routers live in `src/server/routers/`. They expose business logic (for example, creating students or submitting grades) as typed procedures.

**Scalability, Maintainability, Performance**  
- **Scalability**: Serverless functions on Vercel automatically scale based on demand.  
- **Maintainability**: Clear separation of concerns—API routes, tRPC routers, and middleware—makes it easy to find and update code.  
- **Performance**: Server Components in Next.js fetch data on the server, reducing client-side work and improving load times.

## 2. Database Management

**Database Technology**  
- Type: Relational (SQL)  
- System: **PostgreSQL**  
- ORM: **Drizzle ORM** for type-safe schema definitions and queries.

**Data Handling**  
- **Structure**: Tables represent users, roles, students, teachers, classes, subjects, objectives, and grades.  
- **Storage**: PostgreSQL collections of normalized tables keep data consistent.  
- **Access**: Drizzle Queries and tRPC procedures ensure compile-time correctness of all database calls.

**Data Management Practices**  
- All migrations and schema definitions live under `db/schema/`.  
- Zod schemas mirror Drizzle table definitions to validate data both on the server and client.  
- Development environment is standardized with Docker, so every developer uses the same database setup locally.

## 3. Database Schema

Below is the core SQL schema in human-readable form. It can be used to create tables in PostgreSQL.

```sql
-- Users and Roles
drop table if exists users, roles cascade;

create table roles (
  id serial primary key,
  name varchar(50) not null unique  -- e.g., "superadmin", "teacher", "homeroom_teacher"
);

create table users (
  id serial primary key,
  name varchar(100) not null,
  email varchar(150) not null unique,
  password_hash text not null,
  role_id integer not null references roles(id),
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Classes and Subjects
drop table if exists classes, subjects cascade;

create table classes (
  id serial primary key,
  name varchar(50) not null,          -- e.g., "1A", "2B"
  teacher_id integer references users(id)
);

create table subjects (
  id serial primary key,
  name varchar(100) not null unique   -- e.g., "Math", "Science"
);

-- Students
drop table if exists students cascade;

create table students (
  id serial primary key,
  first_name varchar(100) not null,
  last_name varchar(100) not null,
  class_id integer references classes(id),
  date_of_birth date,
  created_at timestamp with time zone default now()
);

-- Learning Objectives
drop table if exists learning_objectives cascade;

create table learning_objectives (
  id serial primary key,
  subject_id integer not null references subjects(id),
  description text not null
);

-- Grades
drop table if exists grades cascade;

create table grades (
  id serial primary key,
  student_id integer not null references students(id),
  learning_objective_id integer not null references learning_objectives(id),
  grade_value numeric(5,2) not null,  -- e.g., 85.00
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  unique(student_id, learning_objective_id)  -- one grade per objective
);
```  

## 4. API Design and Endpoints

**API Style**  
- **RESTful** for simple routes (PDF, auth).  
- **tRPC** for business logic with full type safety.

**Key Endpoints and Procedures**

Next.js API Routes (`app/api/...`):  
- **`/api/auth/[...nextauth]`**: Handles sign-in, sign-out, and session via NextAuth.js.  
- **`/api/report/[studentId]`**: Generates a PDF report card for a student using Puppeteer and streams it to the client.

tRPC Procedures (`src/server/routers/...`):  
- **Admin Router** (`admin.ts`):  
  - `createStudent(input)`: Adds a new student to the database.  
  - `listStudents()`: Fetches all students and their class info.  
  - `createSubject(input)`, `listSubjects()`  

- **Teacher Router** (`teacher.ts`):  
  - `listObjectives(subjectId)`: Returns learning objectives for a subject.  
  - `submitGrades(batch)`: Validates and upserts grades for many students at once.  
  - `getGradeSummary(studentId)`: Computes overall performance per subject.

**Communication Flow**  
1. Frontend calls tRPC client to fetch objectives.  
2. Teacher fills in grades; client validates with Zod.  
3. tRPC `submitGrades` runs server-side validation and writes to PostgreSQL.  
4. For PDF, frontend calls the RESTful `/api/report/[studentId]` route.

## 5. Hosting Solutions

**Cloud Provider**  
- **Vercel**: Ideal for Next.js apps, offering serverless functions and global CDNs out of the box.

**Benefits**  
- **Reliability**: Automatic failover and health checks.  
- **Scalability**: Functions scale to zero and grow with traffic.  
- **Cost-effectiveness**: Pay only for bandwidth and function execution time.

**Local Development**  
- **Docker** provides a consistent PostgreSQL instance and environment variables.  
- No surprises when moving from local to cloud.

## 6. Infrastructure Components

- **Load Balancer & CDN**: Managed by Vercel. Traffic is routed to the nearest edge location.  
- **Caching**: Next.js built-in caching for data fetching, plus HTTP caching headers for static assets.  
- **Queueing (optional)**: For heavy tasks like PDF generation, consider adding Redis + BullMQ in future.  
- **Storage**: Temporary files for Puppeteer PDFs are stored in the serverless function’s memory or in an S3 bucket if persistence is needed.

**How They Fit Together**  
1. User hits the Vercel edge, which serves static pages or routes to serverless functions.  
2. Serverless functions run API Routes or tRPC procedures.  
3. Functions talk to PostgreSQL (hosted on a managed cloud database) via Drizzle.  
4. Responses are cached at the edge when appropriate.

## 7. Security Measures

**Authentication & Authorization**
- **NextAuth.js** handles secure sign-in flows (Credentials, Email, Google).  
- **Role-Based Access Control (RBAC)** enforced via `middleware.ts` at the project root.  
- Routes are grouped by role (`(superadmin)`, `(teacher)`) in the App Router.

**Data Protection**
- All connections to the database use SSL/TLS.  
- Sensitive secrets (JWT keys, database URL) stored in environment variables.  
- Passwords hashed with a strong algorithm (e.g., bcrypt).

**Additional Practices**
- Input validation with Zod on both client and server to prevent injection attacks.  
- HTTP security headers (Content Security Policy, X-Frame-Options) configured in Next.js.

## 8. Monitoring and Maintenance

**Monitoring Tools**
- **Vercel Dashboard**: Live logs, error reports, and performance metrics.  
- **Sentry (recommended)**: For capturing runtime errors and alerting.  
- **pgAdmin or Cloud Provider Tool**: For monitoring PostgreSQL performance (CPU, connections, slow queries).

**Maintenance Strategies**
- **CI/CD Pipeline**: GitHub Actions run lint, type checks, and tests (Vitest or Jest). On success, auto-deploy to Vercel’s staging or production.  
- **Database Migrations**: Drizzle’s migration tool to evolve schemas safely.  
- **Dependency Updates**: Automated Dependabot or Renovate PRs for keeping libraries current.

## 9. Conclusion and Overall Backend Summary

The backend of **elementary-reportcard-kit** is built for clarity, safety, and growth. By combining Next.js serverless routes with type-safe tRPC procedures, it provides a robust foundation for user authentication, data management, and PDF report generation. PostgreSQL with Drizzle ORM ensures structured, reliable storage of educational data, while Vercel delivers a scalable, low-maintenance hosting environment. Security is enforced end-to-end via NextAuth.js and middleware-based RBAC. Finally, a CI/CD-driven workflow with monitoring tools keeps the system healthy and evolving.

This architecture aligns with the project’s goals: to quickly launch a report card system that’s secure, maintainable, and performant, while giving developers the confidence of end-to-end type safety and a standardized development experience.