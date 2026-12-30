# Final Report — CampusDesk

**Course:** Software Engineering semester project · **Method:** Kanban · **Final delivery:** 2026-12-31
**Repository:** https://github.com/AliAliyev0/campusdesk · **Evidence:** [evidence-index.md](../evidence-index.md)

> **Draft, 2026-12-28.** It describes the version planned for v1.0.0: `dev` with the pull requests #50 to #57. Parts marked **To complete** depend on work that is not finished. Section 11 lists them.

## 1. Summary

CampusDesk lets students see which study rooms are free, book a room, and cancel so that others can use it. Booking rules are checked by the application, and database locks prevent double bookings when requests arrive at the same time.

All four planned features work: availability, reservation, cancellation and the admin view.

## 2. Scope

| Feature | Status | Evidence |
|---|---|---|
| 1. Availability of a room on a day | Done | CD-13, AT-1 |
| 2. Reservation with rule checks and a clear reason on rejection | Done | CD-16, AT-1, AT-2 |
| 3. Cancellation; the slot can be booked again | Done | CD-19, AT-3 |
| 4. Admin view: all reservations, cancel any, close a room | Done | CD-28, AT-4 |

Deferred from the start: university sign-in, notifications, recurring bookings, waiting list, equipment search, mobile app, check-in (proposal §6). On 2026-12-28, CR-2 asked for nine more features. All nine are in v1.0.0: the reason of an admin cancellation, check-in, usage statistics, notifications, information about closed rooms, closing rooms for a period, weekly reservations, the waiting list and the page with past reservations. The last five were deferred for a few hours to keep time for reviews and tests with users, and taken back in on the same day.

## 3. Main decisions

| Decision | Reason | Consequence |
|---|---|---|
| The team acts as the client | There is no external client | The Product Owner records each decision with date and reason |
| Kanban with WIP limits | Small team, mixed work, 2.5 weeks | Flow could be measured; it showed Review as the bottleneck |
| One Spring Boot application with PostgreSQL | One deployable part is enough for this size | Simple setup and deployment |
| Database locks for bookings | Checks in the application alone allow a race (SR-7) | 100 simultaneous requests give exactly one booking |
| One class per business rule, developed test-first | Rules carry the most risk | Rules are testable alone; it also hid defect D-1 |
| Migrations only add | An older version must still start after a rollback | Renaming or dropping takes two releases |

## 4. Requirement changes

CR-1 limits a student to 2 Confirmed reservations per day. It was approved on 2026-12-15, raised the SRS to v1.1 and was implemented test-first (CD-23). The estimate said "no schema change". Concurrent tests then showed that counting alone is not enough across rooms, so migration V2 adds lock rows.

CR-2 asked for nine features (CD-44 to CD-52), was approved on 2026-12-28 and raised the SRS to v1.2. All nine are implemented. Record of both: [change-log.md](../requirements/change-log.md).

## 5. Design

Requests go through a REST API to a service that applies the rules in a fixed order, locks the student and date, then the room, and saves the reservation. Flyway manages the schema. Diagrams: [diagrams/](../diagrams/README.md). The room lock from CD-17 is not shown in the booking diagrams yet.

## 6. Testing

| Level | What | Result |
|---|---|---|
| Unit, service, API, PostgreSQL integration and acceptance tests | 214 tests | Pass |
| Acceptance tests over HTTP | 4 scenarios: book, conflict, cancel and rebook, admin closes a room | Pass in CI |
| Concurrency | 100 simultaneous requests, 10 rounds | Exactly 1 booking each time |
| Coverage of rule code | JaCoCo, limit 80 % in CI | 100 % of lines (427 of 427) |
| Fault injection | 3 faults in the cancellation rule | All 3 detected |

TDD: 18 cycles with separate Red and Green commits. Six of them also have a Refactor commit, the others needed none ([cycles.md](../tdd/cycles.md)).

### Non-functional requirements

| NFR | Target | Result |
|---|---|---|
| NFR-1 Availability request | 95 % ≤ 1 s, 50 users | Met: worst p95 249 ms |
| NFR-2 Reservation request | 95 % ≤ 2 s, 20 users | Met: worst p95 493 ms |
| NFR-3 Integrity | 1 of 100 requests, 10 of 10 runs | Met |
| NFR-4 Usability | First booking ≤ 2 min, at least 3 users | **To complete** |
| NFR-5 Rule coverage | ≥ 80 % | Met: 100 % |
| NFR-6 Deployability | New person starts it in ≤ 15 min | **To complete** (CD-34) |
| NFR-7 Password storage | BCrypt only, no plain text | Met; accounts are in-memory demo accounts |

NFR-1, NFR-2 and NFR-7 were measured again on the release candidate (`a143637`): worst p95 131 ms and 153 ms. Details: [nfr-results.md](nfr-results.md).

## 7. Delivery

- CI builds and tests every push. On `dev` and `main` it also builds an image, deploys it to a test environment, checks its health and only then publishes it.
- A failing test blocks the merge (shown in PR #10).
- Until 2026-12-28 there were 164 completed CI runs: 141 successful, 7 failed, 16 cancelled. The 7 failures were intended: five TDD Red commits and the two runs of PR #10.
- Two bad versions were deployed and rolled back. A version whose migration only adds was undone in 13 s. One that renames a column needed the backup ([rollback.md](../process/rollback.md)).

## 8. Process

| Measure | Sprint 1 | Sprint 2 (11 of 12 items) | Sprint 3 |
|---|---:|---:|---|
| Median review wait | 11 min | 38 h 18 min | **To complete** |
| Items with peer approval on the first pull request | 6 of 13 | 11 of 11 | **To complete** |

- **Bottleneck:** Review, because each approval depended on one other person.
- **Improvement #1:** peer approval rose from 46 % to 100 % in Sprint 2, but reviews did not get faster.
- **Improvement #2:** new checks must be seen failing once. This rose from 1 of 3 to 4 of 4.
- **Exceptions:** 25 of the 48 pull requests merged until #49 have a peer approval. The other 23 were merged by the Product Owner without one: seven in Sprint 1, #22 (its commits were approved later as part of #30) and 15 on December 27 and 28. Jalil reviewed 21 of these afterwards, on December 28, and found two bugs in the code and several mistakes in documents. The list and the later reviews are in the [Kanban policy](../process/kanban-policy.md#merges-without-a-peer-approval).

## 9. Defects and limitations

Three defects were analysed, all found in code review and fixed ([defect-log.md](../defects/defect-log.md)). They had the same cause: a check had only been tried where it works.

Known limitations:

- Accounts are two demo students and one demo administrator held in memory.
- Closed days still count as opening time in the usage statistics, so a room that was closed shows a lower share.
- Performance was measured on one laptop, with the load scripts on the same machine.
- Open findings from the Product Owner review: no question before cancelling, and finished reservations stay Confirmed (CD-41, CD-42).

## 10. Team and contributions

| Member | Role | Contribution so far |
|---|---|---|
| Jalil Guliyev | Developer | Application skeleton, domain model, overlap and opening-hours rules, availability view, reservation and cancellation flow, concurrency, quota, diagrams, reviews |
| Ali Aliyev | Product Owner, QA, DevOps | Requirements, change request, duration and cancellation rules, CI/CD, admin view, integration and acceptance tests, NFR measurements, defect log, rollback |
| Tahircan Sert | Joined 2026-12-27 | **To complete:** planned CD-33, CD-42 |
| Furkan Metin | Joined 2026-12-27 | **To complete:** planned CD-41 |

## 11. To complete before delivery

| Part | Depends on |
|---|---|
| Usability result (NFR-4) | Three test users, CD-36 |
| Setup time (NFR-6) | CD-33, CD-34 |
| Release acceptance and version | CD-38, CD-39 |
| Sprint 3 flow figures | End of Sprint 3 |
| Contributions of the new members | Their work |
| What each member learned | Each member |

## Appendix: demo plan (15 minutes)

Speakers are decided by the team. Each member explains their own part.

| Time | Part | Shown |
|---|---|---|
| 0:00 – 1:30 | Problem and scope | Proposal |
| 1:30 – 5:30 | Live: see free slots, book, conflict with its reason, cancel, book again | Application, same steps as AT-1 to AT-3 |
| 5:30 – 7:00 | Live: admin view | Same steps as AT-4 |
| 7:00 – 9:00 | One rule test-first, and 100 simultaneous requests | Commits, `ConcurrentBookingTest` |
| 9:00 – 11:00 | CI, blocked merge, deployment and rollback | GitHub Actions, PR #10, rehearsal record |
| 11:00 – 12:30 | Requirement change and one defect | CR-1, D-1 |
| 12:30 – 14:00 | Process: board, bottleneck, two improvements | Linear, flow metrics |
| 14:00 – 15:00 | Limitations and questions | Section 9 |

Before the demo: start the application, sign in as both students in separate browsers and remove old reservations. Keep screenshots in case the live demo fails.
