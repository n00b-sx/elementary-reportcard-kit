# Project Requirements Document (PRD)

## 1. Project Overview

The Elementary Report Card System is a full-stack web application built on Next.js, designed to help elementary school administrators, homeroom teachers, and subject teachers manage student data and generate professional report cards. It provides secure user authentication, role-based dashboards, intuitive forms for entering grades against learning objectives, and automated PDF report generation. By packaging these core features into a well-structured starter kit, the project eliminates boilerplate work so teams can focus on the unique business logic of their school’s grading policies.

This system is being built to streamline the end-to-end process of maintaining master data (students, classes, subjects), recording grades, and producing polished report cards for families. Key objectives include: ensuring data integrity through end-to-end type safety (TypeScript + Drizzle + Zod + tRPC), enforcing fine-grained role-based access control, delivering a cohesive, accessible user interface with `shadcn/ui` components, and enabling on-demand PDF exports via a serverless endpoint. Success will be measured by developer productivity, system reliability (zero data mismatch errors), and user satisfaction (fast load times and an intuitive workflow).

## 2. In-Scope vs. Out-of-Scope

### In-Scope (Version 1)

- User authentication and session management with NextAuth.js (Credentials, Email, Google).
- Role-Based Access Control (RBAC) for Superadmins, Homeroom Teachers, and Subject Teachers.
- Master Data Management: CRUD interfaces for students, teachers, classes, subjects, and objectives.
- Grade Input UI: dynamic tables for entering student grades against learning objectives.
- PDF Report Generation: serverless API route using Puppeteer to create downloadable report cards.
- Schema definitions in Drizzle ORM for all entities, with Zod validation on both frontend and backend.
- Deployment setup with Docker for local development and Vercel for production hosting.

### Out-of-Scope (Later Phases)

- Mobile-native applications (iOS/Android) or offline support.
- Third-party LMS or SIS integrations beyond basic import/export.
- Advanced analytics dashboard or longitudinal performance tracking.
- Real-time collaboration or chat features.
- Automated email notifications or parent portal.

## 3. User Flow

A new teacher visits the app’s home page and signs up or logs in using email or Google via NextAuth.js. Upon successful authentication, the middleware checks their role and routes them to the `/app/(teacher)` dashboard. They see a sidebar listing their assigned classes. Clicking a class expands to show subjects. Selecting a subject brings up the Grade Input page, where a data table lists students and learning objectives. The teacher edits grades inline, with real-time validation powered by Zod and React Hook Form, then clicks “Submit.” A confirmation toast appears, and the grades are persisted via a tRPC call to the backend.

A superadmin logs in and is routed to the `/app/(superadmin)` dashboard. They access Master Data Management screens from the sidebar, choose “Students,” and see a `shadcn/ui` DataTable with existing records. They can add, edit, or delete entries with modal forms. When ready, they navigate to a student’s record and click “Generate Report,” triggering the Puppeteer-powered API to return a PDF file for download.

## 4. Core Features

- **Authentication & Authorization**: NextAuth.js with multi-provider support; middleware enforcing RBAC.
- **Role-Based Dashboards**: Separate layouts and route groups for superadmins (`/app/(superadmin)`) and teachers (`/app/(teacher)`).
- **Master Data Management**: CRUD interfaces for students, teachers, classes, subjects, objectives using `DataTable`, `Input`, `Card`, and React Hook Form.
- **Grade Input Module**: Dynamic, paginated table (TanStack Table) of students vs. objectives with inline editing and validation.
- **PDF Report Generation**: API route `/api/report/[studentId]` using Puppeteer to render and stream PDF report cards.
- **Type-Safe Back-and-Front**: Drizzle ORM schemas + Zod validators + tRPC procedures ensuring end-to-end data consistency.
- **Containerized Dev Environment**: Docker Compose setup including PostgreSQL for reproducible local development.

## 5. Tech Stack & Tools

- **Frontend**: Next.js (App Router), React, TypeScript, Tailwind CSS, `shadcn/ui` components.
- **Forms & Validation**: React Hook Form + Zod.
- **Backend & API**: Next.js API Routes + tRPC (for type-safe RPC endpoints), Node.js, TypeScript.
- **Database**: PostgreSQL accessed via Drizzle ORM.
- **Authentication**: NextAuth.js with Credentials, Email, Google providers.
- **PDF Generation**: Puppeteer in a serverless function.
- **DevOps**: Docker & Docker Compose (PostgreSQL), Vercel (hosting), GitHub Actions (CI/CD).
- **IDE & Plugins**: Recommended: VS Code with ESLint, Prettier, tRPC IntelliSense plugin.

## 6. Non-Functional Requirements

- **Performance**: 
  - Page load times under 2 seconds on a modern broadband connection.
  - API response times under 200 ms for tRPC calls.
  - PDF generation completes within 5 seconds.
- **Security**: 
  - Enforce HTTPS everywhere.
  - Protect against OWASP Top 10 vulnerabilities.
  - Strict RBAC via server middleware.
  - Encrypt secrets and environment variables.
- **Compliance**:
  - Adhere to GDPR and FERPA guidelines for student data privacy.
- **Usability**:
  - WCAG 2.1 AA accessibility standards.
  - Responsive design for tablets and desktops.

## 7. Constraints & Assumptions

- **Assumptions**:
  - PostgreSQL is available in Docker for local development and in production.
  - NextAuth.js providers (Email, Google) are correctly configured with environment variables.
  - Vercel environment supports Puppeteer in serverless functions.
  - Team is familiar with TypeScript, React, and Next.js App Router.
- **Constraints**:
  - No offline functionality in the first version.
  - PDF generation consumes memory—function timeouts and memory limits must be monitored.
  - tRPC incurs a build-time type-checking overhead.

## 8. Known Issues & Potential Pitfalls

- **PDF Performance & Memory**: Puppeteer can be resource-intensive. Mitigate by limiting concurrent requests and increasing function memory.
- **Complex Data Model**: Building and evolving relational schemas for objectives and grades can get tricky. Mitigate with thorough Zod schemas and unit tests.
- **Rate Limits**: If using third-party auth providers, watch for rate limiting on provider APIs.
- **State Management**: Grade Input page holds a lot of form state. If performance lags, consider adding a lightweight store (Zustand or Jotai).
- **Type Mismatches**: Even with end-to-end typing, mismatches can occur if schemas aren’t kept in sync—enforce code reviews and schema tests.

---

This PRD provides a clear, unambiguous guide for the AI model to generate subsequent technical documents (Tech Stack details, Frontend Guidelines, Backend Structure, App Flow, File Structure, IDE rules, etc.) without further clarification needed.