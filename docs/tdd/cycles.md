# TDD Cycles

Each business rule is developed test-first. Red and Green are separate commits, and so is Refactor where one was needed. They are not squashed, so every step stays visible in the history and in CI.

| Cycle | Issue | Rule (SRS) | Owner | Red | Green | Refactor |
|---|---|---|---|---|---|---|
| 1 | CD-11 | Duration: end after start, at most 2 h (SR-3, SR-4) | Ali | `0996549` — CI failed (3 of 5 tests) | `2e0273d` — CI green | `dae7ac0` — CI green |
| 2 | CD-10 | Overlap: confirmed slots of the same room and date may not overlap; adjacent allowed (SR-6) | Jalil | `58ff90d` — 5 of 12 tests failed (replayed locally) | `a25158f` — 12 of 12 passed (replayed locally) | `3e978c3` — CI green, 31 tests |
| 3 | CD-11 (review follow-up) | Booking service applies the duration rule before saving (SR-3, SR-4, SR-8) | Ali | `f75a62c` — CI failed (3 of 16 tests) | `dd8eab3` — CI green, 40 tests | none needed (see notes) |
| 4 | CD-12 | Opening hours: 08:00–22:00 inclusive (SR-5) | Jalil | `7a45487` — 6 of 23 tests failed | `de8e574` — 23 of 23 passed | CD-12 Refactor — full 47-test suite passed |
| 5 | CD-18 | Cancellation authority: owner until 1 h before start, admin always, others never (SR-9, SR-10, SR-11, DT-1) | Ali | `f86c82c` — CI failed (3 of 6 tests) | `d530edd` — CI green | `549e52c` — CI green, 63 tests |
| 6 | CD-44 | Reason of an admin cancellation: required, with a note for *other* (SR-20) | Ali | `330b6b0` — 10 of 33 selected tests failed (run locally) | `0009258` — 142 of 142 passed (run locally) | none needed |
| 7 | CD-45 | Check-in: only the owner, 15 minutes before to 15 minutes after the start; no check-in frees the room (SR-21) | Ali | `32b13b3` — 10 of 17 selected tests failed (run locally) | `f2e6ef4` — 153 of 153 passed (run locally) | none needed |
| 8 | CD-46 | Room usage: booked time, share of the opening hours and number of reservations (SR-22) | Ali | `497a190` — 7 of 7 selected tests failed (run locally) | `88e44bf` — 160 of 160 passed (run locally) | none needed |
| 9 | CD-46 | Room usage: busiest hours; readable error pages and outdated sign-in forms | Ali | `6f55095` — 4 of 12 selected tests failed (run locally) | `033aa0d` — 165 of 165 passed (run locally) | none needed |
| 10 | CD-47 | Notifications: cancelled by an admin, and a reminder 2 hours before the start (SR-23) | Ali | `b5bc43e` — 7 of 8 selected tests failed (run locally) | `4be55c1` — 173 of 173 passed (run locally) | none needed |
| – | CD-17 | Two bookings at the same moment: exactly one succeeds (SR-7, NFR-3) | Jalil | `22dfeb5` — recorded below | `7350bf2` — 21 of 21 focused tests passed | recorded below |
| – | CD-23 | Quota of 2 Confirmed reservations per student and day (SR-19) | Jalil | `5fe43e0` — 3 of 6 focused tests failed | `2c1271a` — 37 of 37 focused tests passed | recorded below — 85 tests |
| 11 | CD-52 | Past and cancelled reservations of the student (SR-28) | Ali | `356db41` — 5 of 5 selected tests failed (run locally) | `7d4f178` — CI green | none needed |
| 12 | CD-49 | Closing one or all rooms for a period (SR-25) | Ali | `7099e26` — 8 of 8 selected tests failed (run locally) | `9d641b7` — CI green | none needed |
| 13 | CD-48 | Effect of closing a room, and information for the students (SR-24) | Ali | `fdd85e4` — 5 of 7 selected tests failed (run locally) | `4369aee` — CI green | none needed |
| 14 | CD-50 | Weekly reservations: at most 4 weeks, all or none (SR-26) | Ali | `557a4f7` — 7 of 7 selected tests failed (run locally) | `bc41c81` — CI green | none needed |
| 15 | CD-51 | Waiting list: all are told, the first to book gets the time (SR-27) | Ali | `092055a` — 11 of 11 selected tests failed (run locally) | `7c6feaa` — CI green, 211 tests | none needed |
| 16 | CD-54 | Review findings: check-in to short reservations, repeated message about a closed room (SR-21, SR-24) | Ali | `b0c7e45` — 2 of 16 selected tests failed (run locally) | `a204e58` — 214 of 214 passed (run locally) | none needed |
| 17 | CD-55 | Admin list: filter by a period (SR-13) | Ali | `5b827ce` — 1 of 12 selected tests failed (replayed locally) | `cf69e9e` — 12 of 12 passed (replayed locally) | none needed |
| 18 | CD-55 | Campus view: every file exists, is public, and is sent compressed and only after a change | Ali | `b86a106` — 7 of 27 selected tests failed (run locally) | `a26d3b4` — 231 of 231 passed (run locally after the pages of `d2785de`, with the campus files that were committed later) | none needed |
| 19 | CD-42 | Automatic completion: ended Confirmed reservations transition to Completed (SR-17, A-5) | Tahircan | `9ca4ceb` — 2 of 5 selected tests failed (replayed locally) | `f8ddb82` — 5 of 5 passed (replayed locally) | none needed; `aea46f5` adds the other test cases |
| 20 | CD-41 | Message for a closed room is exactly *Room is closed* (SR-14, S-3) | Furkan, Tahircan | `6fca12e` — 1 of 10 selected tests failed (replayed locally) | `50f32ec` — 10 of 10 passed (replayed locally) | none needed; `c6eca06` adds the other test cases |
| 21 | CD-59 | Sign-in pause: wrong passwords of a stranger do not keep the owner out (SR-35) | Jalil | `4dee012` — 4 of 4 new tests failed (run locally) | `f434e95` — CI green, 342 tests | none needed |

## Cycle 1 — Duration rule (CD-11)

**Red** (`0996549`). Five tests in `DurationRuleTest`:

| Test | Input | Expected |
|---|---|---|
| rejectsEndBeforeStart | 11:00–10:00 | Rejected: "End time must be after start time" |
| rejectsEndEqualToStart | 10:00–10:00 | Rejected: "End time must be after start time" |
| rejectsLongerThanTwoHours | 10:00–12:01 | Rejected: "Maximum duration is 2 hours" |
| acceptsExactlyTwoHours | 10:00–12:00 | Accepted (boundary) |
| acceptsShortReservation | 10:00–10:01 | Accepted |

`DurationRule.check` was an empty stub. The three rejection tests failed and CI on the branch was red.

**Green** (`2e0273d`). Two checks: `!end.isAfter(start)` → reject, `end.isAfter(start.plusHours(2))` → reject. All 5 tests pass, CI green.

**Refactor** (`dae7ac0`). Maximum duration moved to the constant `MAX_DURATION` and compared with `Duration.between`, so the limit lives in one place for the quota/regression work later (CD-23). Rejection messages are constants shared by the code and the tests. Behaviour unchanged; all tests still pass.

**Notes.**
- Reservations lie within one day (SRS A-2), so a slot that crosses midnight is rejected by the first check.
- `ReservationRuleViolation` is the shared exception for rule failures (SR-8). The overlap (CD-10) and opening hours (CD-12) rules can throw it too.

## Cycle 2 — Overlap rule (CD-10)

Given Room A has a confirmed 10:00–11:00 reservation, reject a request
for 10:30–11:30 without creating a record. Accept the adjacent 11:00–12:00
request. The same half-open interval rule applies at both boundaries.
Only confirmed reservations for the same room and date hold the slot.

| Phase | Commit | Observed result |
|---|---|---|
| Red | 58ff90d | The focused suite ran 12 cases. Five overlap cases failed because booking did not raise an exception. Adjacent and out-of-scope reservations passed. |
| Green | a25158f | Added the room/date/status filter and both strict interval comparisons before saving. All 12 cases passed. |
| Refactor | 3e978c3 | Replaced the long derived repository method with an explicit existence query. The same 12 tests passed on PostgreSQL 16.14, and the full 31-test suite passed. |

To replay the focused tests on any of the three revisions:

```sh
mvn -B -ntp -Dtest=ReservationBookingServiceTest test
```

After the refactor, run the full suite with `mvn -B -ntp clean verify`.
The PostgreSQL run used the same focused tests with the real test database
selected via `spring.test.database.replace=none` and the PostgreSQL
datasource properties. Concurrent booking protection is tracked in CD-17.

## Cycle 3 — Duration rule in the booking service (CD-11 follow-up)

Raised by Jalil in the review of PR #13: `DurationRule` was tested on its own, but `ReservationBookingService.reserve()` did not call it, so an invalid duration could still be stored.

**Red** (`f75a62c`). New service tests in `ReservationBookingServiceTest`:

| Request | Expected |
|---|---|
| 10:00–10:00 | Rejected: "End time must be after start time", no record stored |
| 11:00–10:00 | Rejected: "End time must be after start time", no record stored |
| 10:00–12:01 | Rejected: "Maximum duration is 2 hours", no record stored |
| 10:00–12:00 | Confirmed (boundary) |

The three rejection cases failed (3 of 16) and CI was red.

**Green** (`dd8eab3`). `reserve()` calls `durationRule.check(start, end)` before the overlap check; `DurationRule` became a Spring component and is injected. All 40 tests pass, CI green.

**Refactor.** None needed: the change is one injected dependency and one call. The duration check runs before the overlap query, so an invalid request never reaches the database.

## Concurrent booking — CD-17 (SR-7, NFR-3)

| Phase | Commit | Observed result |
|---|---|---|
| Red | `22dfeb5` | Both requests for the same room and time could complete. The test held the first PostgreSQL transaction open until the second completed or was blocked by PostgreSQL. |
| Green | `7350bf2` | Take a pessimistic write lock on the room inside the booking transaction. The second request waits, then sees the first committed reservation and is rejected. All 21 focused tests passed. |
| Refactor | `CD-17: Refactor - simplify the room lock and exercise NFR-3` | Use one derived repository method. Repeat the 100-request test ten times, checking the result of every request and the final database row count. |

The lock is scoped to a room and lasts through commit or rollback. With
PostgreSQL's read-committed isolation, the overlap query after lock acquisition
sees earlier committed bookings. Adjacent slots are still accepted and
bookings for different rooms acquire different row locks.

To repeat both concurrent checks against PostgreSQL 16 with Docker running:

```sh
mvn -B -ntp -Dtest=ConcurrentBookingTest test
```

## Daily student quota — CD-23 (CR-1, SR-19)

Acceptance cases:

- Two confirmed reservations for a student and date are accepted across rooms.
- A third is rejected with "Daily booking limit reached (2 per day)" and no new record.
- Cancelled and Completed reservations do not consume the quota.
- Other students and dates have independent quotas.
- Existing data above the new quota is retained and further requests are rejected.
- Competing requests in different rooms cannot exceed a student's daily quota.

| Phase | Commit | Observed result |
|---|---|---|
| Red | `5fe43e0` | Three of six focused tests failed because requests beyond the quota were accepted, including concurrent requests on PostgreSQL. |
| Green | `2c1271a` | Added transaction-scoped student/date bucket locking and the confirmed-reservation count. All 37 focused tests passed. |
| Refactor | `CD-23: Refactor - isolate the daily quota rule and document regression` | Named the quota rule and checked the API rejection message. All 85 tests passed. |

Regression impact: the CD-17 NFR-3 repeated concurrency test previously reused the
same student names on the same date in each round. Once the quota was active,
later rounds could reject those students because of earlier wins. The fixtures
now use distinct students for each round, preserving the same-room race scenario.
All other existing booking fixtures retain their behavior.

## Cycle 4 — Opening hours (CD-12)

A reservation must start and end within the 08:00–22:00 window (SR-5).
A request can start at exactly 08:00 or end at exactly 22:00.

| Phase | Commit | Observed result |
|---|---|---|
| Red | 7a45487 | Six of 23 focused tests failed while the opening-hours guard accepted invalid times. |
| Green | de8e574 | Checked both time endpoints before booking. All 23 focused tests passed. |
| Refactor | CD-12: Refactor - share the inclusive time window check | Applied the same inclusive check to both endpoints. The full suite passed all 47 tests. |

The service tests check that 07:59 and 22:01 requests leave the database empty
and that reservations starting at 08:00 or ending at 22:00 are persisted.

```sh
mvn -B -ntp -Dtest=OpeningHoursRuleTest,ReservationBookingServiceTest test
mvn -B -ntp clean verify
```

After syncing the CD-11 follow-up, the booking service runs both validations before the overlap query. The combined booking tests retain the duration rejection cases and verify two-hour bookings at 08:00–10:00 and 20:00–22:00. Run the focused command above to reproduce them.

## Cycle 5 — Cancellation authority (CD-18)

**Red** (`f86c82c`). Six tests in `CancellationRuleTest`, one or more per rule of decision table DT-1:

| DT-1 rule | Test | Input | Expected |
|---|---|---|---|
| R2 | ownerCanCancelWellBeforeStart | owner, 3 h before | Allowed |
| R2 | ownerCanCancelExactlyOneHourBeforeStart | owner, exactly 1 h before | Allowed (boundary) |
| R3 | ownerCannotCancelLessThanOneHourBeforeStart | owner, 59 min before | Rejected: "Cancellation is only possible until 1 hour before start" |
| R3 | ownerCannotCancelAfterStart | owner, 5 min after start | Rejected: same message |
| R4 | otherStudentCannotCancel | other student, 3 h before | Rejected: "You can only cancel your own reservations" |
| R1 | adminCanCancelAnyReservationAtAnyTime | admin, 10 min before and 30 min after | Allowed |

`CancellationRule.check` was an empty stub. The three rejection tests failed and CI was red.

**Green** (`d530edd`). Admin returns early; a non-owner is rejected; the owner is rejected when `now` is after `start − 1 h`. All 6 tests pass, CI green.

**Refactor** (`549e52c`). Deadline moved to the constant `STUDENT_DEADLINE`, rejection messages shared by code and tests, `isOwner` helper, DT-1 rule numbers in the Javadoc. `CancellationRule` is a Spring component so the cancellation flow (CD-19) can inject it, as the booking service does with `DurationRule`. Behaviour unchanged; full suite 63 tests green.

**Notes.** The check order follows DT-1: a non-owner gets the ownership message even when it is also too late. The rule does not change the reservation status; CD-19 calls it and then moves the reservation from Confirmed to Cancelled.

## Cycle 6 — Reason of an admin cancellation (CD-44)

**Red** (`330b6b0`). `CancellationReasonRule.check` was an empty stub, and the reason was neither stored nor returned.

| Test | Input | Expected |
|---|---|---|
| adminMustChooseAReason | admin, no reason | Rejected: "Choose a reason for the cancellation" |
| aNamedReasonNeedsNoNote | admin, each reason except *Other*, no note | Allowed |
| otherNeedsANote | admin, *Other* with no, an empty or a blank note | Rejected: "Describe the reason in the note" |
| aNoteCanHaveUpTo200Characters | admin, *Other* with 200 and 201 characters | Allowed (boundary) and rejected |
| aStudentNeedsNoReason | student, no reason | Allowed |

The API tests also check that a rejected request changes nothing, that the owner and the admin see the reason, that a student's own cancellation carries no reason even when the request contains one, and that a cancellation without a stored reason still loads.

**Green** (`0009258`). The rule, migration V3 with two optional columns, the reason in both reservation lists, and the pages.

## Cycle 7 — Check-in (CD-45)

**Red** (`32b13b3`). `CheckInRule.check` was an empty stub, `CheckInService.releaseMissed` always returned 0, and there was no endpoint.

| Subject | Input (start 10:00) | Expected |
|---|---|---|
| Opens | 09:44:59 / 09:45:00 | Rejected: "Check-in opens at 09:45" / allowed |
| Closes | 10:15:00 / 10:15:01 | Allowed / rejected: "Check-in was only possible until 10:15" |
| Owner | another student, admin, not signed in | 403, 403, 401; nothing stored |
| Second check-in | 09:52, then 09:58 | Rejected; the first time stays |
| Release | 10:15:00 / 10:15:01 | Not released / Cancelled as missed, slot free, a later check-in is rejected |
| Not released | checked in, another day, already ended, 00:05 | Status stays Confirmed |

The API tests run on PostgreSQL 16 with a clock that the tests set, so they do not depend on the time of day.

**Green** (`f2e6ef4`). The rule, migration V4 with two optional columns, the endpoint, a job that runs every minute, and the pages. Check-in, cancellation and release lock the reservation row, so only one of them wins.

## Cycle 8 — Room usage (CD-46)

**Red** (`497a190`). The service returned no rooms and there was no endpoint. The expected figures were calculated by hand:

| Case | Expected |
|---|---|
| Lab, one week: 120 + 45 min Confirmed, 90 min Completed, one Cancelled and one missed reservation of 2 h each | 255 of 5880 min, 4.3 %; 2 Confirmed, 1 Completed, 2 Cancelled (1 missed) |
| Lab and study room together | 315 of 11760 min, 2.7 % |
| One day booked from 08:00 to 22:00 | 840 min, 100.0 % |
| Reservations on the day before, the first, the last and the day after | 2 counted |
| No reservations, or no rooms | 0 everywhere |
| Last day before the first day, 367 days, no dates | HTTP 400 |
| Student / not signed in | 403 / sign-in page |

**Green** (`88e44bf`). `UsageStatisticsService` counts in whole minutes and rounds only the share. On a trial copy the page showed the same figures as a separate SQL query.

## Cycle 9 — Busiest hours and error pages (CD-46)

A sign-in form that was open while the server restarted ended on a technical error page. Trying the trial copy showed this defect.

**Red** (`6f55095`). 4 of 12 tests failed. The other new test, API errors stay JSON, protects behaviour that already worked.

| Case | Expected |
|---|---|
| Two Mondays, one of the other days, two rooms: 10:00–12:00, 10:30–11:15 and 08:00–09:00, one Cancelled | Monday 60 min at 08, 90 at 10, 75 at 11, of 240 min each |
| Sunday 20:30–22:00 | 30 min at 20, 60 at 21, of 120 min each |
| Period of one Monday | the other weekdays have no opening time |
| Sign-in form with an outdated token | back to the sign-in page with an explanation |
| Request that is not allowed | HTTP 403 with a page that says where to go next |

**Green** (`033aa0d`). On a trial copy the hour figures were the same as in a separate SQL query.

## Cycle 10 — Notifications (CD-47)

**Red** (`b5bc43e`). There was no endpoint and no reminder. The eighth test, no reminder for a late booking, could only fail after the implementation.

| Case, for a reservation from 10:00 to 11:00 | Expected |
|---|---|
| An admin cancels it | Its owner sees the reason, another student sees nothing |
| The owner cancels it | No notification |
| 07:59:59 / 08:00:00 / asked again | No reminder / one reminder / no second one |
| The server was down until 10:30 | No reminder after the start; a reservation at 12:00 is still reminded of |
| Booked at 08:30 | No reminder |
| Cancelled or over after the reminder | The reminder is no longer shown |
| *Got it* by the owner / by another student | Read / HTTP 404 and still unread |

**Green** (`4be55c1`). `remind_at` holds the time at which a reminder is due and is cleared in the same transaction, so two runs cannot create two reminders.

## Cycle 11 — Past reservations (CD-52)

**Red** (`356db41`). All 5 tests failed; there was no endpoint.

| Case | Expected |
|---|---|
| Past and cancelled reservations | Listed, newest first |
| One second before the end / at the end | Not listed / listed |
| An admin cancelled it | The reason is shown |
| Another student, an admin | Only their own reservations / HTTP 403 |

**Green** (`7d4f178`).

## Cycle 12 — Closing rooms for a period (CD-49)

**Red** (`7099e26`). All 8 tests failed.

| Case | Expected |
|---|---|
| The day before, the first, the last and the day after | Bookable, closed, closed, bookable |
| All rooms in one step | No room can be booked |
| Reservations that exist already | Kept |
| Closure removed | Bookable again |
| Last day before the first, no reason, unknown room | Rejected |
| Student | HTTP 403 |

**Green** (`9d641b7`). Closing takes the same room lock as a booking, so no booking slips in at the same moment.

## Cycle 13 — Effect of closing a room (CD-48)

**Red** (`fdd85e4`). 5 of 7 tests failed. The other two, reopening and access, guard behaviour that a wrong implementation could break.

| Case | Expected |
|---|---|
| Before closing | Number of coming reservations and of students; cancelled ones do not count |
| After closing | Each student with a coming reservation is told once |
| Closing for some days | Only students of these days, with the reason |
| Reopened | The message disappears |

**Green** (`4369aee`).

## Cycle 14 — Weekly reservations (CD-50)

**Red** (`557a4f7`). All 7 tests failed.

| Case | Expected |
|---|---|
| Weeks that are taken, closed or over the daily quota | Shown with their reason before the booking |
| A week is taken between the check and the booking | Nothing is booked |
| Five weeks, or different weekdays | Rejected |
| Several students book the same series at once | Exactly one gets all weeks, the others nothing |

**Green** (`bc41c81`). The service locks the daily quotas in the order of their lock rows (bucket numbers) and then the room, so two series cannot block each other.

## Cycle 15 — Waiting list (CD-51)

**Red** (`092055a`). All 11 tests failed.

| Case | Expected |
|---|---|
| The time becomes free | All waiting students are told in the order of joining |
| Only a part becomes free | Nobody is told |
| Two cancellations at the same moment free the time together | Not missed |
| One of them books | Off the list; the message to the others is taken back and they keep waiting |
| Freed by a missed check-in, a reopened room, a removed closure | Told |
| Free time, own reservation, already waiting, time that has started | Joining is rejected with the reason |

**Green** (`7c6feaa`). Every change of a room's free times holds the room lock and then compares the list with the free times. Cancelling now locks the room before the reservation for this.

## Cycle 16 — Findings of the later reviews (CD-54)

Jalil found both bugs in the reviews of #48 and #54.

**Red** (`b0c7e45`). Both new tests failed.

| Case | Expected |
|---|---|
| Reservation from 10:00 to 10:10: check-in at 10:09:59 / 10:10:00 | Accepted / rejected, "only possible until 10:10" |
| Room closed, reopened and closed again | One message |
| The same after the student has read the message | One new message |

**Green** (`a204e58`). The end of the check-in period is calculated in one place for the rule and the page. A reservation of 15 minutes or less is not released when the student does not come: it is over before the check-in period ends.

## Cycle 17 — Admin list for a period (CD-55)

**Red** (`5b827ce`). The new test failed: the list ignored `from` and `to`.

| Case | Expected |
|---|---|
| First and last day | Reservations of both days and between them, not the day before or after |
| Only a first day / only a last day | Everything from that day / everything up to that day |
| Period and room | Only this room in the period |

**Green** (`cf69e9e`).

## Cycle 18 — Files of the campus view (CD-55)

The campus view consists of many files without a build step. A forgotten file or a missing permission would only show in the browser.

**Red** (`b86a106`). 7 of 27 tests failed. The 7 new cases for the admin pages and admin data passed from the start: they guard the protection while the list of public files grows.

| Case | Expected |
|---|---|
| Every import and every file named in `index.html` and `campus/*.js`, and in the files that these load | Exists and opens without an account; other pages open with an account |
| `/rooms.html`, `/campus/*`, `/vendor/three/*` | Public |
| Admin pages / admin data, not signed in | Sign-in page / HTTP 401 |
| The 3D library, asked for with gzip | Sent compressed |
| The 3D library again, unchanged | HTTP 304, not sent again |

**Green** (`a26d3b4`). Compression reduces the two files of the library from 736 KB to 185 KB. Before, no page file was kept by the browser, because the security default forbids it for every answer.

## Cycle 19 — Automatic completion of ended reservations (CD-42)

**Red** (`9ca4ceb`). Added `ReservationCompletionTest` with 5 tests (H1, E1, E3, E4, E8). Two failed, because ended reservations stayed Confirmed: the one that has just ended and the one from yesterday.

**Green** (`f8ddb82`). Added `ReservationCompletionService` (scheduled via `campusdesk.complete-ended.cron`, disabled with `-` in tests) to transition ended `Confirmed` reservations to `Completed`.

**After Green** (`aea46f5`). The other cases were added after the code: more tests in `ReservationCompletionTest` and regression tests in `AdminControllerTest`, `PastReservationsTest`, `ReservationCancellationControllerTest`, `BookingQuotaTest` and `UsageStatisticsTest`. Together the tests cover H1–H4 and E1–E14:

| Case | Expected |
|---|---|
| Ended Confirmed reservation (at or after end time, yesterday, closing time, after midnight) | Transitioned to Completed |
| Still running (1 s before end), tomorrow, or second of back-to-back reservations | Stays Confirmed |
| Running the job again on an already Completed reservation | Changes nothing (returns 0) |
| Cancelled or missed reservation | Stays Cancelled (missed flag kept) |
| Short reservation without check-in | Completed at end time |
| Completed reservation in admin list, past bookings, cancellation, quota, and usage | Filtered by Completed, shown in past bookings, cannot be cancelled by admin or student, does not consume daily quota, keeps booked hours in usage |

## Cycle 20 — Message for a closed room (CD-41)

**Red** (`6fca12e`). `closedRoomAndPastTimesCannotBeBooked` expects *Room is closed*, as in scenario S-3 of the SRS. It failed, because the answer was *This room is closed for booking.*

**Green** (`50f32ec`). The text in `ReservationBookingService.checkDate` is changed.

**After Green** (`c6eca06`). Five tests were added after the code. They protect the order of the checks:

| Case | Expected |
|---|---|
| Room closed and open again | Can be booked |
| Closed room that also has a closed day | *Room is closed* |
| Closed room, checked for 3 weeks | Every week shows *Room is closed*, nothing is stored |
| Closed room, time in the past | *Room is closed* |
| Closed room, 3 hours | *Maximum duration is 2 hours*, because the times are checked first |

The question before cancelling, the other part of CD-41, is only in the page (`availability.js`). It has no automated test and was tried in the browser.

## Cycle 21 — Wrong passwords of a stranger (CD-59)

Found by Ali in the review of [#71](https://github.com/AliAliyev0/campusdesk/pull/71): whoever wrote ten wrong passwords for `facilities` kept the real admin out for five minutes, even with the right password.

**Red** (`4dee012`). Four cases in `SignInPauseTest` failed, because the pause was counted only for the account:

| Case | Expected |
|---|---|
| Student page and admin panel: a stranger writes ten wrong passwords, the owner uses a browser that has signed in before | The owner gets in, the stranger has to wait also with the right password |
| The browser of the owner writes ten wrong passwords | It has to wait too |
| The mark of another account, or an invented one | Does not help |

**Green** (`f434e95`). After a successful sign-in the browser gets a signed cookie for this account (`KnownBrowsers`). Attempts from a known browser are counted on their own.

**Limit.** A browser that has never signed in to the account is still refused during the pause, and a restart of the application forgets the known browsers.

## Rules of CR-3 without a Red commit

The seats (CD-61), the accounts (CD-58), the booking period and the check for a second room (CD-62) have automated tests, but these were committed together with the code in `3cb18a4`. They are **not** counted as test-first cycles.
