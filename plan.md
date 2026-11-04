# Student Skill Portfolio Platform — implementation plan

## Product and technical approach

Build the requested responsive, full-stack student portfolio platform on the initialized `web-db-user` starter. Use React 19 + TypeScript + Tailwind CSS for the browser application, Wouter for page routes, and Lucide icons; use the starter's Express server and tRPC procedures for validated application APIs. Use Drizzle ORM with the provisioned MySQL-compatible managed database in the hosted preview. For local demonstrations, use a locally installed MySQL/MariaDB-compatible database through `DATABASE_URL`, with the committed migrations and documented setup. These are established starter dependencies, avoid a separate paid API or subscription, and keep the app's data persistent. The platform's managed preview/server/database provide its hosted environment; no public deployment is included in this implementation unless separately requested.

The brief explicitly requires email/password registration, so implement application-owned authentication rather than substituting an OAuth-only sign-in. Validate and normalize registration fields on the server; hash passwords with Node's built-in `crypto.scrypt` and unique salts; enforce unique emails; create random opaque session tokens whose hashes are stored in a sessions table; set a separate HttpOnly application cookie and check its session for every protected operation. Use `SameSite=None; Secure` for HTTPS Preview, while documenting an explicit local HTTP cookie setting for localhost. Every database query that reads or mutates private records is scoped to the authenticated student's user ID. Public portfolio procedures return only a published portfolio's explicitly public profile and portfolio records, never credentials, session fields, private contacts or private/unpublished data.

Add Drizzle tables/migrations for user account and registration details, student profile and public-contact controls, skills, projects, certificates, achievements, and database-backed sessions/publishing state. Use relational owner IDs, unique email and public slug constraints, server-side Zod validation, and consistent create/list/update/delete procedures. For photographs, thumbnails and certificate documents, validate authentication, MIME type, extension and byte limit on the server before upload; store stable object paths and ownership metadata rather than browser-only/localStorage data. Use the platform's durable managed asset paths in Preview and production, while documenting a local upload mode for demonstrations. Do not promise physical removal from managed object storage where the platform exposes no deletion endpoint.

## Main interface and routes

Use a public landing page (`/`) with the exact heading “Your skills deserve to be seen.”, the platform explanation, Login/Get Started/Explore links, a genuine portfolio preview, feature and process sections, and footer; add About (`/about`) and Explore Portfolios (`/explore`). Add working `/register` and `/login` flows. Protect `/dashboard` and its Overview, Profile, Skills, Projects, Certificates, Achievements, Portfolio and Settings views behind the real session. Add `/portfolio/:slug` for published, anonymous portfolio viewing; unpublished slugs must produce a not-found response. Keep an explicit route manifest synchronized with all page routes. The dashboard should link directly to every CRUD section and expose real counts, completion progress, quick-add actions, preview, publishing state and copy-link action. Forms must submit through the API and show accessible validation, loading, success and failure states. Add responsive desktop/tablet/mobile layouts and appropriate empty states. No hiring, jobs, feed, messaging, or subscription functions.

## Design and visual system

- **Design movement:** Contemporary editorial Swiss-modernism, expressed as a portfolio publication rather than an institutional admin portal.
- **Core principles:** Clear typographic hierarchy; generous but purposeful whitespace; useful, visible interactions; private-by-default profile data.
- **Color philosophy:** Warm `#F5F3EE` paper grounds the interface, `#171717` provides confident legibility, restrained `#D63C35` signals the next action, and `#D9D9D9` keeps structure quiet; white is reserved for content surfaces. Avoid an all-black experience, overusing red, and decorative gradients.
- **Layout paradigm:** Magazine-like editorial split compositions on public pages; compact, persistent navigation beside a wider working canvas in the dashboard; asymmetric image/text balance rather than a uniform centered card grid.
- **Signature elements:** A red folio-corner mark; fine grey rules and section numbering; portfolio cards with oversized serif project titles and neatly aligned metadata.
- **Interaction philosophy:** Every control has a clear result, uses consistent button language, and provides inline feedback; subtle focus, hover and state transitions reinforce precision without slowing work.
- **Animation:** Restrained 150–220 ms opacity/color/position transitions for hover, menus and route entrances; honor reduced-motion preferences; no looping, parallax or decorative motion.
- **Typography system:** Inter for navigation, body and form labels; a refined editorial serif such as DM Serif Display for hero and major portfolio titles; use a small, consistent scale and comfortable body leading.
- **Brand essence:** A focused place for university students to make the work behind their skills visible; precise, encouraging, considered.
- **Brand voice:** Direct, warm and evidence-led. Examples: “Your skills deserve to be seen.” and “A clearer picture of what you can do.”
- **Wordmark & logo:** Lowercase “skillfolio” wordmark with a bespoke small vermilion page-corner/folio glyph; never render it as an unmodified default logo.
- **Signature brand color:** Vermilion `#D63C35`, used as a deliberate editorial accent rather than a large-area background.

## Planned source organization

- `client/src/pages/`: landing, public discovery, authentication, dashboard and public portfolio pages.
- `client/src/components/`: shared navigation, dashboard shell, forms, data lists/cards, dialogs, empty/loading/error states and reusable upload controls.
- `client/src/lib/`: tRPC client, route helpers, validation/display helpers and session-aware navigation.
- `client/src/index.css`: design tokens, font loading, global typography, responsive layout and interaction states.
- `server/_core/`: existing Express, session-cookie and request-context integration, preserved and extended for application-owned sessions.
- `server/routers.ts` and new `server/features/`: authenticated tRPC procedures, ownership checks, public read-only portfolio procedures and upload validation.
- `server/db.ts`, `drizzle/schema.ts`, `drizzle/relations.ts`, `drizzle/*.sql`: query helpers, normalized schema, relations and versioned migrations.
- `public/manus-routes.json`: complete, synchronized website route manifest.
- `README.md`: architecture, setup/environment configuration, MySQL/MariaDB creation, migrations, local run, upload configuration, features, test commands and honest validation results.

The initialized stack, `package.json`, managed service configuration and starter-auth files are in the actual repository; adapt those in place and preserve working host integration. Keep secrets server-side and use the host's registered TypeScript diagnostics before and during development.

## Delivery boundaries

Deliver maintainable source and migrations, all implemented page and CRUD paths, local setup and `.env.example`, accessible responsive layouts, README, test results, and the requested screenshots of landing, dashboard, profile, skills, projects and public portfolio. Exercise registration, valid/invalid login, authenticated CRUD, public/private publishing behavior, copy-link and logout with an isolated local test database or other non-production test data. Only report behaviors actually implemented and exercised. Do not claim this local setup eliminates the need for a database server; keep all external service costs/requirements explicit. Do not publish the site or represent preview/checkpoint status as publication.