# Kanban Policy

## Workflow
| Column | Entry rule | Exit rule | WIP limit |
|---|---|---|---|
| Backlog | Any idea or request, PO orders it | Has acceptance criteria and is small enough (≤ 2 days) | — |
| To do | Belongs to the current sprint milestone, acceptance criteria written, dependencies known | A member pulls it | 15 |
| In Progress | Branch created from `dev` | PR opened, CI green | 3 (max 2 per person) |
| Review | PR open, waiting for another member | Review approved and merged to `dev` | 3 |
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
3. Another member reviewed and approved the PR.
4. CI is green on the merged revision.
5. Affected documentation (SRS, diagrams, setup guide) is updated.
6. No unresolved critical defect blocks the intended use.
7. A new check, test script or pipeline gate has been seen failing once, and the PR says how (lesson from the defect log, CD-32).

## Merges without a peer approval

The Definition of Done asks for an approval by another member. These pull requests were merged by the Product Owner with administrator rights and without one. This breaks the policy and is recorded here. The later reviews are written as comments on the pull requests, and their result is added to this table.

| Merged | Pull requests | Later review |
|---|---|---|
| 2026-12-13 | #1 to #5, #9, #13 | #13: corrected and approved in #14. Others: Jalil, 2026-12-28. Follow-ups: numbering of the candidate requirements (#2), use case page (#5), risk reviews (#4), note on item numbers (#1) |
| 2026-12-20 | #22 | Commits approved as part of #30 |
| 2026-12-27 | #34 | Jalil, 2026-12-28: no findings |
| 2026-12-28 | #36 to #49 | Jalil, 2026-12-28. Bug: check-in after the end of a short reservation (#48). Mismatch: class list of the coverage summary (#36). Documents: #39, #41, #42, #43, #46, #49. No findings that need a change: #37, #38, #40, #44, #45, #47 |

On 2026-12-27 and 28 the merges did not wait for a reviewer because of the delivery on 2026-12-31. From #50 on, a pull request needs an approval again. A later review does not turn these merges into approved ones. The findings in the documents are corrected in #51, the bug and the mismatch in #57 (CD-54).

## Roles
- **Product Owner (Ali):** orders the backlog, talks to the client, approves requirement changes.
- **QA / DevOps (Ali):** test strategy, acceptance tests, CI/CD, Docker, deployment and rollback.
- **Developers (Jalil; Tahircan and Furkan since 2026-12-27):** backend and frontend implementation.
- All members write requirements, tests, code and reviews (course rule).
