# Security Guidelines for elementary-reportcard-kit

This document defines the security principles, controls, and best practices for the **elementary-reportcard-kit** project. It is intended to guide developers, DevOps engineers, and security reviewers to ensure the application is built and operated securely by design.

---

## 1. Security Objectives & Threat Model

**Primary Goals**
- Protect student and teacher PII (names, IDs, grades).
- Ensure only authorized roles (Admins, Homeroom Teachers, Subject Teachers) can access or modify data.
- Maintain data integrity in grade calculations and report generation.
- Prevent common web attacks (XSS, CSRF, SQL injection, etc.).
- Secure the API endpoints and backend services.

**Key Threats**
- Unauthorized access via weak authentication or misconfigured RBAC.
- Injection attacks against the Drizzle/PostgreSQL layer.
- Cross-site scripting or CSRF in the React/Next.js UI.
- Leakage of secrets or sensitive data in logs, error messages, or public repositories.
- Denial-of-service (DoS) against the PDF generation function.

---

## 2. Secure Design & Architecture (Security by Design)

- **Least Privilege**: Grant the database user only the minimal rights (SELECT, INSERT, UPDATE on necessary tables). Service accounts for tRPC or NextAuth should have scoped permissions.
- **Defense in Depth**: Combine:
  - Edge security (Vercel/TLS).
  - Application firewall (rate limiting, WAF rules).
  - Data layer protections (parameterized queries via Drizzle).
- **Secure Defaults**: All new routes are private by default; explicit middleware enables public endpoints.
- **Fail Securely**: On errors, return generic messages; log detailed stack traces only in staging.

---

## 3. Authentication & Access Control

### 3.1 NextAuth.js Configuration
- Configure providers (Credentials, Email, Google) in `app/api/auth/[...nextauth]/route.ts`.
- Enforce strong password policies (minimum length, complexity) in the Credentials provider.
- Store password hashes with **Argon2** or **bcrypt** and unique salts.
- Rotate secrets used to sign JWTs periodically; store them in a secrets manager (e.g., Vercel Environment Variables, AWS Secrets Manager).

### 3.2 Session Management
- Use secure, HttpOnly, SameSite=Strict cookies for sessions.
- Enforce both idle and absolute session timeouts via `NextAuthOptions`.
- Implement secure session termination on logout; revoke tokens or destroy sessions server-side.
- Protect against session fixation by regenerating session IDs on login.

### 3.3 Role-Based Access Control (RBAC)
- Define roles centrally (`Admin`, `HomeroomTeacher`, `SubjectTeacher`).
- Enforce checks in `middleware.ts` at the App Router level:
  - Inspect the user’s session and role.
  - Redirect unauthorized roles to `/403` or login page.
- On the server side (tRPC or API routes), verify roles before executing business logic.

### 3.4 Multi-Factor Authentication (MFA)
- Plan for optional MFA (e.g., TOTP or SMS) for Admin accounts.
- Store MFA secrets encrypted at rest; allow recovery codes with secure display.

---

## 4. Input Validation & Output Encoding

- **Client- and Server-Side Validation**: Use **Zod** schemas for every form (React Hook Form) and re-use them in tRPC or Next.js API routes for server validation.
- **Prevent Injection**: Always use Drizzle’s parameterized queries; never interpolate raw values into SQL.
- **XSS Mitigation**: Apply React’s escaping for all user data in the UI. For any HTML content (comments, notes), sanitize with a vetted library (e.g., DOMPurify).
- **CSRF Protection**: For non-GET requests, implement CSRF tokens via NextAuth or a custom synchronizer token. Verify them server-side.
- **Safe Redirects**: Validate redirect URLs against an allow-list when using query-based redirects after login (
  `next-auth` callback).

---

## 5. Data Protection & Privacy

- **Encrypt In Transit**: Enforce HTTPS (TLS 1.2+) on all Vercel deployments; disable HTTP.
- **Encrypt At Rest**: Rely on managed Postgres encryption (PG encrypted disks) or cloud provider encryption at rest.
- **Secret Management**: Do not store secrets in source code or `.env` committed to Git. Use Vercel Environment Variables or a dedicated vault.
- **PII Handling**: Mask or omit sensitive fields in API responses unless explicitly required. Log only user IDs, not full names or PII.
- **Log Management**: Sanitize logs to remove credentials, tokens, or large grade payloads.

---

## 6. API & Service Security

- **HTTPS-Only**: All `app/api/*` routes served over TLS; redirect HTTP to HTTPS.
- **Rate Limiting & Throttling**: Apply rate limits to sensitive endpoints (e.g., `/api/report/[studentId]` for PDF generation), using a serverless-friendly limiter (e.g., Upstash, Vercel’s built-in rate limiting).
- **CORS Policy**: Configure a strict allow-list of origins in API routes (if using fetch from other domains).
- **Least Exposure**: Return only the required fields in responses (avoid sending internal IDs or debug flags).
- **Proper HTTP Verbs**: Enforce POST for mutations, GET for reads, DELETE for removals. Reject unsupported verbs with 405.
- **API Versioning**: Namespace critical endpoints (e.g., `/api/v1/grade`) to allow safe evolution.

---

## 7. Web Application Security Hygiene

- **Security Headers** (set via custom `next.config.js` or middleware):
  - `Content-Security-Policy`: Restrict scripts, styles, and fonts to trusted sources.
  - `Strict-Transport-Security`: `max-age=63072000; includeSubDomains; preload`
  - `X-Frame-Options`: `DENY`
  - `X-Content-Type-Options`: `nosniff`
  - `Referrer-Policy`: `strict-origin-when-cross-origin`
- **Secure Cookies**: Always use `HttpOnly`, `Secure`, and `SameSite=Strict`.
- **Clickjacking Protection**: Via `X-Frame-Options` or CSP `frame-ancestors 'none'`.
- **Client-Side Storage**: Avoid storing JWTs or PII in `localStorage` or `sessionStorage`.
- **Subresource Integrity (SRI)**: For any third-party CDN imports, include integrity hashes.

---

## 8. Infrastructure & Configuration Management

- **Docker Hardening**:
  - Use minimal base images (e.g., `node:lts-alpine`).
  - Run processes as non-root.
  - Only expose Postgres port on a private network.
- **Change Default Credentials**:
  - PostgreSQL default password must be changed; source from a secrets manager.
- **Network Hardening**:
  - Only open port 443 for web traffic; limit SSH or DB ports to trusted IPs.
- **Software Updates**:
  - Regularly update Node.js, OS packages, Postgres, and dependencies.
- **Disable Debug in Production**:
  - Ensure `next.config.js` disables build-time debugging and verbose logs in prod.

---

## 9. Dependency Management

- **Secure Dependencies**:
  - Vet all packages (`Next.js`, `shadcn/ui`, `Drizzle ORM`, `NextAuth.js`, `Puppeteer`).
  - Remove unused dependencies promptly.
- **Vulnerability Scanning**:
  - Enable GitHub Dependabot or similar SCA tooling.
  - Address high- and critical-severity alerts immediately.
- **Lockfile Enforcement**:
  - Commit and maintain `package-lock.json` for reproducible builds.

---

## 10. Monitoring, Logging & Incident Response

- **Centralized Logging**:
  - Use a log aggregator (e.g., Sentry, Logflare) with sampling.
  - Log authentication events and role escalations.
- **Alerts**:
  - Trigger alerts on repeated 401/403 errors or rate-limit hits.
- **Incident Response**:
  - Maintain a runbook for security incidents.
  - Revoke compromised credentials; rotate secrets.

---

## 11. Developer Responsibilities & Best Practices

- Conduct security reviews for all PRs, focusing on authentication, authorization, and input handling.
- Write unit and integration tests for critical logic (grade calculations, PDF generation).
- Document new endpoints and data models, including security considerations.
- Follow the principle of **Keep Security Simple**: prefer clear, minimal code over complex abstractions.
- Flag any uncertainty about security design for a dedicated review.

---

By adhering to these guidelines, the **elementary-reportcard-kit** will maintain a strong security posture, protecting sensitive educational data and ensuring a trusted experience for administrators, teachers, and students alike.