# EduLearn LMS

A local full-stack learning platform using **Next.js (App Router, React, TypeScript)**, a separate **Node.js / Express API**, and **MySQL 8**. This replaces the Laravel/Blade architecture in the original brief.

## Current release

This is Phase 1 plus the initial course and enrollment workflow, **not the complete seven-phase LMS**.

- [x] Responsive public landing page, catalog, course details, and About page
- [x] Student registration, login/logout, database-backed sessions, account suspension
- [x] Student, teacher, and administrator dashboards with live database counts
- [x] Profile editing and password change with session revocation
- [x] Password reset through configurable SMTP, hashed expiring single-use tokens
- [x] Admin account creation, role and suspension management, category creation
- [x] Teacher/admin course creation, editing, draft/published/archived states
- [x] Published course search, student enrollment and unenrollment, unique enrollments
- [x] SQL migrations, development account seed, security/API tests
- [ ] Ordered sections, lessons, private uploads, video resources, completion tracking
- [ ] Assignments, submissions, grading, quizzes, timed attempts, results
- [ ] Notifications, discussions, announcements, reminders, reports, CSV export
- [ ] Optional email verification, certificates, and deployment integration

No demo course records or statistics are substituted for database queries. Empty installations display empty states. Course enrollment does not yet provide lesson delivery. Do not deploy this phase as a complete production LMS.

## Prerequisites

- Node.js 22 or newer (the current workspace has Node 24)
- npm (use `npm.cmd` in PowerShell when script execution policy blocks `npm.ps1`)
- MySQL 8, running locally

## Install and run (Windows PowerShell)

From `D:\collage project\svgu`:

```powershell
npm.cmd ci --cache .npm-cache
if (!(Test-Path apps/api/.env)) { Copy-Item apps/api/.env.example apps/api/.env }
```

Start Apache and MySQL in XAMPP, then import `apps/api/database/xampp-setup.sql` in phpMyAdmin. It creates the `moodle` database and all current LMS tables. Copy `apps/api/.env.example` to `apps/api/.env`; the defaults use the common local XAMPP account (`root` with an empty password). Change `DB_USER` or `DB_PASSWORD` if your MySQL setup differs, and set a `DEMO_PASSWORD` of at least 12 characters. The API always loads that file relative to its source location, independent of the shell's current directory. Existing process environment variables take precedence over the file.

```powershell
npm.cmd run db:seed
npm.cmd test
npm.cmd run typecheck
npm.cmd run build
npm.cmd run dev
```

Open **http://localhost:3000**. The API listens on **http://127.0.0.1:4000** and is accessed through Next.js's same-origin `/api` proxy. Use `localhost` consistently; `APP_ORIGIN` must match the frontend's exact origin. To change the API address, copy `apps/web/.env.example` to `apps/web/.env.local` and edit `API_URL`.

Development accounts after seeding:

| Role | Email | Password |
| --- | --- | --- |
| Administrator | admin@edulearn.local | Your DEMO_PASSWORD |
| Teacher | teacher@edulearn.local | Your DEMO_PASSWORD |
| Student | student@edulearn.local | Your DEMO_PASSWORD |

The seed runs only outside production, preserves existing accounts/passwords, and adds four subject categories. Student registration creates student accounts. Faculty have separate login and registration pages; faculty registration requires `FACULTY_REGISTRATION_CODE` in `apps/api/.env` and saves credentials in `users` and faculty details in `faculty`. Keep this invite code private and share it only with approved instructors. Faculty can update their department, designation, qualification, specialization, phone, and bio in dashboard account settings. Admins use `/admin/login`; system owners create administrator accounts through the admin dashboard. Admin credentials are stored in `users`, with department, title, and phone in `admins`. Run `npm run db:migrate` to create both role tables in an existing database. A teacher can create, edit, and publish courses from the faculty workspace; a student can find and enroll in published courses. Admins can inspect all courses and manage accounts. Suspended users lose access immediately because every authenticated request reloads their database record.

## Structure

```text
apps/
  api/
    database/migrations/    Versioned MySQL schema
    scripts/               Migration runner and development seed
    src/
      app.js               API routes, validation, role checks, error handling
      config.js            Environment loading
      repository.js        Parameterized SQL and database transactions
      security.js          Password hashing and opaque tokens
      server.js            Server entry point
    test/                  HTTP authentication and permission tests
  web/
    src/app/               Next.js pages and responsive styles
    src/components/        Shared UI, auth forms, auth state
    src/lib/               Typed API client
```

## Security decisions

- Passwords use salted Node.js scrypt. Session and reset tokens use 256-bit random values; only SHA-256 hashes are stored in MySQL.
- Session cookies are HttpOnly, SameSite=Lax, expire after seven days, and use Secure in production. Password changes, reset, and admin permission changes revoke sessions.
- All mutating API requests require the configured Origin and `X-Edulearn-Request: 1`. Keep the API private behind the frontend proxy. No permissive CORS configuration is enabled.
- Zod validates and restricts inputs. SQL values are parameterized. React escapes course text; HTML rich text is not accepted.
- Rate limits cover API and authentication routes. In-memory rate limits suit a single API process; use a shared store before scaling.
- Permission changes, course updates, enrollment, and password reset use transactions. Foreign keys and unique constraints protect data integrity.
- Admins cannot edit their own permissions. The repository protects the last active admin and prevents conversion of course-owning teachers to students.
- SQL DDL auto-commits in MySQL: back up before migrations and repair a partially applied failed migration before rerunning. The runner uses a MySQL advisory lock and tracks successful migrations.
- Login errors do not distinguish absent, incorrect, and suspended accounts. Password reset responses do not reveal account existence. Reset tokens are never logged.
- Configure `SMTP_HOST`, `SMTP_PORT`, credentials, and `MAIL_FROM` for password reset and the Contact Us form. Set `CONTACT_EMAIL` to the institution inbox that should receive contact messages. Without mail settings, the form directs visitors to their institution administrator. Email verification is deferred.
- User and course listings currently return at most 200 records. Pagination, full audit coverage, and advanced reporting are subsequent work. The teacher overview uses the current course-list limit.
- Expired session/reset records are rejected automatically. Schedule periodic database cleanup before production use: `DELETE FROM sessions WHERE expires_at < UTC_TIMESTAMP(); DELETE FROM password_resets WHERE expires_at < UTC_TIMESTAMP();`.

## Tests and verification

`npm.cmd test` runs Node's test runner with Supertest against an injected in-memory repository. It verifies HTTP-level registration, role escalation rejection, login/logout, session expiry/suspension, CSRF origin checks, validation, password changes, reset expiry/single-use, protected admin routes, course permission responses, and safe database errors. These tests **do not validate MySQL transactions or constraints**.

Database integration tests are available with `npm.cmd run test:db`. Set `DB_TEST_NAME` in `apps/api/.env` to the name of a **separate, empty, disposable database** ending in `_test`. They create tables there and preserve the application database. MySQL credentials and schema migration success must be verified separately before claiming an end-to-end working installation.

The frontend checks are `npm.cmd run typecheck` and `npm.cmd run build`. Browser and database verification results for this workspace are recorded in `VERIFICATION.md`.

## Deployment and backup

Build the frontend with `npm.cmd run build`; run `npm.cmd run start -w apps/web` and `npm.cmd run start -w apps/api` as supervised processes. For a split deployment such as Vercel (web) and Render (API), set `API_URL` on the web service to the API's HTTPS URL, and set `APP_ORIGIN` on the API to the web site's exact HTTPS origin. The API binds to `0.0.0.0` in production (override with `HOST` if needed); hosting platforms provide `PORT`. Configure database credentials as host environment variables, never in the repository. Set `DB_SSL=true` when the database provider requires TLS; optionally set `DB_SSL_CA` to its PEM certificate (use `\n` for line breaks if entering it as one environment-variable line). The API service must be reachable by the web service, so protect it with HTTPS and keep its environment secrets private. Use a restricted database user, encrypted off-host backups, and monitor `/api/health` (including database connectivity). Do not run demo seeds in production. Run migrations as a controlled deployment step before starting the new version.

Back up with `mysqldump --single-transaction -u YOUR_BACKUP_USER -p edulearn > edulearn-backup.sql`; the interactive `-p` prompt keeps the password out of shell history. Protect backups because they include private account data and password hashes. Regularly test restoring into a separate database. Additional storage backups will be required when uploads are implemented.
