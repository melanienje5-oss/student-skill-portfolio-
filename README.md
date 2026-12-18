# Student Skill Portfolio Platform

**Skillfolio** is a responsive full-stack website for university students to organize skills, projects, certificates and achievements in one place, then choose when to share a portfolio publicly.

## Technology and architecture

- **Frontend:** React, TypeScript, Wouter, Tailwind CSS and Lucide icons.
- **Backend:** Express and typed tRPC procedures. Protected procedures derive the owner from a server-side student session and scope records to that student's database ID.
- **Database:** MySQL-compatible database through Drizzle ORM, with versioned schema and migrations.
- **Authentication:** Email/password registration and login, Node `crypto.scrypt` password hashes with unique salts, opaque random session tokens stored only as SHA-256 hashes, and HttpOnly application cookies. HTTPS Preview defaults to `SameSite=None; Secure`; local plain-HTTP development explicitly opts into `APP_COOKIE_SECURE=false`.
- **Files:** Authenticated uploads are checked for size, declared MIME type and file signature. JPG, PNG and WebP images are limited to 3 MiB; PDF certificates to 5 MiB. Hosted Preview uses durable platform storage when available; the local demonstration fallback stores files beneath `uploads/` and serves them through Express.

## Implemented features

- Responsive editorial landing page, About and searchable published-portfolio discovery; real email registration and login; protected student workspace and unique public portfolio URLs.
- Dashboard overview with portfolio progress, student details, portfolio statistics, quick actions, preview shortcut, publish controls and a working copy-link action.
- Editable profile and public-contact visibility; skills, projects, certificates and achievements with server-validated, owner-scoped create/read/update/delete operations.
- Private portfolio preview; anonymous public pages and Explore results include only published portfolios. Unpublishing makes the public route unavailable.
- Upload replacement for profile images, project thumbnails and certificate documents. The home-page preview uses original generated portfolio artwork.
- All built-in landing-page and sample portfolio artwork is bundled under `client/public/images/portfolio/` and served from the project itself.

## Source layout

```text
client/src/pages/                 Landing, About, auth, Explore, dashboard and portfolios
client/src/components/            Brand and reusable upload control
client/src/lib/                   Typed tRPC/browser client
client/src/index.css               Palette, type system, layouts and responsive styles
client/public/manus-routes.json    Complete page-route manifest
client/public/skillfolio-mark.svg  Site icon and wordmark mark
server/_core/                      Express, context, sessions, tRPC and platform integration
server/routers.ts                  Authentication, dashboard, CRUD, sharing and public reads
server/passwords.ts                Salted scrypt password hashing and verification
server/studentAuth.ts               Student-session creation, lookup and logout
server/studentUploads.ts            Validated durable/local file-upload handling
drizzle/schema.ts                   Users, sessions, profiles and student record tables
drizzle/*.sql                       Versioned MySQL migrations
scripts/smoke-local.ts              Localhost-guarded end-to-end smoke suite
artifacts/screenshots/              Requested desktop, mobile and authenticated page captures
```

## Run locally

Prerequisites: Node.js 20 or later, pnpm 10, and a running local MySQL/MariaDB server. The hosted Preview has a provisioned database; a local MySQL-compatible service is required only for a local demonstration or isolated tests.

1. Create a local database and account (adjust credentials for your machine):

   ```sql
   CREATE DATABASE skillfolio CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'skillfolio'@'127.0.0.1' IDENTIFIED BY 'choose-a-local-password';
   GRANT ALL PRIVILEGES ON skillfolio.* TO 'skillfolio'@'127.0.0.1';
   FLUSH PRIVILEGES;
   ```

2. From the project root, install dependencies and create an environment file:

   ```bash
   pnpm install --frozen-lockfile
   cp .env.example .env
   ```

3. Edit `.env` with your local database credentials, for example:

   ```text
   DATABASE_URL=mysql://skillfolio:choose-a-local-password@127.0.0.1:3306/skillfolio
   APP_COOKIE_SECURE=false
   PORT=3000
   ```

   `APP_COOKIE_SECURE=false` is for **localhost over plain HTTP only**. Leave it unset in HTTPS Preview and production so secure session cookies are used. Never commit `.env` or production credentials.

4. Apply migrations and start the website:

   ```bash
   pnpm db:migrate
   pnpm dev
   ```

   Open `http://localhost:3000` and create a student account. Local uploads are stored beneath `uploads/` (ignored by Git); use persistent disk if you need to keep those uploads between machines.

**Bundled artwork note:** The landing-page hero and three sample project images are committed WebP assets under `client/public/images/portfolio/`. They are served locally by the app and do not require the Manus storage gateway. Student-uploaded profile images, project thumbnails and certificate documents remain user data: Preview/production can use durable platform storage, while local demonstrations use the `/uploads/` fallback. Dynamic uploads are therefore not bundled into the source tree.

Use `pnpm db:push` only after intentionally changing the Drizzle schema; review and commit the generated migration before applying it. Hosted development and production share the project's provisioned database. Do not seed test accounts into it; the smoke test below refuses non-local database hosts.

## Checks and tests

```bash
pnpm check       # TypeScript diagnostics
pnpm test        # Unit and integration-contract tests
pnpm build       # Production client/server bundle
```

The full local CRUD/auth/storage test lives at `scripts/smoke-local.ts`. Run it only against a dedicated MySQL/MariaDB database on `localhost` or `127.0.0.1`, with a local development server already running; it refuses non-local database URLs and cleans up the synthetic accounts and uploaded files it creates.

The route manifest is served at `/manus-routes.json`; the server health route is `/api/health`. The current smoke-test and UI-validation record is in [`TEST_RESULTS.md`](TEST_RESULTS.md). Requested screenshots are in [`artifacts/screenshots/`](artifacts/screenshots/README.md), with a convenient downloadable archive at [`artifacts/screenshots.zip`](artifacts/screenshots.zip).

## Privacy and sharing

New accounts and portfolios start private. Email and professional contact information are not included in a public portfolio unless the student explicitly enables each visibility setting. Public pages return published portfolio data only; credentials and sessions are never part of the public response. Unpublishing does not delete a student's records. The managed object-storage runtime can retain bytes already uploaded; this application does not claim physical erasure through an API that does not expose storage deletion.

## Preview and publication status

The app is running in the WebDev Preview for review. It has **not** been published publicly; a saved project checkpoint and a public website publication are separate actions. Before a broad public launch, add login and registration throttling or equivalent abuse controls; that hardening is outside the current Preview-only scope.

## Verified status

The final TypeScript check, 8 unit tests, production build and localhost-only authenticated end-to-end tests passed on 2026-11-04. The build emits two non-fatal advisories: the platform config script is copied as a public asset rather than bundled, and the main JavaScript chunk is slightly above Vite's default 500 kB warning threshold. See `TEST_RESULTS.md` for scope and notes.
