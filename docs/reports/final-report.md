# Final Report — CampusDesk

**Course:** Software Engineering semester project · **Method:** Kanban · **Final delivery:** 2026-12-31
**Repository:** https://github.com/AliAliyev0/campusdesk · **Evidence:** [evidence-index.md](../evidence-index.md)

> **Version for v1.0.0, 2026-12-31.** It describes `dev` after #68. The acceptance and the measurements of speed and passwords were made on `a225f54`; after that, the application only gained the automatic status *Completed* (CD-42) and, on the plain pages, the question before cancelling and the message for a closed room (CD-41). Section 11 lists what is still open.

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

The interface was replaced on 2026-12-29 (CD-55). The start page is now a *campus view*: the building in 3D, one floor per room and one window per half hour, lit when it is free. Booking, lists, closed days and usage are all reached from there. The earlier pages open by themselves when the window is narrower than 900 pixels or the browser has no WebGL 2.

Deferred from the start: university sign-in, notifications, recurring bookings, waiting list, equipment search, mobile app, check-in (proposal §6). On 2026-12-28, CR-2 asked for nine more features. All nine are in v1.0.0: the reason of an admin cancellation, check-in, usage statistics, notifications, information about closed rooms, closing rooms for a period, weekly reservations, the waiting list and the page with past reservations. The last five were deferred for a few hours to keep time for reviews and tests with users, and taken back in on the same day.

## 3. Main decisions

| Decision | Reason | Consequence |
|---|---|---|
| The team acts as the client | There is no external client | The Product Owner records each decision with date and reason |
| Kanban with WIP limits | Small team, mixed work, 2.5 weeks | Flow could be measured; it showed Review as the bottleneck |
| One Spring Boot application with PostgreSQL | One deployable part is enough for this size | Simple setup and deployment |
| Database locks for bookings | Checks in the application alone allow a race (SR-7) | 100 simultaneous requests give exactly one booking |
| One class per business rule, developed test-first | Rules carry the most risk | Rules are testable alone; it also hid defect D-1 |
| Campus view with three.js, without a build step | One picture answers "which room is free, and when" | Needs WebGL 2 and a wide window, so the plain pages stay as a fallback. Two interfaces have to be kept correct |
| Migrations only add | An older version must still start after a rollback | Renaming or dropping takes two releases |

## 4. Requirement changes

CR-1 limits a student to 2 Confirmed reservations per day. It was approved on 2026-12-15, raised the SRS to v1.1 and was implemented test-first (CD-23). The estimate said "no schema change". Concurrent tests then showed that counting alone is not enough across rooms, so migration V2 adds lock rows.

CR-2 asked for nine features (CD-44 to CD-52), was approved on 2026-12-28 and raised the SRS to v1.2. All nine are implemented. The campus view (CD-55) changed the interface, not the rules; the server only gained a filter by a period in the admin list, next to the one by date (SR-13). Record of CR-1 and CR-2: [change-log.md](../requirements/change-log.md).

## 5. Design

Requests go through a REST API to a service that applies the rules in a fixed order, locks the student and date, then the room, and saves the reservation. Flyway manages the schema. Diagrams: [diagrams/](../diagrams/README.md). The booking diagrams show both locks, but not the features of CR-2.

### How a reservation runs, from booking to end

| # | When | What happens | Status |
|---|---|---|---|
| 1 | Any time before the start | The student chooses a room, a day, a start and a length, and presses *Book*. If the time is taken, the page says until when, and offers the next free time or the waiting list | – |
| 2 | At once | The server checks the length (the end is after the start, at most 2 hours; the campus view offers 30 minutes to 2 hours), the opening hours (08:00 to 22:00), closed rooms and days, the limit of two per day, and overlaps. If a rule is broken, nothing is stored and the student reads the reason | Requested, then Confirmed |
| 3 | 2 hours before the start | The student gets a reminder in *Notifications*. A booking made later than that gets none | Confirmed |
| 4 | Until 1 hour before the start | The student can cancel. The time is free again and the waiting students are told | Cancelled |
| 5 | 15 minutes before until 15 minutes after the start | The student presses *I'm here*, **once**. The facilities office sees the time of the check-in | Confirmed |
| 6 | More than 15 minutes after the start, without check-in | The system releases the room within about a minute and records *No check-in* | Cancelled |
| 7 | Within about a minute after the end | The reservation is over and moves to *Past bookings*. There is no second check-in and no check-out | Completed |

The facilities office can cancel a reservation with a reason. The student is told and reads the reason.

## 6. Testing

| Level | What | Result |
|---|---|---|
| Unit, service, API, PostgreSQL integration and acceptance tests | 254 tests | Pass |
| Acceptance tests over HTTP | 4 scenarios: book, conflict, cancel and rebook, admin closes a room | Pass in CI |
| Concurrency | 100 simultaneous requests, 10 rounds | Exactly 1 booking each time |
| Coverage of rule code | JaCoCo, limit 80 % in CI | 100 % of lines (435 of 435) |
| Fault injection | 3 faults in the cancellation rule | All 3 detected |

No automated test clicks through the pages. `CampusFilesTest` checks that every file of the campus view exists and opens. The view itself was tried by hand and with scripts in Chrome, and its navigation also in WebKit, the engine of Safari. It was not tried in Firefox or with a screen reader.

TDD: 22 cycles with separate Red and Green commits. Six of them also have a Refactor commit, the others needed none ([cycles.md](../tdd/cycles.md)).

### Non-functional requirements

| NFR | Target | Result |
|---|---|---|
| NFR-1 Availability request | 95 % ≤ 1 s, 50 users | Met: worst p95 185 ms |
| NFR-2 Reservation request | 95 % ≤ 2 s, 20 users | Met: worst p95 299 ms |
| NFR-3 Integrity | 1 of 100 requests, 10 of 10 runs | Met |
| NFR-4 Usability | First booking ≤ 2 min, at least 3 users | Partly met: 1 of 3 timed users, about 1 min 30 s. Three more people booked in an informal trial without a clock ([details](nfr-results.md#nfr-4-usability-check)) |
| NFR-5 Rule coverage | ≥ 80 % | Met: 100 % |
| NFR-6 Deployability | New person starts it in ≤ 15 min | The app opened in 1 min 2 s and the first demo booking was confirmed in 1 min 50 s in the technical trial. **Independent first-time setup remains unverified** ([measurement](nfr-results.md#december-31-technical-setup-and-first-booking), CD-34) |
| NFR-7 Password storage | BCrypt only, no plain text | Met; accounts are in-memory demo accounts |

NFR-1, NFR-2 and NFR-7 are the results of 2026-12-30 on `a225f54`. Two earlier versions were measured on 2026-12-28; their worst p95 were 249 ms and 493 ms, then 131 ms and 153 ms. Details: [nfr-results.md](nfr-results.md).

## 7. Delivery

- CI builds and tests every push. On `dev` and `main` it also builds an image, deploys it to a test environment, checks its health and only then publishes it.
- A failing test blocks the merge (shown in PR #10).
- Until 2026-12-31, 17:50, there were 296 completed CI runs: 236 successful, 8 failed, 52 cancelled. The 8 failures were intended: six TDD Red commits and the two runs of PR #10.
- Two bad versions were deployed and rolled back. A version whose migration only adds was undone in 13 s. One that renames a column needed the backup ([rollback.md](../process/rollback.md)).

## 8. Process

We used Kanban: continuous flow, WIP limits and pull, without sprints. 39 work items were planned on 2026-12-13 and ordered along three milestones, which are target dates of the course and not iterations. New work could enter the board at any time. 15 items were added later: two from the second Product Owner review, ten for CR-2, two for the interface and one from code reviews. Each has a date and a source ([backlog plan](../process/linear-backlog-plan.md#items-added-later)).

The milestones were named *Sprint 1* to *Sprint 3* until 2026-12-30. The name was misleading and was corrected; dates and items did not change.

| Measure | Milestone 1 (13 items) | Milestone 2 (12 items) | Milestone 3 (24 items, until December 31, 17:50) |
|---|---:|---:|---:|
| Median review wait | 11 min | 38 h 25 min | 20 min |
| Items with peer approval on the first pull request | 6 of 13 | 11 of 12 | 11 of 24 |

- **Bottleneck:** Review, because each approval depended on one other person.
- **Improvement #1:** peer approval rose from 46 % to 92 % in Milestone 2, but reviews did not get faster. In Milestone 3 it fell to 46 %, because 13 items were merged without waiting for a reviewer.
- **Improvement #2:** new checks must be seen failing once. This rose from 1 of 3 to 4 of 4.
- **Exceptions:** 42 of the 65 pull requests merged until #66 have a peer approval, among them all since #50. The other 23 were merged by the Product Owner without one: seven in Milestone 1, #22 (its commits were approved later as part of #30) and 15 on December 27 and 28. Jalil reviewed 21 of these afterwards, on December 28, and found two bugs in the code and several mistakes in documents. The list and the later reviews are in the [Kanban policy](../process/kanban-policy.md#merges-without-a-peer-approval).

## 9. Defects and limitations

Three defects were analysed, all found in code review and fixed ([defect-log.md](../defects/defect-log.md)). They had the same cause: a check had only been tried where it works.

Known limitations:

- Accounts are two demo students and one demo administrator held in memory.
- Closed days still count as opening time in the usage statistics, so a room that was closed shows a lower share.
- Performance was measured on one laptop, with the load scripts on the same machine.
- Usability (NFR-4) was timed with one user instead of three.
- The campus view needs WebGL 2 and a window of at least 900 pixels. Otherwise the plain pages open.
- No first-time user has tried the setup guide (NFR-6). It was timed by a script only.

## 10. Team and contributions

| Member | Role | Contribution so far |
|---|---|---|
| Jalil Guliyev | Developer | Application skeleton, domain model, overlap and opening-hours rules, availability view, reservation and cancellation flow, concurrency, quota, stakeholder analysis (CD-4, #7), diagrams, measured improvement of the review process (CD-26, #30), reviews |
| Ali Aliyev | Product Owner, QA, DevOps | Requirements, change request, duration and cancellation rules, CI/CD, admin view, the nine features of CR-2, campus view, integration and acceptance tests, NFR measurements, baseline and follow-up of the review measurement (CD-26, #22 and #33), defect log, rollback |
| Tahircan Sert | Joined 2026-12-27 | Setup guide and script that resets the demo data (CD-33, PR #61); automatic status *Completed* with its integration tests, and the check-in time in past bookings (CD-42, PR #63) |
| Furkan Metin | Joined 2026-12-27 | On the plain pages, the question before cancelling with keyboard focus and protection against a double click; the message *Room is closed* with its tests (CD-41, PR #68; joint commits with Tahircan, layout and button fixes by Ali) |

### What each member learned

**Ali Aliyev.** "I learned that Kanban does not suit me. I would choose Scrum next time. The hardest part was waiting for another member's approval before work could be finished. I expect a QA to do these checks, or the Product Owner if there is no QA, and the Product Owner to decide what is added later. I missed such clear responsibilities in our way of working, and it felt like unnecessary effort.

"We planned almost the whole project at the beginning. As the Product Owner I missed some points, and 15 items were added later. The board allowed that, but we had no fixed moment to look at the plan again. In Scrum, the planning at the start of each Sprint would have given me that moment.

"We were few people, so I was the Product Owner and also worked on the software. As the Product Owner I could merge my own work. That was faster, but it caused problems: without a second pair of eyes, mistakes are easy to miss.

"The front end was not my strong side, and I used to leave it to Jalil. In this project I also worked on that part, with AI assistance: the admin view and later the campus view, where a student sees the free times on the building and books there. Besides that, my work was the requirements, the tests, the pipeline and the release."

The figures of section 8 show both points. The median review wait in Milestone 2 was 38 h 25 min. 23 pull requests were merged without a peer approval; the later review of 21 of them found two bugs in the code.

**Jalil Guliyev.** "I prepared the first structure with Spring Boot and PostgreSQL, the room and reservation model, and the flow in which a student chooses a room, books and cancels. I wrote tests for the opening hours, overlapping reservations and the daily limit.

"I learned that two requests at the same moment can both see the room as free, and that locking in the database is needed to prevent this. The hardest part was to check that parallel requests and the daily limit work correctly together. Next time I would add these scenarios to the integration tests at the beginning of the project."

**Tahircan Sert.** "I learned to work test-first in a real project with Spring Boot and PostgreSQL, to isolate scheduled jobs in tests with a clock and a property, and to handle branches and merge conflicts in Git.

"The hardest parts were the Docker and WSL installation on Windows, the conflicts in documents such as `cycles.md` when I merged `dev`, and adding the setting for the scheduled job to the other tests. Next time I would plan that setting and the document updates from the start, and check earlier after a merge."

**Furkan Metin.** "I added the step that asks before a booking is cancelled, with keyboard focus and protection against a double click. I also changed the message for a closed room to *Room is closed* and wrote the tests for it.

"I learned the Git flow with branches and pull requests, how to follow tasks in Linear, and to pay attention to details such as the focus when I change existing code. The hardest parts were moving the focus to the right button when the question opens and closes, and keeping commits and branches in order in the terminal. Next time I would first read all acceptance criteria in Linear, and plan the tests and the branch more calmly before starting."

### Use of AI assistance

AI assistants were used throughout the project.

| Area | Used for |
|---|---|
| Requirements and documents | Drafts of the proposal, SRS, diagrams, reports and process records |
| Code | Large parts of the implementation, including the features of CR-2 and the campus view |
| Tests | Unit, integration and acceptance tests, test-first cycles, load tests |
| GitHub and Linear | Creating and checking pull requests, submitting approvals and merging on a member's instruction, updating the board |
| Release acceptance | Clicking through the steps; the Product Owner decided on the results |

- **Jalil** used an assistant for the reservation code and its tests (reservation rules, parallel requests, daily limit), for the stakeholder analysis and the diagrams, to investigate test failures and to check pull requests. Some of Jalil's GitHub approvals were submitted by the assistant on Jalil's instruction.
- **Checked by** automated tests and CI, reviews by team members and trials in the browser. Decisions on scope, rules and design were made by the team.
- **Corrected:** three analysed defects found in code review (section 9), and several interface designs that the Product Owner rejected.
- Each member remains responsible for explaining their own part.

## 11. Open at delivery

| Part | State |
|---|---|
| Independent first-time setup (NFR-6) | Setup guide merged in CD-33. Technical timings recorded in CD-34. Independent first-time setup remains open. |
| Release version | Done: [`v1.0.0`](https://github.com/AliAliyev0/campusdesk/releases/tag/v1.0.0) on commit `5cded21`, with a green CI run on `main` (CD-39) |
| Milestone 3 flow figures | Final for the 24 items finished until December 31, 17:50. CD-34 and CD-39 were still *To do*, CD-40 and CD-41 were *In Progress*. CD-41 was finished later that evening and is not in the figures |
| Rehearsal of the demo (CD-40) | Not recorded yet ([demo script](demo-script.md)) |
| Use of AI assistance (section 10) | Not yet confirmed by Tahircan and Furkan |

## Appendix: demo plan (15 minutes)

Speakers are decided by the team. Each member explains their own part. The clicks and the words for each part are in the [demo script](demo-script.md).

| Time | Part | Shown |
|---|---|---|
| 0:00 – 1:30 | Problem and scope | Proposal |
| 1:30 – 5:30 | Live: see free times on the building, book, a taken time, cancel, book again | Campus view, same steps as AT-1 to AT-3 |
| 5:30 – 7:00 | Live: bookings, closing a room, usage | Campus view as the admin, same steps as AT-4 |
| 7:00 – 9:00 | One rule test-first, and 100 simultaneous requests | Commits, `ConcurrentBookingTest` |
| 9:00 – 11:00 | CI, blocked merge, deployment and rollback | GitHub Actions, PR #10, rehearsal record |
| 11:00 – 12:30 | Requirement change and one defect | CR-1, D-1 |
| 12:30 – 14:00 | Process: board, bottleneck, two improvements | Linear, flow metrics |
| 14:00 – 15:00 | Limitations and questions | Section 9 |

Before the demo: check that the browser window is at least 900 pixels wide on the projector, start the application, sign in as both students in separate browsers and remove old reservations. Keep screenshots in case the live demo fails.
