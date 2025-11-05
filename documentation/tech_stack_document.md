# Tech Stack Document for elementary-reportcard-kit

This document explains the technology choices for the elementary-reportcard-kit project in clear, everyday language. It shows how each tool and library fits together to build a secure, reliable, and user-friendly report card system.

## 1. Frontend Technologies

These are the technologies used to build what the user sees and interacts with:

- **Next.js (App Router)**
  - A modern framework for building fast, server-rendered React applications.
  - Provides file-based routing, so pages and layouts follow a clear folder structure (for example, separate folders for teacher or admin dashboards).

- **TypeScript**
  - Adds type checking on top of JavaScript to catch mistakes early.
  - Works hand in hand with form and database schemas for consistency across the app.

- **Tailwind CSS**
  - A utility-first styling tool that makes it quick to design custom layouts without writing lots of custom CSS.

- **shadcn/ui**
  - A set of pre-built, accessible UI components (DataTable, Input, Button, Card) styled with Tailwind.
  - Helps create consistent, data-heavy screens like grade input forms or student lists without reinventing the wheel.

- **React Hook Form + Zod**
  - React Hook Form simplifies form state management in React.
  - Zod provides a schema for form data to validate inputs and ensure only correct data goes in.

- **TanStack Table (optional)**
  - A powerful table library that can power the dynamic grade entry grid.
  - Manages sorting, pagination, and efficient rendering of large data sets.

## 2. Backend Technologies

These tools run on the server, handle data, and power the application logic:

- **API Layer**
  - **Next.js API Routes** for standalone endpoints (for example, a PDF generation route).
  - **tRPC** (optional enhancement) for end-to-end type safety between backend procedures and frontend calls.

- **Authentication**
  - **NextAuth.js** to handle sign-in via credentials, email, or Google providers.
  - A custom `middleware.ts` file to check user roles (Admin, Homeroom Teacher, Subject Teacher) on each request.

- **Database and ORM**
  - **PostgreSQL** as the relational database to store structured data like students, teachers, classes, and grades.
  - **Drizzle ORM** to define database tables and queries in TypeScript, ensuring compile-time safety for SQL operations.

- **PDF Generation**
  - **Puppeteer** in a serverless function to create printable report cards on demand.

## 3. Infrastructure and Deployment

These components ensure the app runs smoothly in development and production:

- **Docker**
  - Provides a consistent local environment that includes the PostgreSQL database and all services in the same setup.

- **Vercel**
  - A cloud platform optimized for Next.js apps.
  - Automatically deploys changes and scales serverless functions for API routes.

- **Version Control**
  - **Git** with GitHub repositories to track code history and collaborate.

- **CI/CD Pipeline (GitHub Actions)**
  - Automatically runs linting (ESLint), formatting (Prettier), and tests (Vitest or Jest) on every push.
  - Deploys the app to Vercel when changes are merged into the main branch.

## 4. Third-Party Integrations

The project uses external services to enhance functionality:

- **NextAuth.js Providers**
  - Google and email providers out of the box for easy login options.

- **Puppeteer**
  - A headless browser library used to render HTML pages into PDF documents.

- **tRPC** (if enabled)
  - Not a third-party service, but a library that bridges backend and frontend with shared types.

*(There are no payment processors or analytics tools integrated by default.)*

## 5. Security and Performance Considerations

Measures taken to protect data and keep the app responsive:

- **Role-Based Access Control (RBAC)**
  - `middleware.ts` checks each user’s session and role before allowing access to protected routes.

- **Schema Validation**
  - Zod schemas validate data on both client (React Hook Form) and server (tRPC or API routes) to prevent bad data from entering the system.

- **Type Safety**
  - TypeScript and Drizzle ORM catch many errors at compile time, reducing unexpected runtime failures.

- **Serverless Functions**
  - API routes and PDF generation run in isolated, stateless functions that scale automatically and avoid overloading the main server.

- **Performance Tuning**
  - Streaming PDFs back to the client to reduce memory usage.
  - Caching generated reports if the same PDF is requested multiple times.
  - TanStack Table’s efficient rendering for large grade tables.

## 6. Conclusion and Overall Tech Stack Summary

This project uses a modern, full-stack JavaScript/TypeScript setup designed for rapid development, safety, and performance:

- Frontend: Next.js, TypeScript, Tailwind CSS, shadcn/ui, React Hook Form, Zod, TanStack Table
- Backend: Next.js API Routes, tRPC (optional), NextAuth.js, Drizzle ORM, PostgreSQL, Puppeteer
- Infrastructure: Docker, Vercel, GitHub Actions, ESLint, Prettier

These choices align with the goal of building a secure, scalable, and maintainable report card system. They provide end-to-end type safety, reusable UI components, and a clear path for adding business logic like grade calculations and PDF reports—making it easy for developers to focus on delivering valuable educational features.