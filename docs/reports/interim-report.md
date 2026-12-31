# Interim Progress Report — CampusDesk

**Course:** Software Engineering semester project · **Team:** Jalil Guliyev, Ali Aliyev · **Method:** Kanban
**Status date:** 2026-12-19 · **Due:** 2026-12-22 · **Final delivery:** 2026-12-31
**Repository:** https://github.com/AliAliyev0/campusdesk · **Board:** Linear project *CampusDesk MVP*

> Figures in this report are as of 2026-12-19 (board, pull requests, CI history, test and NFR results on `dev` at `de585af`). *Sprint 1* to *Sprint 3* are the names that the three Kanban milestones had at that time; they were not Scrum sprints (proposal §2).

## 1. Summary

Sprint 1 (*Launch & first increment*, target 2026-12-19) finished on 2026-12-15: all 13 active items are Done (1 canceled). Sprint 2 (*Integrated increment & change*, target 2026-12-25) has 11 of 12 items Done. A student can now sign in, see free and booked slots for a room and day, book a slot, list their own reservations and cancel one, after which the slot can be booked again. The booking service enforces the duration, opening-hours, overlap and daily-quota rules, and database locks keep them valid under simultaneous requests. The first requirement change (CR-1, booking quota) is approved, implemented test-first and merged. Every change goes through a pull request and a CI pipeline that blocks merges on failing tests.

## 2. Feasibility — updated

| Aspect | At proposal (2026-12-13) | Now (2026-12-19) | Assessment |
|---|---|---|---|
| Schedule | 3 sprints to 2026-12-31, holiday period | Sprint 1 Done 4 days early; Sprint 2 at 11 of 12 items, 6 days before its target | On track |
| Technical | Spring Boot + PostgreSQL + Docker untested | Booking and cancellation work end to end on PostgreSQL; CI and tests with Testcontainers working | Risk reduced |
| Team capacity | One developer for most code (risk R-2) | Ali took TDD rule items (CD-11, CD-18) and the CI/CD work; Jalil finished all his Sprint 2 items | Mitigation working |
| Concurrency (R-3) | Double booking possible | Room row lock (CD-17) and student/date lock (CD-23), both proven by concurrent tests on PostgreSQL | Risk reduced |
| Scope | MVP: availability, booking, cancellation, admin view | Availability, booking and cancellation done; admin view in Sprint 3 | Unchanged |

The project remains feasible within the deadline. The main open risks are the holiday period (R-1) and waiting time in review (R-5); see `docs/process/risk-register.md`.

## 3. Requirements

- **SRS v1.1** (`docs/requirements/srs.md`): 8 user requirements, 19 system requirements, 7 measurable NFRs, 3 scenarios, 2 form-based specifications, 1 decision table. Every requirement has ID, statement, classification, source, rationale, priority, dependencies, status, version and verification.
- **Client:** there is no external client; the team acts as the client and the Product Owner (Ali) decides and records decisions (proposal §3). The separate client interview item (CD-3) was canceled for this reason.
- **Stakeholder analysis** (`docs/requirements/stakeholder-analysis.md`): student, facilities administrator, cleaning/security staff (affected non-user), Product Owner.
- **Diagrams** (`docs/diagrams/`): use case, reservation state, booking class diagram and two booking sequences, one of them a rejected booking (CD-20). The room lock added by CD-17 is not yet shown in the class and sequence diagrams.

### Approved change — CR-1 per-student booking quota

| Field | Content |
|---|---|
| Change | At most 2 Confirmed reservations per student per day; Cancelled and Completed do not count |
| Reason | One student could block popular rooms for the whole day |
| Affected | New SR-19; SR-8, scenario S-1 (flow 3c), §1.5 updated |
| Impact | Estimated: one extra check, no schema change, about 0.5 day. Actual: concurrent tests showed that a count alone is not enough across rooms, so Flyway migration V2 adds lock rows and an index |
| Decision | Approved by the Product Owner on 2026-12-15; SRS 1.0 → 1.1 |
| Implementation | Done — CD-23 (Jalil), test-first, PR #28; full regression suite green (97 tests) |

Full record: `docs/requirements/change-log.md`.

## 4. Design

- **Architecture:** Spring Boot 3.5 (Java 21) monolith with a REST API and a static web page; PostgreSQL 16 with Flyway migrations; Docker Compose for app + database.
- **Domain** (`com.campusdesk.reservation`): `Room` (open/closed) and `Reservation` (room, owner, date, start, end, status). `ReservationStatus` has exactly the four SRS statuses with the allowed transitions Requested → Confirmed → Cancelled / Completed; a database CHECK constraint guards the values.
- **Business rules** (`com.campusdesk.reservation.rules`): one class per rule, each throwing `ReservationRuleViolation` with a message that names the rule (SR-8): `DurationRule`, `OpeningHoursRule`, `DailyBookingQuota` (SR-19), `CancellationRule` (DT-1). The overlap check is a repository query used by `ReservationBookingService`.
- **Booking order:** duration → opening hours → lock student/date → lock room → room open → start not in the past → daily quota → overlap → save as Confirmed. Both locks are held until the transaction ends.
- **Cancellation:** `ReservationCancellationService` locks the reservation, applies `CancellationRule` and moves it to Cancelled. The record is kept.
- **Access** (`com.campusdesk.security`): form login with synthetic demo accounts, roles STUDENT and ADMIN, CSRF protection. Availability is public; booking needs the STUDENT role.
- **API:** `GET /api/rooms`, `GET /api/rooms/{id}/availability?date=…`, `POST /api/reservations`, `GET /api/reservations/mine`, `POST /api/reservations/{id}/cancel`. Only Confirmed reservations occupy slots.

## 5. Working increment

| Feature | Status | Evidence |
|---|---|---|
| Availability view for a room and day (feature 1) | Done | CD-13, PR #16; demo: `SPRING_PROFILES_ACTIVE=availability-demo docker compose up --build -d`, then http://localhost:8080 |
| Booking rules: duration, opening hours, overlap, daily quota | Done | CD-10, CD-11, CD-12, CD-23; PRs #12–#15, #28 |
| Simultaneous bookings guarded in the database | Done | CD-17, PR #25 |
| Cancellation authority rule (DT-1) | Done | CD-18, PR #18 |
| Create reservation flow, API and UI (feature 2) | Done | CD-16, PR #23 |
| Cancellation flow, slot can be rebooked (feature 3) | Done | CD-19, PR #27 |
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
| 6 | CD-17 | Simultaneous requests, room lock (SR-7) | double booking reproduced, failed in CI | green | green, 68 tests |
| 7 | CD-23 | Daily quota of 2 per student (SR-19, CR-1) | 3 of 6 failed, CI failed | green | green, 85 tests |

Cycle 3 came out of code review: Jalil found that the duration rule was tested on its own but not called by the booking service. The fix was written test-first.

The test counts are those of each branch at that time. Cycles 6 and 7 are the sections "Concurrent booking" and "Daily student quota" in the log.

## 7. CI and delivery history

- **Pipeline** (`.github/workflows/ci.yml`): `mvn verify` on Java 21 for every push and every PR to `dev`/`main`; JUnit report published as a check and as an artifact even when tests fail.
- **Merge protection:** the `build` check and 1 approving review are required on `dev` and `main`. Demonstrated with a deliberately failing test (PR #10): the merge was refused.
- **Test deployment** (CD-25, PR #19): after a green build, CI builds `campusdesk:<commit-sha>`, deploys it to a separate test environment and requires `/actuator/health` = UP. Only then, on `dev`/`main`, is the image pushed to GHCR. The first push ran on 2026-12-19 after PR #19 was merged: the registry denied the first attempt, a re-run of the same commit succeeded, and the image is available under its commit SHA and `dev`.
- **Numbers (2026-12-19):** 27 pull requests merged; 120 completed CI runs — 104 successful, 7 failed, 9 canceled. All 7 failures were intended: five TDD Red commits and the two runs of the merge-blocking demo. Canceled runs were replaced by a newer commit on the same branch. The only unintended failure on `dev` was the first image push described above; it passed on re-run and is counted as successful.
- **Tests:** 102 automated tests on `dev` (unit, JPA, service, API, and booking, conflict, cancellation and concurrency tests on PostgreSQL 16), all green in CI.

## 8. First NFR checks

| NFR | Target | Check | Result |
|---|---|---|---|
| NFR-1 Performance (availability) | 95 % ≤ 1 s, 50 concurrent users | `scripts/nfr/availability_load.py`, 2000 requests after 100 warm-up, demo data, local Docker Compose (8 CPU, 16 GB, Docker 29.1), 3 runs | **Pass** — worst run (first after start): p50 91 ms, p95 222 ms, max 497 ms, 0 errors, 483 req/s; next two runs: p95 116 ms and 97 ms, 0 errors |
| NFR-3 Integrity under concurrency | Exactly 1 of 100 simultaneous requests confirmed | `ConcurrentBookingTest` on PostgreSQL 16, 100 requests, repeated 10 times, in CI | **Pass** — exactly 1 confirmed in all 10 rounds (CD-17) |
| NFR-5 Coverage of business rules | ≥ 80 % (JaCoCo in CI) | Coverage report | **Not yet** — CD-30 (Sprint 3) |
| NFR-6 Deployability | Release started in ≤ 15 min from the guide | Test deployment script | **Partial** — automated deploy + health check works in CI (CD-25); timed setup by a new person in CD-34 |
| NFR-2, NFR-4, NFR-7 | — | — | Planned in CD-36 (Sprint 3) |

The NFR-1 test ran on a developer laptop, not a dedicated server; it shows a large margin to the target but is re-run on the final release in CD-36. The script returns a non-zero exit code when the target is missed, a request fails or the server cannot be reached.

## 9. Process (Kanban)

- Workflow Backlog → To do → In Progress → Review → Done with WIP limits (To do 15, In Progress 3 / max 2 per person, Review 3) and a Definition of Done (`docs/process/kanban-policy.md`).
- Daily WIP is logged in `docs/process/flow-metrics.md`; cycle time is measured from In Progress to Done.
- Observation for the first process improvement (CD-26): in Sprint 1 the Review column reached its limit and 7 of 13 items were merged without the second member's approval. All Sprint 2 pull requests merged so far were approved by the other member, but waiting for review is still the bottleneck: most of those items took 1 to 4 days, nearly all of it in Review, and Review went above its limit of 3 again (7 items on 2026-12-15, 6 on 2026-12-19). The before/after effect is measured in CD-26.

## 10. Remaining scope and forecast

| Milestone | Target | Items | Done | Remaining |
|---|---|---|---|---|
| Sprint 1 · Launch & first increment | 2026-12-19 | 13 (+1 canceled) | 13 | 0 |
| Sprint 2 · Integrated increment & change | 2026-12-25 | 12 | 11 (CD-26 open until the after-measurement) | 1 |
| Sprint 3 · Release & final | 2026-12-31 | 15 (2 added by PO review #2) | 0 | 15 |

**Forecast.** 24 items were finished in the first seven days (2026-12-13 to 12-19), about 3.4 per day for the team. The remaining 16 items over the next 12 days need about 1.3 per day, so the plan fits with buffer for the holiday period. Critical path: CD-28 admin view → CD-29 acceptance tests → CD-39 release. The largest risk to the plan is review waiting time.

**Deferred** (unchanged from the proposal): SSO, notifications, recurring bookings, waiting list, mobile app, check-in.
