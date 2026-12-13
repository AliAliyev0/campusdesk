# CampusDesk — Study Room & Laboratory Reservation

Software Engineering semester project (Topic 1). Students check room/lab availability, reserve a time slot, cancel; an administrator sees all reservations and can cancel or close a room.

## Team
| Member | Role |
|---|---|
| Jalil Guliyev (@JalilG0) | Full-stack developer |
| Ali Aliyev (@AliAliyev0) | Product Owner, QA, DevOps |

Method: **Kanban** (see [docs/process/kanban-policy.md](docs/process/kanban-policy.md)).
Work management: Linear. Final delivery: **2026-12-31**.

## Planned stack
Java 21 · Spring Boot · PostgreSQL · JUnit 5 · Maven · Docker Compose · GitHub Actions

## Repository layout
| Path | Content |
|---|---|
| `docs/requirements/` | SRS, requirement change log |
| `docs/diagrams/` | Use case, class, sequence, state diagrams |
| `docs/process/` | Kanban policy, Definition of Done, flow metrics, improvements |
| `docs/tdd/` | Red–Green–Refactor evidence |
| `docs/meetings/` | Client and team meeting notes |
| `docs/defects/` | Defect log |
| `docs/ai-usage.md` | Record of generative AI use |

## Git workflow
- `main` = release, `dev` = integration. No direct pushes.
- One short-lived branch per Linear issue, created from `dev` (e.g. `cd-12-overlap-rule`).
- Issue ID in branch name, commits and PR title (`CD-12: ...`).
- Every PR is reviewed by the other member and CI must be green before merge.
- TDD: Red, Green and Refactor are separate commits; keep Red revisions (do not squash them away).
