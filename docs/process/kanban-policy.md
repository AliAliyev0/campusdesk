# Kanban Policy

## Workflow
| Column | Entry rule | Exit rule | WIP limit |
|---|---|---|---|
| Backlog | Any idea or request, PO orders it | Has acceptance criteria and is small enough (≤ 2 days) | — |
| To do | Belongs to the current sprint milestone, acceptance criteria written, dependencies known | A member pulls it | 15 |
| In Progress | Branch created from `dev` | PR opened, CI green | 3 (max 2 per person) |
| Review | PR open, waiting for the other member | Review approved and merged to `dev` | 3 |
| Done | Meets the Definition of Done | — | — |

**Blocked** items stay in their column and carry the `Blocked` label with the reason in a comment. A WIP breach is recorded in `flow-metrics.md`.

## Work item
One work item = one user-visible behaviour, rule, document section or pipeline change that can be reviewed in a single PR.

## Flow measures
- **Cycle time:** from the moment the item enters *In Progress* until it enters *Done*.
- **Throughput:** items moved to Done per week.
- **WIP:** items in In Progress + Review, recorded daily.
- **Work item age:** days since the item entered In Progress.

## Definition of Done
1. Acceptance criteria are met.
2. Relevant tests pass (business rules developed test-first).
3. The other member reviewed and approved the PR.
4. CI is green on the merged revision.
5. Affected documentation (SRS, diagrams, setup guide) is updated.
6. No unresolved critical defect blocks the intended use.
7. A new check, test script or pipeline gate has been seen failing once, and the PR says how (lesson from the defect log, CD-32).

## Roles
- **Product Owner (Ali):** orders the backlog, talks to the client, approves requirement changes.
- **QA / DevOps (Ali):** test strategy, acceptance tests, CI/CD, Docker, deployment and rollback.
- **Developer (Jalil):** backend and frontend implementation.
- Both members write requirements, tests, code and reviews (course rule).
