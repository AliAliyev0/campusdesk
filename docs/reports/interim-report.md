# Interim Progress Report — CampusDesk

**Course:** Software Engineering semester project · **Team:** Jalil Guliyev, Ali Aliyev · **Method:** Kanban
**Status date:** 2026-12-15 · **Due:** 2026-12-22 · **Final delivery:** 2026-12-31
**Repository:** https://github.com/AliAliyev0/campusdesk · **Board:** Linear project *CampusDesk MVP*

> Figures in this report are as of 2026-12-15. They are refreshed on 2026-12-21 before submission (board counts, CI history, NFR results).

## 1. Summary

Sprint 1 (*Launch & first increment*, target 2026-12-19) finished early on 2026-12-15: all 13 active items are Done (1 canceled). The first working increment lets a student pick a room and a day and see free and booked slots, backed by a booking service that enforces the duration, opening-hours and overlap rules. Every change goes through a reviewed pull request and a CI pipeline that blocks merges on failing tests. Sprint 2 (*Integrated increment & change*, target 2026-12-25) started on 2026-12-15 with 12 items; the first requirement change (CR-1, booking quota) is approved.

## 2. Feasibility — updated

| Aspect | At proposal (2026-12-13) | Now (2026-12-15) | Assessment |
|---|---|---|---|
| Schedule | 3 sprints to 2026-12-31, holiday period | Sprint 1 Done 4 days early; Sprint 2 started | On track |
| Technical | Spring Boot + PostgreSQL + Docker untested | Skeleton, domain model, Flyway, CI and test deployment working | Risk reduced |
| Team capacity | One developer for most code (risk R-2) | Ali took TDD rule items (CD-11, CD-18) and all CI/CD work | Mitigation working |
| Concurrency (R-3) | Double booking possible | Application check in place (CD-10); database guard planned (CD-17) | Still open — Sprint 2 |
| Scope | MVP: availability, booking, cancellation, admin view | Availability done; booking rules done; flows in Sprint 2/3 | Unchanged |

The project remains feasible within the deadline. The main open risks are the database-level concurrency guard (CD-17) and the holiday period (R-1); see `docs/process/risk-register.md`.

## 3. Requirements

- **SRS v1.1** (`docs/requirements/srs.md`): 8 user requirements, 19 system requirements, 7 measurable NFRs, 3 scenarios, 2 form-based specifications, 1 decision table. Every requirement has ID, statement, classification, source, rationale, priority, dependencies, status, version and verification.
- **Client:** there is no external client; the team acts as the client and the Product Owner (Ali) decides and records decisions (proposal §3). The separate client interview item (CD-3) was canceled for this reason.
- **Stakeholder analysis** (`docs/requirements/stakeholder-analysis.md`): student, facilities administrator, cleaning/security staff (affected non-user), Product Owner.
- **Diagrams:** use case and reservation state diagram (`docs/diagrams/`). Class and sequence diagrams follow in Sprint 2 (CD-20).

### Approved change — CR-1 per-student booking quota

| Field | Content |
|---|---|
| Change | At most 2 Confirmed reservations per student per day; Cancelled and Completed do not count |
| Reason | One student could block popular rooms for the whole day |
| Affected | New SR-19; SR-8, scenario S-1 (flow 3c), §1.5 updated |
| Impact | One extra check in the booking service, no schema change, about 0.5 day; regression run required |
| Decision | Approved by the Product Owner on 2026-12-15; SRS 1.0 → 1.1 |
| Implementation | CD-23 (Jalil), test-first, Sprint 2 |

Full record: `docs/requirements/change-log.md`.

## 4. Design

- **Architecture:** Spring Boot 3.5 (Java 21) monolith with a REST API and a static web page; PostgreSQL 16 with Flyway migrations; Docker Compose for app + database.
- **Domain** (`com.campusdesk.reservation`): `Room` (open/closed) and `Reservation` (room, owner, date, start, end, status). `ReservationStatus` has exactly the four SRS statuses with the allowed transitions Requested → Confirmed → Cancelled / Completed; a database CHECK constraint guards the values.
- **Business rules** (`com.campusdesk.reservation.rules`): one class per rule, each throwing `ReservationRuleViolation` with a message that names the rule (SR-8): `DurationRule`, `OpeningHoursRule`, `CancellationRule` (DT-1). The overlap check is a repository query used by `ReservationBookingService`.
- **Booking order:** duration → opening hours → overlap → save as Confirmed. Invalid requests never reach the database write.
- **Availability** (`com.campusdesk.availability`): `GET /api/rooms` and `GET /api/rooms/{id}/availability?date=…`; only Confirmed reservations occupy slots.

## 5. Working increment

| Feature | Status | Evidence |
|---|---|---|
| Availability view for a room and day (feature 1) | Done | CD-13, PR #16; demo: `SPRING_PROFILES_ACTIVE=availability-demo docker compose up --build -d`, then http://localhost:8080 |
| Booking rules: duration, opening hours, overlap | Done (service level) | CD-10, CD-11, CD-12; PRs #12–#15 |
| Cancellation authority rule (DT-1) | In review | CD-18, PR #18 |
| Create reservation flow, API and UI (feature 2) | Sprint 2 | CD-16 |
| Cancellation flow (feature 3) | Sprint 2 | CD-19 |
| Admin view (feature 4) | Sprint 3 | CD-28 |

## 6. TDD history

Business rules are developed test-first; Red, Green and Refactor are separate commits and merged without squashing. Full log: `docs/tdd/cycles.md`.

| Cycle | Issue | Rule | Red | Green | Refactor |
|---|---|---|---|---|---|
| 1 | CD-11 | Duration (SR-3, SR-4) | 3 of 5 tests failed in CI | green | green |
| 2 | CD-10 | Overlap, adjacent allowed (SR-6) | 5 of 12 failed (replayed locally in review) | 12 of 12 passed | green, 31 tests |
| 3 | CD-11 follow-up | Duration applied in the booking service | 3 of 16 failed in CI | green, 40 tests | not needed |
| 4 | CD-12 | Opening hours 08:00–22:00 (SR-5) | 6 of 23 failed (replayed locally in review) | 23 of 23 passed | green, 47 tests |
| 5 | CD-18 | Cancellation authority, DT-1 (SR-9–SR-11) | 3 of 6 failed in CI | green | green, 63 tests |

Cycle 3 came out of code review: Jalil found that the duration rule was tested on its own but not called by the booking service. The fix was written test-first.

## 7. CI and delivery history

- **Pipeline** (`.github/workflows/ci.yml`): `mvn verify` on Java 21 for every push and every PR to `dev`/`main`; JUnit report published as a check and as an artifact even when tests fail.
- **Merge protection:** the `build` check and 1 approving review are required on `dev` and `main`. Demonstrated with a deliberately failing test (PR #10): the merge was refused.
- **Test deployment** (CD-25, PR #19): after a green build, CI builds `campusdesk:<commit-sha>`, deploys it to a separate test environment and requires `/actuator/health` = UP; on `dev`/`main` the image is pushed to GHCR.
- **Numbers (2026-12-15):** 15 pull requests merged; 48 CI runs — 41 successful, 5 failed, 2 canceled. All 5 failures were intended: three TDD Red commits and the two runs of the merge-blocking demo. No unintended red build on `dev`.
- **Tests:** 57 automated tests on `dev` (unit, JPA, service and API), all green; 63 including the cancellation rule in review (PR #18).

## 8. First NFR checks

| NFR | Target | Check | Result |
|---|---|---|---|
| NFR-1 Performance (availability) | 95 % ≤ 1 s, 50 concurrent users | `scripts/nfr/availability_load.py`, 2000 requests after 100 warm-up, demo data, local Docker Compose (8 CPU, 16 GB, Docker 29.1) | **Pass** — p50 72 ms, p95 159 ms, max 300 ms, 0 errors, 637 req/s |
| NFR-3 Integrity under concurrency | Exactly 1 of 100 simultaneous requests confirmed | Concurrent integration test | **Not yet** — CD-17 (Sprint 2) |
| NFR-5 Coverage of business rules | ≥ 80 % (JaCoCo in CI) | Coverage report | **Not yet** — CD-30 (Sprint 3) |
| NFR-6 Deployability | Release started in ≤ 15 min from the guide | Test deployment script | **Partial** — automated deploy + health check works in CI (CD-25); timed setup by a new person in CD-34 |
| NFR-2, NFR-4, NFR-7 | — | — | Planned in CD-36 (Sprint 3) |

The NFR-1 test ran on a developer laptop, not a dedicated server; it shows a large margin to the target but is re-run on the final release in CD-36.

## 9. Process (Kanban)

- Workflow Backlog → To do → In Progress → Review → Done with WIP limits (To do 15, In Progress 3 / max 2 per person, Review 3) and a Definition of Done (`docs/process/kanban-policy.md`).
- Daily WIP is logged in `docs/process/flow-metrics.md`; cycle time is measured from In Progress to Done.
- Observation for the first process improvement (CD-26): on 2026-12-13 the Review column reached its limit while CI did not exist yet, and several PRs were merged by the repository owner without the second member's approval. Since CI and branch protection are in place, reviews are done by the other member before merge. The before/after effect is measured in CD-26.

## 10. Remaining scope and forecast

| Milestone | Target | Items | Done | Remaining |
|---|---|---|---|---|
| Sprint 1 · Launch & first increment | 2026-12-19 | 13 (+1 canceled) | 13 | 0 |
| Sprint 2 · Integrated increment & change | 2026-12-25 | 12 | 0 (3 in review, 1 in progress) | 12 |
| Sprint 3 · Release & final | 2026-12-31 | 13 | 0 | 13 |

**Forecast.** Throughput in the first three working days was 13 items (about 4 per day for the team). The remaining 25 items over the next 16 days need about 1.6 per day, so the plan fits with buffer for the holiday period. Critical path: CD-16 booking flow → CD-19 cancellation flow → CD-28 admin view → CD-29 acceptance tests → CD-39 release. The concurrency guard (CD-17) is the main technical risk and is scheduled early in Sprint 2.

**Deferred** (unchanged from the proposal): SSO, notifications, recurring bookings, waiting list, mobile app, check-in.
