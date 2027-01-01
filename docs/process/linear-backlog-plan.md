# Linear Backlog Plan — CampusDesk

Workspace: `linear.app/campusdesk` · Team: **CampusDesk (key CD)** · Method: Kanban
Statuses: Backlog → To do → In Progress → Review → Done (+ Canceled). WIP: To do 15 (current milestone only), In Progress 3 (max 2/person), Review 3.
Final delivery: **2026-12-31**. The six course checkpoints are compressed into three project milestones (Kanban does not need cycles).

> Plan of 2026-12-13. The milestones were named *Sprint 1* to *Sprint 3* until 2026-12-30; their dates and items are unchanged. Work that was added later is listed at the end.

Owners: **Jalil** = full-stack developer · **Ali** = Product Owner, QA, DevOps. Every PR is reviewed by the other member.

## Project
- Name: **CampusDesk MVP**
- Summary: Study room & lab reservation — availability, booking, cancellation, admin view.
- Lead: Ali · Start 2026-12-14 · Target 2026-12-31
- Links: GitHub https://github.com/AliAliyev0/campusdesk

## Labels
Feature · Requirements · TDD · Testing · CI/CD · Docs · Process

## Milestones
| Milestone | Target | Goal |
|---|---|---|
| Milestone 1 · Launch & first increment | 2026-12-19 | Proposal, client input, board, skeleton + CI, first TDD cycles, availability view, SRS v1 |
| Milestone 2 · Integrated increment & change | 2026-12-25 | Booking + cancellation, concurrency, interim report (12-22), quota rule change, integration tests, test deployment |
| Milestone 3 · Release & final | 2026-12-31 | Admin view, acceptance tests, coverage, fault injection, setup guide, rollback, release v1.0.0, final report & demo |

## Issues

The numbers below are those of this plan. The Linear ID is one higher: item 1 is CD-2.

### Milestone 1 · Launch & first increment
| # | Title | Owner | Label | Priority | Acceptance criteria |
|---|---|---|---|---|---|
| 1 | Write and submit project proposal | Ali | Process | Urgent | Proposal (EN) covers team, Kanban rationale, client, problem, scope, deferred features, stakeholders, risks, stack, 3 candidate requirements, 1 scenario, 1 testable rule; sent to instructor; stored in `docs/`. |
| 2 | Client interview #1 and business rule values | Ali | Requirements | Urgent | Client role-player named; meeting note in `docs/meetings/` (date, participants, findings, decisions); opening hours, max duration and cancellation deadline decided or logged as open assumptions. |
| 3 | Stakeholder analysis (student, admin, cleaning/security staff) | Jalil | Requirements | High | ≥3 roles with goals, conflicts, decision authority and contact arrangement, incl. one affected-but-not-user role. |
| 4 | Kanban policies, Definition of Done and flow-metric log | Ali | Process | High | `kanban-policy.md` agreed by both; cycle-time start/end defined; daily WIP log started in `flow-metrics.md`. |
| 5 | Risk register | Ali | Process | Medium | Risks with owner, likelihood, impact, mitigation; reviewed at each checkpoint. |
| 6 | Spring Boot skeleton with health endpoint and PostgreSQL | Jalil | Feature | Urgent | Java 21 + Maven; `/actuator/health` returns UP; `docker compose up` starts app + db; `mvn verify` passes. |
| 7 | CI pipeline: build and test on every push and PR | Ali | CI/CD | Urgent | GitHub Actions workflow in repo; test report published even on failure; check required on `dev` and `main`; a failing test blocks merge. |
| 8 | Domain model: Room, Reservation, ReservationStatus | Jalil | Feature | High | Entities + JPA mapping; statuses Requested, Confirmed, Cancelled, Completed with allowed transitions. |
| 9 | TDD: interval overlap rule (adjacent slots allowed) | Jalil | TDD | Urgent | Given Room A 10:00–11:00 confirmed, 10:30–11:30 is rejected and no record is created; 11:00–12:00 is accepted. Red, Green, Refactor as separate commits; cycle recorded in `docs/tdd/cycles.md`. |
| 10 | TDD: invalid and maximum duration | Ali | TDD | High | End before/equal start rejected; > 2 h rejected; exactly 2 h accepted. Separate R/G/R commits recorded. |
| 11 | TDD: opening hours rule | Jalil | TDD | High | Requests outside 08:00–22:00 rejected; boundary 08:00 start and 22:00 end accepted. R/G/R recorded. |
| 12 | Availability view for a room and day (feature 1) | Jalil | Feature | High | Selecting room + date shows free and booked slots; data from API; cancelled reservations shown as free. |
| 13 | SRS v1 | Ali | Requirements | Urgent | ≥6 user, ≥12 system, ≥4 measurable NFRs, 3 detailed scenarios, 2 form-based specs, 1 decision table; each requirement has ID, statement, classification, source, rationale, priority, dependencies, status, version, verification. |
| 14 | Use case and state diagrams | Ali | Requirements | Medium | Use case with system boundary and actors; reservation state diagram matches statuses in #8. |

### Milestone 2 · Integrated increment & change
| # | Title | Owner | Label | Priority | Acceptance criteria |
|---|---|---|---|---|---|
| 15 | Create reservation flow, API and UI (feature 2) | Jalil | Feature | Urgent | Student picks slot and books; all rules applied; rejection reason shown; status Confirmed on success. |
| 16 | TDD: simultaneous requests guarded at database level | Jalil | TDD | Urgent | Two concurrent requests for the same slot: exactly one succeeds; enforced by DB constraint/lock; integration test proves it. |
| 17 | TDD: cancellation authority | Ali | TDD | High | Student cancels own reservation until 1 h before start; later is rejected; admin can always cancel; other students cannot. R/G/R recorded. |
| 18 | Cancellation flow; cancelled slot can be rebooked (feature 3) | Jalil | Feature | High | Cancel moves status to Cancelled; the slot appears free and can be booked again. |
| 19 | Class diagram and two sequence diagrams (one failure path) | Jalil | Requirements | Medium | Class diagram with multiplicities; sequence for booking success and for rejected/conflicting booking; consistent with code. |
| 20 | Interim progress report (due 2026-12-22) | Ali | Docs | Urgent | Updated feasibility, requirements, design, working increment, TDD + CI history, first NFR checks, remaining scope forecast, approved change. |
| 21 | Requirement change: per-student booking quota | Ali | Requirements | High | Change request in `change-log.md` (ID, requester, reason, affected reqs, impact, decision); client approval recorded; SRS version bumped. |
| 22 | Implement booking quota rule with TDD and regression | Jalil | TDD | High | Revised acceptance criteria; new failing test first; obsolete tests identified; full regression green. |
| 23 | Three integration tests for persistence and API | Ali | Testing | High | ≥3 tests against real PostgreSQL (Testcontainers or compose) covering booking, conflict and cancellation. |
| 24 | Versioned Docker image and deploy to test environment | Ali | CI/CD | High | CI builds image tagged with commit SHA; deploy to local test env only after green tests; health check passes after deploy. |
| 25 | Process improvement #1 with before/after evidence | Ali | Process | Medium | Problem found from flow metrics, action taken, measured effect recorded in `improvements.md`. |
| 26 | Client review #2: SRS and working increment | Ali | Requirements | Medium | Feedback, issues found and decisions recorded; requirements updated. |

### Milestone 3 · Release & final
| # | Title | Owner | Label | Priority | Acceptance criteria |
|---|---|---|---|---|---|
| 27 | Admin view: all reservations, cancel, close room (feature 4) | Jalil | Feature | Urgent | Admin lists/filter reservations, cancels any, closes a room so no new bookings are accepted; non-admins denied. |
| 28 | Three acceptance scenarios for the main workflow | Ali | Testing | Urgent | Automated at API or UI level: book, conflict rejection, cancel-and-rebook; linked to requirements. |
| 29 | Coverage ≥ 80 % on business rules (JaCoCo in CI) | Ali | Testing | High | Coverage report published in CI; scope and exclusions stated. |
| 30 | Fault-injection exercise on one rule | Ali | Testing | Medium | Deliberate bug in isolated copy, failing test shown, fix restored, passing run shown; recorded. |
| 31 | Defect log with three analysed defects | Ali | Testing | Medium | Each: symptom, discovery, root cause, severity, class, fix, regression evidence; one lesson changes a test, policy or pipeline. |
| 32 | Setup guide, synthetic seed data and reset procedure | Jalil | Docs | High | README/INSTALL lets a new person run the release; seed data synthetic; reset script works. |
| 33 | Independent setup attempt and fixes | Ali | CI/CD | Medium | Ali follows the guide without help; problems found and guide fixes recorded. |
| 34 | Health check, logging and rollback rehearsal | Ali | CI/CD | High | Deploy a bad version, roll back to previous tag, document DB compatibility. |
| 35 | NFR measurement checks | Ali | Testing | Medium | Each NFR measured with stated workload/environment; results recorded. |
| 36 | Process improvement #2 and bottleneck record | Ali | Process | Medium | Bottleneck observed + action; second improvement with before/after evidence. |
| 37 | Client acceptance review | Ali | Requirements | High | Client walks through the release; acceptance or deferred items recorded. |
| 38 | Release v1.0.0 and evidence index | Ali | CI/CD | Urgent | `v1.0.0` tag tied to a green CI run; evidence index links repo, board, SRS, diagrams, TDD, CI, defects, changes. |
| 39 | Final report and 15-minute demo rehearsal | Ali | Docs | Urgent | Report covers scope, decisions, changes, testing, limitations; demo rehearsed once; both members can explain their contributions. |

## Items added later

Kanban allows new work at any time. The dates are those on which the items were created in Linear.

| Added | Items | Source |
|---|---|---|
| 2026-12-19 | CD-41, CD-42 | Findings of PO review #2 |
| 2026-12-28 | CD-43 | Product Owner: redesign of the pages |
| 2026-12-28 | CD-44 to CD-52, and CD-53 for the record | Requirement change CR-2 |
| 2026-12-28 | CD-54 | Findings of the later reviews |
| 2026-12-29 | CD-55 | Product Owner: campus view in 3D |
| 2027-01-01 | CD-56 to CD-62, and CD-63 for the documents | Requirement change CR-3, raised by Jalil |

CD-3 (client interview) was cancelled, because the team acts as the client.
