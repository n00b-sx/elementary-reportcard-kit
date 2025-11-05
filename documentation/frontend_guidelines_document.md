# Frontend Guideline Document

This document explains how the front end of the **elementary-reportcard-kit** is built and organized. It covers the overall setup, design rules, component structure, and the tools we use. You don’t need a deep technical background—just follow along, and you’ll understand how everything fits together.

## 1. Frontend Architecture

### Overview
- **Framework**: Next.js (with the App Router) provides file-based routing and server components. It handles page loading, data fetching, and server-side rendering out of the box.
- **Language**: TypeScript ensures type safety across the entire codebase—frontend, API routes, and database schemas.
- **UI Library**: `shadcn/ui` (built on Tailwind CSS) offers a set of ready-made, accessible components (DataTable, Button, Card, Input, etc.) that we use throughout the app.
- **Styling**: Tailwind CSS powers utility-first styles, letting us build custom layouts and themes quickly.

### Scalability, Maintainability, Performance
- **Scalability**: The App Router’s file structure makes it easy to add new pages or role-based sections (like `/app/(teacher)` or `/app/(superadmin)`).
- **Maintainability**: Component-based approach keeps UI pieces small and reusable. With TypeScript and shared Zod schemas, data shapes stay consistent everywhere.
- **Performance**: Server components in Next.js reduce client bundle size. We also use lazy loading and code splitting (dynamic imports) to load only what the user needs.

## 2. Design Principles

### Usability
- Clear navigation and labels help users (teachers, admins) find what they need without confusion.
- Forms built with React Hook Form and Zod ensure real-time validation and user feedback.

### Accessibility
- All interactive components meet WCAG standards (proper focus states, keyboard navigation, ARIA attributes).
- Contrast ratios follow best practices for text and UI elements.

### Responsiveness
- Layouts adapt to different screen sizes via Tailwind’s responsive utilities.
- Tables, forms, and dashboards scale down gracefully on tablets and mobile devices.

### Consistency
- We rely on a shared color palette, typography scale, and component set to ensure a uniform look and feel.

## 3. Styling and Theming

### Styling Approach
- **Utility-First**: Tailwind CSS lets us add classes directly in JSX for margins, padding, colors, and more.
- **Component Classes**: We wrap Tailwind utilities in our own component classes (`ui/Button.tsx`, `ui/Card.tsx`) to avoid duplication.

### Theming
- **Light and Dark Modes**: Configured in `tailwind.config.js` with the `darkMode: 'class'` option.
- **CSS Variables**: Used for primary and secondary colors, so we can switch themes by toggling a `dark` class on `<html>`.

### Visual Style
- Overall style is **modern flat design** with subtle **glassmorphism** accents on cards and modals (frosted-glass backgrounds with a slight blur).

### Color Palette
- Primary: #1E40AF (indigo)
- Secondary: #9333EA (purple)
- Accent: #F59E0B (amber)
- Background: #F3F4F6 (gray-100) / Dark: #1F2937 (gray-800)
- Surface: #FFFFFF / Dark: #111827 (gray-900)
- Text Primary: #111827 (gray-900) / Dark: #F9FAFB (gray-50)
- Text Secondary: #4B5563 (gray-600) / Dark: #9CA3AF (gray-400)
- Success: #10B981 (emerald)
- Error: #EF4444 (red)

### Typography
- **Font Family**: Inter, a modern, highly legible sans-serif.
- **Font Sizes**: Defined in Tailwind (sm, base, lg, xl) to create a clear hierarchy.

## 4. Component Structure

### Organization
- **`app/`**: Top-level routes and page components, grouped by role (e.g., `(teacher)`, `(superadmin)`).
- **`components/ui/`**: Shared, styled UI components: `Button.tsx`, `Input.tsx`, `Card.tsx`, `DataTable.tsx`.
- **`components/grade/`**: Grade-specific components like `GradeInputTable.tsx`, `ObjectiveSelector.tsx`.
- **`hooks/`**: Custom hooks for data fetching (tRPC), form helpers, or persistent state.

### Reusability
- Each component accepts props to customize behavior, so we avoid code duplication.
- Common patterns (modals, dropdowns) live in `components/ui/` and can be used anywhere.

## 5. State Management

### Approach
- **Server State**: Fetched and cached with tRPC or Next.js Server Components.
- **Form State**: Handled by React Hook Form, with validation by Zod. This keeps forms fast and reliable.
- **Local UI State**: For small bits (open/close modals, unsaved changes), we use React’s `useState` or a light library like Zustand if state must be shared across distant components.

## 6. Routing and Navigation

### Routing
- Next.js App Router automatically matches `app/(role)/page.tsx` and dynamic routes (`[studentId]`).
- Route groups (`(teacher)`, `(superadmin)`) let us apply different layouts and middleware checks.

### Navigation
- We use Next.js `<Link>` components for client-side navigation.
- A persistent sidebar or topbar shows role-specific menu items (e.g., “Manage Students” for admins, “Enter Grades” for teachers).
- Breadcrumbs on nested pages help users know where they are.

## 7. Performance Optimization

- **Code Splitting**: Dynamic imports for heavy components (e.g., DataTable) so they only load when needed.
- **Lazy Loading**: Non-critical images and charts use `loading="lazy"`.
- **Asset Optimization**: SVG icons inlined, images optimized by Next.js Image component.
- **Server Components**: Data fetching occurs on the server, sending minimal JavaScript to the browser.
- **Caching**: tRPC or SSG (static props) where possible, plus HTTP caching headers on API responses.

## 8. Testing and Quality Assurance

### Testing Strategies
- **Unit Tests**: Vitest or Jest for logic functions (e.g., `gradeCalculator.ts`), component snapshot tests.
- **Integration Tests**: React Testing Library to test component interactions (forms, tables).
- **End-to-End Tests**: Playwright or Cypress to simulate user flows: login, role-based navigation, grade submission, PDF download.

### Tools and Config
- **ESLint** with Next.js and TypeScript rules to catch code issues early.
- **Prettier** for consistent formatting.
- **GitHub Actions** to run tests on every pull request.
- **Storybook** (optional) for building and documenting complex components in isolation.

## 9. Conclusion and Overall Frontend Summary

This guideline lays out a clear, maintainable, and performant front end for the elementary-reportcard-kit. We use Next.js with TypeScript, Tailwind CSS, and `shadcn/ui` to build a modern, responsive UI. Component-based architecture and shared schemas (Zod + Drizzle) ensure data consistency and code reuse. With role-based routing, server components, and performance optimizations, the application scales smoothly as features grow. Finally, a solid testing setup and CI/CD pipeline keep quality high and deployments reliable.

By following these guidelines, developers—regardless of prior experience—can confidently extend, maintain, and improve the report card system.