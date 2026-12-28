# Project Proposal — CampusDesk

**Course:** Software Engineering, semester project (Topic 1: Study Room & Laboratory Reservation)
**Team:** Jalil Guliyev, Ali Aliyev · **Method:** Kanban · **Final delivery:** 2026-12-31
**Repository:** https://github.com/AliAliyev0/campusdesk · **Board:** Linear, project *CampusDesk MVP*

## 1. Team

| Member | GitHub | Role | Main responsibilities |
|---|---|---|---|
| Jalil Guliyev | @JalilG0 | Full-stack developer | Backend (Spring Boot), frontend, domain model, features |
| Ali Aliyev | @AliAliyev0 | Product Owner, QA, DevOps | Backlog order, requirements, client decisions, tests, CI/CD, deployment |

Both members write requirements, tests, code and reviews. Every pull request is reviewed by the other member.

## 2. Why Kanban

- **Small team, short timeline.** Two people and about 2.5 weeks. Fixed-length iterations and their ceremonies would cost a large share of the time we have.
- **Mixed work types.** Documents (SRS, diagrams, reports), code and pipeline work arrive at different sizes. A continuous pull flow handles this better than fixed sprint commitments.
- **Visible limits.** WIP limits (In Progress 3, max 2 per person; Review 3) stop us from starting too much and finishing too little. Every PR needs the other member's review, so the Review limit keeps reviews from piling up.
- **Measurable flow.** Cycle time, throughput and WIP are recorded in `docs/process/flow-metrics.md` and used for two process improvements.
- The three course checkpoints are tracked as **milestones** (Sprint 1–3), not as Scrum sprints.

Full workflow, entry/exit rules and Definition of Done: `docs/process/kanban-policy.md`.

## 3. Client

There is no external client. **The team acts as the client.** Ali, as Product Owner, represents the university facilities office that owns the study rooms and labs. Client decisions (business rule values, priorities, approval of changes) are made by the Product Owner and recorded in `docs/meetings/` and `docs/requirements/change-log.md`, so every decision has a date and a reason.

## 4. Problem

Students reserve study rooms and labs informally (paper lists, messages, "first come"). This causes:

- **Double bookings:** two groups arrive for the same room at the same time.
- **No visibility:** students cannot see which rooms are free without walking to them.
- **Unused bookings:** rooms stay reserved but empty because cancelling is hard.
- **No overview for staff:** the facilities office cannot see or manage reservations, or close a room for maintenance.

## 5. Scope (MVP)

1. **Availability view:** pick a room and a day, see free and booked slots.
2. **Create reservation:** book a free slot; all business rules are checked and a clear reason is shown on rejection.
3. **Cancel reservation:** the slot becomes free again and can be rebooked.
4. **Admin view:** list and filter all reservations, cancel any reservation, close a room.

Business rules in scope: no overlapping reservations (adjacent slots allowed), maximum duration 2 hours, opening hours 08:00–22:00, cancellation by the student until 1 hour before start, admin can always cancel, closed rooms accept no new bookings, and simultaneous requests are guarded at database level.

## 6. Deferred features (out of scope for v1.0.0)

> **Changed on 2026-12-28 by CR-2:** notifications in the application, recurring reservations, the waiting list and check-in are now planned for v1.0.0. See the [change log](requirements/change-log.md). The list below is the original decision.

- Single sign-on with the university account (v1 uses seeded demo accounts).
- E-mail or push notifications and reminders.
- Recurring reservations (e.g. every Monday).
- Waiting list for fully booked slots.
- Room equipment search and photos.
- Mobile app (the web UI is responsive instead).
- Check-in / no-show tracking.

## 7. Stakeholders

| Stakeholder | Interest | Uses the system? |
|---|---|---|
| Students | Find and book a room quickly; cancel easily | Yes |
| Administrator (facilities office) | Fair use of rooms, overview, close rooms for maintenance | Yes |
| Cleaning and security staff | Know which rooms are in use and when (cleaning, locking) | No — affected only |
| Course instructor | Evaluates process, requirements, tests and delivery | No |
| Development team | Deliver a working, tested release on time | Yes (as developers) |

See the [stakeholder analysis](requirements/stakeholder-analysis.md) for goals, conflicts, decision authority, and contact arrangements (CD-4).

## 8. Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Short timeline (deadline 2026-12-31, holiday period) | High | High | Small work items, WIP limits, MVP scope fixed early, deferred list kept |
| Only one developer for most code | Medium | High | Ali takes TDD and test items; both can run the project locally |
| Concurrency bug causes double booking | Medium | High | Database-level constraint/lock plus a concurrent integration test |
| CI or Docker setup takes longer than planned | Medium | Medium | Start CI in Sprint 1; keep the pipeline minimal first |
| Requirement change late in the project | Medium | Medium | Change process in `change-log.md`; regression suite run on every change |

The full risk register is maintained in CD-6 and reviewed at each checkpoint.

## 9. Technology stack

Java 21 · Spring Boot · Spring Data JPA · PostgreSQL · JUnit 5 · Testcontainers · Maven · Docker Compose · GitHub Actions · JaCoCo. Work is tracked in Linear; code and reviews are on GitHub.

## 10. Three candidate requirements

They were called CR-1 to CR-3 until 2026-12-28. CR now only means a change request in the [change log](requirements/change-log.md).

1. **REQ-1 (functional):** A student can see, for a selected room and day, which time slots are free and which are booked.
2. **REQ-2 (functional):** The system shall reject a reservation that overlaps an existing confirmed reservation for the same room, and shall show the reason.
3. **REQ-3 (non-functional):** The availability view for one room and one day shall respond within 1 second for 95 % of requests with 50 concurrent users on the test environment.

## 11. Scenario — student books a study room

1. Aylin, a student, opens CampusDesk and selects *Study Room A* and tomorrow's date.
2. The system shows the day from 08:00 to 22:00; 10:00–11:00 is booked, the rest is free.
3. Aylin selects 11:00–12:30 and confirms.
4. The system checks the rules: the slot does not overlap (11:00 is adjacent to the booking that ends at 11:00), the duration is 1.5 h (≤ 2 h), and the time is within opening hours.
5. The reservation is saved with status *Confirmed* and Aylin sees it in her reservation list.
6. *Alternative:* if Aylin had selected 10:30–11:30, the system would reject the request with the message "The room is already booked from 10:00 to 11:00", and no reservation would be created.

## 12. One testable rule

**Overlap rule.** Given Room A has a confirmed reservation from 10:00 to 11:00:

| Request | Expected result |
|---|---|
| 10:30–11:30 | Rejected, no record created |
| 09:00–10:00 | Accepted (adjacent) |
| 11:00–12:00 | Accepted (adjacent) |
| 09:30–11:30 | Rejected (covers the existing reservation) |

Two intervals overlap when `newStart < existingEnd` and `newEnd > existingStart`. This rule is developed test-first in CD-10.
