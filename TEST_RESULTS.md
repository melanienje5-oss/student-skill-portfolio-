# Test results — Student Skill Portfolio Platform

**Run date:** 2026-11-04

**Scope:** Final source on the initialized WebDev project, hosted Preview and a separate local MariaDB test database. No test account or portfolio was inserted into the managed database.

## Automated checks

| Check | Result | Evidence |
| --- | --- | --- |
| `pnpm check` | **PASS** | TypeScript completed without actionable diagnostics. |
| `pnpm test` | **PASS** | 3 test files, 8 tests passed (password hashing/verification, session logout and starter platform integration contract). |
| `pnpm build` | **PASS** | Vite client and bundled Express server built successfully. |
| `pnpm db:migrate` | **PASS** | The additive student-portfolio migration was applied and verified; the managed database contained zero accounts both before and after. |
| `scripts/smoke-local.ts` | **PASS** | All 22 logged PASS checks passed against a dedicated local-only MariaDB database. The script refuses non-local database hosts and removes the synthetic accounts/uploads it creates by default. |

The production build emits two non-fatal advisories: `/api/platform/config.js` is copied to the public output rather than bundled, and the main client chunk exceeds Vite's default 500 kB size warning. Neither prevented a successful build.

## Local integration coverage

The isolated full-stack smoke test verified server health; password confirmation validation; registration and session creation; duplicate-email rejection; invalid-credential rejection; authenticated requests after session creation; profile creation/edit and persistence; accepted project/profile image uploads and PDF certificate upload; unsupported MIME rejection; oversized image rejection; bad image-signature rejection; skills and projects create/edit/delete; cross-student skill update/delete and project-delete denial; unsafe project URL rejection; certificate and achievement create/edit/delete; private preview contact redaction; denial of unpublished portfolio access; unique share URL; public portfolio response with skills/projects/certificate/achievement; Explore search; explicitly enabling then disabling public email/contact fields; unpublish access denial; logout; subsequent valid login; and durable records across a new session.

## Browser/UI checks

Using only a temporary account in the local test database, the browser confirmed that login opens the dashboard, Settings/Profile/Skills/Projects pages render persisted content, logout routes back to login, and re-opening `/dashboard` without a session redirects to login. The publish button changed the portfolio state, the copy button displayed **“Link copied”**, and unpublish returned the account to its private state. The public route displayed the portfolio sections with private contact details absent. Certificate and achievement forms were source-reviewed and their backend CRUD was exercised by the smoke test; those two form workflows were not separately driven in the browser. The synthetic account and its local test uploads were removed during teardown.

The Preview server returned HTTP 200 from `/api/health` and `/manus-routes.json`; its manifest lists nine declared page-route patterns. The public Explore page rendered the real empty state after the schema was installed. Managed `users` remained at **0 rows** after migration and testing.

## Delivered captures

The screenshot bundle contains desktop/mobile landing pages, About, Explore, Login, Register, dashboard overview, profile, skills, projects and three public-portfolio captures (opening, content and footer). Authenticated screens use clearly synthetic “Sample Student” data from the isolated local database, not a real user's profile.

## Conditional public-launch hardening

Login and registration do not currently have rate-limiting or comparable abuse controls. This is a pre-launch hardening item if the application is opened for broad public registration; it is not a blocker for the requested Preview/demo-only delivery, and the site has not been published publicly.

## Environment limitation

At the time of this test run (2026-11-04), the generated hero and sample project art used stable, platform-managed image paths. The WebDev Preview/published host resolved them; direct development-port requests bypassed the platform proxy. Local application routes and the `/uploads/` fallback were exercised independently.

## Bundled-artwork follow-up (2026-12-18)

The four built-in landing-page and sample portfolio images are now bundled in `client/public/images/portfolio/` and referenced by local `/images/portfolio/...` URLs. TypeScript diagnostics and the production build passed after this change, and each of the four image URLs returned HTTP 200 with `image/webp` content from the running development server. Student-uploaded media remains user data: Preview/production can use durable platform storage, while local demonstrations use the `/uploads/` fallback; these dynamic uploads are not bundled into the repository.
