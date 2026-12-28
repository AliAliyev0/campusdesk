# Requirement Change Log — CampusDesk

Process: a change request (CR) is recorded here with an ID, requester, reason, affected requirements and impact. The Product Owner decides as the client (there is no external client; proposal §3). An approved change bumps the SRS version and is implemented test-first, followed by a full regression run.

| ID | Date | Requester | Summary | Status | SRS version |
|---|---|---|---|---|---|
| CR-1 | 2026-12-15 | Product Owner, for the facilities office | Per-student daily booking quota | Approved | 1.0 → 1.1 |
| CR-2 | 2026-12-28 | Product Owner, for the facilities office | Nine more reservation features in v1.0.0 | Implemented; two rule values to be confirmed | 1.1 → 1.2 |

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
| Scope decision, 2026-12-28 | The Product Owner first deferred CD-48 to CD-52 to keep time for reviews, tests with users and the release, and **reversed this on the same day**. All nine features are in v1.0.0. The maximum of 4 weeks (CD-50) and the order of the waiting list (CD-51) are implemented with the proposed values and still need a confirmation. |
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
