# Mentor demo and presentation

## Three-minute walkthrough

1. **Frame the need (20 sec):** “Employees need one path for IT, HR and facility help. The service-desk lead needs a reliable view of ownership and response targets.”
2. **Employee intake (45 sec):** Sign in as `employee@arrowstack.demo`, create a request, choose a priority and show the response target. Open it again to show its private request history and post an update.
3. **Agent workflow (50 sec):** Sign out and sign in as `agent@arrowstack.demo`. Find the new request, assign it to an agent, move it to In progress and show those actions in the activity timeline.
4. **Operations view (35 sec):** Point out open/in-progress metrics, category mix, SLA on-track/breach snapshot and filters. Open the seeded urgent request to show a breach state.
5. **Close with evidence (30 sec):** Mention the role-scoped REST API, relational migrations, validation, transactional activity records, test results and Docker startup command. Be explicit that this is a prototype, not a measured production improvement.

## Interview-ready summary

- **Problem:** employee requests and response targets need a clear shared workflow.
- **Action:** implemented a React portal and PostgreSQL-backed REST API with employee/agent/admin roles, priority-based SLAs, workflow updates, dashboard reporting and activity records.
- **Evidence:** run the documented API tests and web build; use the seeded role accounts to verify intake, authorization boundaries and an auditable status change.
- **Result:** a repeatable, reviewable prototype with synthetic data. Operational impact must be measured after stakeholder-approved deployment; no time-saved or SLA-improvement claim is made.

## Decisions and trade-offs

- PostgreSQL constraints complement API validation so invalid records are rejected at both layers.
- SLA targets are intentionally simple elapsed-hour examples; production needs business calendars and a policy for waiting states.
- JWT bearer auth keeps the demo API stateless; local-storage token storage is not the recommended production session model.
- The list endpoint is capped at 200 for a small demo; cursor pagination is the next scale step.

## Mentor validation checklist

- [ ] Follow the README startup steps from a clean checkout.
- [ ] Verify employee, agent and admin access using the three seeded identities.
- [ ] Create a valid request and attempt invalid title/detail values.
- [ ] Confirm employee visibility is limited to their own request list.
- [ ] Change request status and assignee as an agent; inspect the activity trail.
- [ ] Confirm closed requests cannot be reopened and the overdue urgent sample is marked breached.
- [ ] Review known limitations and the production-readiness roadmap in the README.
