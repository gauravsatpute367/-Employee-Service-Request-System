# Arrowstack Service Desk

An employee service-request portal for IT, HR and facilities support. It provides role-scoped access, request routing, priority-based response targets, an auditable activity timeline and an operations dashboard.

## Stakeholder, scope and success

- **Primary stakeholder:** service-desk lead, who needs to decide what to triage, who to assign and where response targets are at risk.
- **Users:** employees submit and track their own requests; agents and admins triage, assign and update requests.
- **Decision enabled:** prioritize and assign active requests before their response targets are missed.
- **Scope:** request intake, status and priority management, comments, assignment, SLA visibility and a 30-day category summary. Email notifications, an HRIS connection, file uploads, self-service knowledge articles and configurable service calendars are out of scope.
- **Success measures:** (1) each accepted request is persisted with a requester, status, activity record and SLA due time; (2) employees can only retrieve their own requests; (3) agent/admin workflow changes and comments are recorded; (4) invalid request data is rejected with a field-level response; (5) the dashboard distinguishes active on-track and breached requests.
- **SLA assumptions:** elapsed hours from submission; low 72h, medium 48h, high 24h, urgent 4h. Targets do not yet account for business hours, holidays or pauses while waiting for the requester.

The sample dashboard is seeded with illustrative records, not real employee data. The seeded urgent request is intentionally past its deadline to demonstrate SLA breach reporting.

## Run locally with Docker

Prerequisites: Docker Desktop with Compose. The first run builds both services and downloads PostgreSQL.

1. Copy `.env.example` to `.env`. For a local demo, the included values work; replace the demo password and secrets before exposing the app or using non-demo data.
2. From the project root, run `docker compose up --build`.
3. Open [http://localhost:8080](http://localhost:8080). The API health check is at [http://localhost:8080/api/health](http://localhost:8080/api/health).
4. Sign in with one of the demo accounts below. The password is the `DEMO_PASSWORD` value in `.env`.

| Role | Email |
|---|---|
| Employee | `employee@arrowstack.demo` |
| Agent | `agent@arrowstack.demo` |
| Admin | `admin@arrowstack.demo` |

Stop with `docker compose down`. To preserve the database between runs, keep the default named volume. To permanently erase local demo data, run `docker compose down -v` (this deletes the database volume).

## Local development without Docker

Requires Node.js 22+ and PostgreSQL 16+. Create a database and set `DATABASE_URL`, `JWT_SECRET`, `WEB_ORIGIN=http://localhost:5173`, `SEED_DEMO_USERS=true`, and `DEMO_PASSWORD` in `api/.env`. Use a demo password of at least 12 characters.

```powershell
cd api
npm install
npm run migrate
npm run dev
```

In another terminal:

```powershell
cd web
npm install
npm run dev
```

Vite proxies `/api` to `http://localhost:4000`. For the Docker workflow, API startup applies unapplied SQL migrations before listening.

## Validation and review

- API unit tests: `cd api; npm test` (Node’s built-in test runner).
- Frontend production build: `cd web; npm run build`.
- Validation evidence: [`docs/validation.md`](./docs/validation.md).
- Manual review: sign in as employee; submit and comment on a request; verify only the employee’s requests are visible. Sign in as agent; assign a request and change its status; confirm the activity timeline and dashboard update. Use the pre-seeded urgent request to inspect breach reporting.
- Database migrations are ordered SQL files in `api/migrations` and are recorded in `schema_migrations`. They are applied transactionally and skipped after successful application.

Detailed problem framing and acceptance criteria are in [`docs/requirements.md`](./docs/requirements.md); a short mentor walkthrough and interview story are in [`docs/demo-script.md`](./docs/demo-script.md).

## Design and operational notes

- The API derives identity and role from a signed, expiring JWT and rechecks the account on authenticated requests. Employees are scoped to their own requests in the database query; agent/admin endpoints enforce role authorization server-side.
- Inputs are validated with Zod; SQL uses parameterized values. Request changes and activity events are committed together. Closed requests cannot be reopened through the workflow API.
- Passwords use bcrypt. Helmet, CORS allowlisting, JSON body limits and login rate limiting are enabled. Demo seed accounts are opt-in via `SEED_DEMO_USERS`; use unique production credentials and a secret manager in production.
- The frontend stores the demo bearer token in browser local storage. For production, prefer secure, HTTP-only cookies with CSRF protection, HTTPS, a managed secret store, monitoring, backups, retention policies and a reviewed deployment boundary.
- The API returns at most 200 requests per list call. Pagination, configurable SLAs, audit retention, email/Slack notifications and automated authorization integration tests are sensible next steps before production use.

## Acceptance evidence

| Requirement | Evidence |
|---|---|
| Role-based access | `api/src/auth.js`, employee scoping in `api/src/app.js` |
| REST API | `/api/auth/login`, `/api/requests`, `/api/dashboard`, `/api/users` |
| Relational database and migrations | `api/migrations/001_initial.sql`, `api/src/migrate.js` |
| Validation and error handling | `api/src/validation.js`, API handlers and error middleware |
| Audit-friendly activity records | `request_activities` and request detail timeline |
| SLA tracking and dashboards | `api/src/sla.js`, `/api/dashboard`, dashboard UI |
| Deployment-ready configuration | `Dockerfile.api`, `Dockerfile.web`, `compose.yaml`, `.env.example` |
| Repeatable quality checks | `api/test/`, build and manual review steps above |

## Project story

**Problem:** employee support requests can be difficult to route and track consistently. **Action:** built a role-aware portal that links structured intake with an assigned SLA deadline, workflow updates, an activity trail and a triage dashboard. **Evidence:** exercise each role with the demo accounts, validate input and authorization behavior, and observe request activity and SLA status from the UI. **Result:** a reproducible evaluation prototype that gives employees a single intake path and gives the service-desk lead a visible queue and response-target snapshot. No production service-level improvement is claimed; measure it with real, consented operational data before making that claim.

## Next-step roadmap

1. Add automated API integration tests for role isolation, assignment permissions, closed-request rules and activity transactions.
2. Add business-hour calendars, pause/resume policy and configurable targets by service area.
3. Move authentication to secure cookies or a company identity provider, and add CSRF protection and account lifecycle management.
4. Add cursor pagination, database-backed reporting, monitoring/alerts, backups and documented retention.
5. Add notifications and a knowledge base, then evaluate resolution time and SLA attainment against a measured baseline.



cd "C:\Users\gaura\Downloads\arrowstack 2"
git init
git branch -M main
git add .
git status --short
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main