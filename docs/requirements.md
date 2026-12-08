# Requirements and acceptance

## Problem framing

Employees need a dependable place to request IT, HR and facilities support. The service-desk lead needs enough context to prioritize and assign active work before its response target is missed.

## Stakeholders and decisions

| Stakeholder | Need | Decision or outcome |
|---|---|---|
| Employee | Submit and track a request without exposing other employees’ records | Know who is working on the request and its response target |
| Support agent | Triage the shared queue, assign work and leave updates | Decide what to work on next and what needs escalation |
| Service-desk lead/admin | See category volume and active SLA status | Balance the queue and identify target breaches |

## Inputs, outputs and constraints

- **Inputs:** title (5–120 characters), detail (10–4,000 characters), service category, priority, optional agent/admin assignee, status update and comment (1–2,000 characters).
- **Outputs:** request record, current status and assignee, response deadline and SLA state, activity timeline and dashboard totals/category summary.
- **Constraints:** employee records are private to the requester; staff workflow changes require an agent/admin role; one request list returns at most 200 results; targets are elapsed hours and are not business-calendar aware.
- **Data integrity:** request mutations and their activity entries are written in one database transaction; foreign keys and database checks constrain core records.

## Acceptance checklist

- [x] Employees can sign in, create requests and view/comment only on their own requests.
- [x] Agents/admins can view the queue, assign requests, update priority/status and comment.
- [x] Invalid fields and invalid UUIDs are rejected; closed requests cannot be reopened.
- [x] Each request gets a priority-based SLA deadline and active breach/at-risk counters.
- [x] Creation, assignment, status/priority changes and comments are visible in an activity trail.
- [x] PostgreSQL schema setup is repeatable and records applied migrations.
- [x] Docker Compose packages database, API and web client; health checks gate service startup.
- [x] Repeatable API unit tests, production build and manual role-based demo are documented.

## Quality measures

1. **Authorization:** employee list/detail/comment access is scoped to the signed-in employee; staff-only routes reject employee roles.
2. **Input integrity:** invalid request values return client errors instead of being silently normalized into accepted records.
3. **Auditability:** state transitions and user comments are associated with an actor and timestamp.
4. **SLA correctness:** deadlines use the selected priority; completed work is not counted as actively breached.
5. **Reproducibility:** a mentor can build and start the demo using the README and seeded accounts.

## Risks and assumptions

- The demo accounts, password and seeded requests are synthetic and must not be used for real employee records.
- `localStorage` bearer tokens are acceptable only for this evaluation demo; production should use a company identity provider or secure HTTP-only cookies with CSRF protection.
- SLA hours, allowable status transitions and retention rules are example policies requiring stakeholder approval.
- There is no email notification, attachment scanning, business-hours calendar, pagination, monitoring or backup automation yet.
