# Requirement Change Log — CampusDesk

Process: a change request (CR) is recorded here with an ID, requester, reason, affected requirements and impact. The Product Owner decides as the client (there is no external client; proposal §3). An approved change bumps the SRS version and is implemented test-first, followed by a full regression run.

| ID | Date | Requester | Summary | Status | SRS version |
|---|---|---|---|---|---|
| CR-1 | 2026-12-15 | Product Owner, for the facilities office | Per-student daily booking quota | Approved | 1.0 → 1.1 |
| CR-2 | 2026-12-28 | Product Owner, for the facilities office | Nine more reservation features in v1.0.0 | Implemented | 1.1 → 1.2 |
| CR-3 | 2027-01-01 | Jalil Guliyev, developer, for students and the facilities office | Seats, accounts issued by the university, admin panel, booking limits and a simpler interface | Implemented | 1.2 → 1.3 |

## CR-1 — Per-student daily booking quota

| Field | Content |
|---|---|
| ID | CR-1 |
| Date raised | 2026-12-15 |
| Requester | Ali Aliyev, Product Owner, speaking for the facilities office (client role) |
| Change | A student may hold at most **2 Confirmed reservations per day** (any room). A third request for the same day is rejected with "Daily booking limit reached (2 per day)". Cancelled and Completed reservations do not count. |
| Reason | During the Sprint 1 demo the facilities view showed that nothing stops one student from booking several rooms, or the whole day, in advance. Popular rooms would then be blocked for other students, which conflicts with fair use (stakeholder analysis, student conflicts). |
| Affected requirements | **New:** SR-19. **Updated:** SR-8 (rejection reasons include SR-19), scenario S-1 (new alternative flow 3c), §1.5 business rule values. **Unchanged but re-verified:** UR-2, SR-2, SR-6, SR-12. |
| Impact — design | `ReservationBookingService.reserve()` gets one more check before saving: count the student's Confirmed reservations on that date. Needs a repository count query; no schema change. |
| Impact — tests | New failing test first (CD-23). Existing booking tests that create several reservations for the same student on one day may hit the quota; they must be identified and updated (seed data uses different students). Full regression suite must stay green. |
| Impact — effort / schedule | About 0.5 day (CD-23, Jalil), within Sprint 2 (target 2026-12-25). No effect on other Sprint 2 items. |
| Impact — risk | Low. Rule is additive; the overlap, duration and opening-hours rules are not changed. |
| Alternatives considered | Weekly quota (harder to explain to students); limit by total hours per day (more complex to test). Rejected in favour of a simple per-day count. |
| Decision | **Approved** |
| Approved by | Ali Aliyev, Product Owner (client role) |
| Approval date | 2026-12-15 |
| SRS version | 1.0 → **1.1** |
| Implementation | CD-23 — booking quota rule with TDD and regression |

### Implementation impact update (2026-12-18, CD-23)

The concurrent PostgreSQL regression exposed a race between requests for the
same student and date in different rooms. A simple count query is insufficient.
Migration V2 adds a fixed table of 256 lock rows and an index for the count query.
Each booking locks the row selected by its student/date hash before locking the
room. Hash collisions serialize requests but do not combine their quota counts.
This preserves existing reservations and enforces the approved limit across
rooms, including concurrent requests, with the approved CR-1 rejection message.

## CR-2 — More reservation features in v1.0.0

| Field | Content |
|---|---|
| ID | CR-2 |
| Date raised | 2026-12-28 |
| Requester | Ali Aliyev, Product Owner (client role) |
| Change | Nine features are added to v1.0.0; see the table below. |
| Reason | While trying the student and admin pages, the Product Owner cancelled a student's reservation as admin. The student saw neither who cancelled it nor why. The other features came up in the same review. |
| Earlier decision | The proposal (§6) deferred notifications, recurring reservations, the waiting list and check-in on purpose. CR-2 replaces that decision. |
| Affected requirements | **New:** UR-9 to UR-17, SR-20 to SR-28. **Updated:** SRS §1.2, §1.5, A-5. **Unchanged but to be re-verified:** SR-1, SR-6, SR-7, SR-9 to SR-14, SR-19. |
| Impact — design | New columns and tables through added migrations only. New endpoints for the student and the admin. |
| Impact — tests | Each rule is developed test-first. The full regression suite must stay green. |
| Impact — schedule | Three days are left until the delivery on 2026-12-31, and open Sprint 3 items remain. |
| Impact — risk | **High.** Several features change booking and cancellation, which are already accepted. Order of work: CD-44, CD-45, CD-46, then the others. A feature that is not finished and tested in time is left out of the release and listed in the final report. |
| Decision | Scope **approved**. Rule values marked *proposed* need the Product Owner's confirmation before they are implemented. Check-in values (CD-45) and the reminder time (CD-47) confirmed on 2026-12-28. |
| Scope decision, 2026-12-28 | The Product Owner first deferred CD-48 to CD-52 to keep time for reviews, tests with users and the release, and **reversed this on the same day**. All nine features are in v1.0.0. The maximum of 4 weeks (CD-50) and the order of the waiting list (CD-51) were confirmed by the Product Owner on 2026-12-28. |
| Approved by | Ali Aliyev, Product Owner (client role) |
| Approval date | 2026-12-28 |
| SRS version | 1.1 → **1.2** |

| Feature | Requirements | Issue | v1.0.0 |
|---|---|---|---|
| Reason for a cancellation by the admin | UR-9, SR-20 | CD-44 | Yes |
| Check-in | UR-10, SR-21 | CD-45 | Yes |
| Usage statistics | UR-11, SR-22 | CD-46 | Yes |
| Notifications | UR-12, SR-23 | CD-47 | Yes |
| Information about a closed room | UR-13, SR-24 | CD-48 | Yes |
| Closing rooms for a period | UR-14, SR-25 | CD-49 | Yes |
| Weekly reservations | UR-15, SR-26 | CD-50 | Yes |
| Waiting list | UR-16, SR-27 | CD-51 | Yes |
| Page with past reservations | UR-17, SR-28 | CD-52 | Yes |

## CR-3 — Seats, university accounts, admin panel and a simpler interface

| Field | Content |
|---|---|
| ID | CR-3 |
| Date raised | 2027-01-01 |
| Requester | Jalil Guliyev, developer, after trying v1.0.0 as a student and as the facilities office |
| Change | Five user requirements are added and nine system requirements are changed; see the table below. |
| Reason | In v1.0.0 it was hard to see on the 3D view what a click does, one student blocked a laboratory with 12 computers, the accounts were written in the code, and the office worked on the same site as the students. A full check of the application also showed that a room could be booked for any year and that one student could hold two rooms at the same time. |
| Earlier decisions | The proposal (§6) deferred the university sign-in. CR-3 does not add it: the office creates the accounts. CD-55 introduced the 3D campus view; CR-3 removes it. |
| Affected requirements | **New:** UR-18 to UR-22, SR-29 to SR-39, scenario S-4, FS-3, DT-2. **Updated:** SR-1, SR-2, SR-6, SR-7, SR-8, SR-15, SR-16, SR-22, SR-27, NFR-3, FS-1, S-1, S-3. **Unchanged but re-verified by the regression suite:** SR-3 to SR-5, SR-9 to SR-14, SR-17 to SR-21, SR-23 to SR-26, SR-28. |
| Impact — implemented rule | SR-6 and SR-7 change for two rooms: an overlap is now decided for each seat. Study Room A keeps the old rule. A reservation without a seat that was made before the change holds the whole room, so no stored reservation loses its place. |
| Impact — database | Migrations V9 to V13. They add tables and columns and make the phone number optional; nothing is renamed or dropped: accounts, student number and e-mail, temporary passwords, seats, number of the password. Older versions: [rollback.md](../process/rollback.md). |
| Impact — tests | Replaced on purpose: pages and room data without a sign-in, HTTP 403 for a student on the admin API (now 401), and the files of the 3D view. The four acceptance tests use student numbers and a seat. All other tests stay and pass. |
| Impact — risk | **High.** The change came after the release v1.0.0 and touches booking and sign-in. It is released as v1.1.0, so v1.0.0 stays available. |
| Test-first? | Only the protection of the owner during a sign-in pause (cycle 21 in [cycles.md](../tdd/cycles.md)). The other rules have automated tests, but no Red commit before the code. This breaks the process above and is stated in the final report. |
| Decision | **Approved.** The team agreed in conversation; no meeting note was written. The Product Owner approved the implementation in the review of [#71](https://github.com/AliAliyev0/campusdesk/pull/71), whose description lists the changed rules. |
| Approved by | Ali Aliyev, Product Owner (client role) |
| Approval date | 2027-01-01 |
| Recorded | 2027-01-01, after the implementation (CD-63). The process asks for the record first. |
| SRS version | 1.2 → **1.3** |

| Change | Requirements | Issue |
|---|---|---|
| Booking in steps: day, length, time, seat. Replaces the 3D view | UR-1, UR-2 | CD-56 |
| Turkish and English, light and dark theme, phone layout | UR-22, SR-37 | CD-57 |
| Student accounts issued by the university, temporary password, reset, deactivation, optional phone number | UR-19, UR-20, SR-16, SR-32 to SR-34, SR-38 | CD-58 |
| Sign-in required everywhere, pause after wrong passwords, end of other sign-ins | SR-1, SR-16, SR-35 | CD-59 |
| Admin panel with its own sign-in and an overview of the day | UR-21, SR-15, SR-36 | CD-60 |
| Seats | UR-18, SR-1, SR-2, SR-6, SR-7, SR-22, SR-27, SR-29 | CD-61 |
| At most 60 days ahead, one room at a time | SR-30, SR-31 | CD-62 |

### The changed overlap rule, before and after

| | Until v1.0.0 | From v1.1.0 |
|---|---|---|
| Original criterion | A request that overlaps a Confirmed reservation of the same room is rejected | The same for Study Room A. In the Computer Lab and Study Room B, a request is rejected when the **same seat** is taken, or when the whole room is held by an older reservation |
| Two students at 15:00 in the Computer Lab | The second is rejected | Both are accepted on different seats |
| Tests | `ReservationBookingServiceTest`, `ConcurrentBookingTest` | The same tests for a whole room, and `SeatBookingTest` for seats: different seats, same seat, overlapping time, older reservation, 8 requests at once |
| Regression | 254 tests | 342 tests, all pass |
