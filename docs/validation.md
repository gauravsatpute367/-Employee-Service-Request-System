# Validation record

Run date: 2026-12-08. Test data is synthetic and the workflow smoke-test request was removed after verification.

| Check | Result | Evidence |
|---|---|---|
| API unit tests | Pass: 6 tests, 0 failures | `cd api; npm test` |
| Frontend production build | Pass | `cd web; npm run build` |
| API production dependency audit | Pass: 0 vulnerabilities | `cd api; npm audit --omit=dev` |
| Compose configuration | Pass | `docker compose config` |
| Container build/start | Pass | `docker compose up --build -d`; PostgreSQL and API health checks became healthy |
| Live API smoke test | Pass | In-container HTTP check exercised health, employee/agent login, employee request scoping, employee denial of staff endpoint, invalid UUID, create, assignment/status update, comment and activity history |

The database contains five seeded illustrative requests, including one deliberately overdue urgent request. No real employee data is included. This is prototype-level validation; the project still needs dedicated automated database/API integration tests and a stakeholder review of roles and SLA policy before production use.
