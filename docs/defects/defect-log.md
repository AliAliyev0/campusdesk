# Defect Log

Four defects are analysed. Section 5 lists the findings of PO review #2, section 6 those before v1.1.0.

**Severity:** High = a business rule or a release can be wrong without anyone noticing; Medium = wrong behaviour with a workaround; Low = cosmetic.

| ID | Defect | Found | Severity | Class | Status |
|---|---|---|---|---|---|
| D-1 | Booking service accepts invalid durations | 2026-12-13, code review | High | Missing integration of a rule | Fixed in PR #14 |
| D-2 | Image is published before its health check | 2026-12-19, code review | High | Wrong order in the pipeline | Fixed in PR #19 before merge |
| D-3 | Load test reports FAIL but exits with 0 | 2026-12-19, code review | Medium | Missing error signalling | Fixed in PR #20 before merge |
| D-4 | Wrong passwords of a stranger keep the real admin out | 2027-01-01, code review | High | Protection that can be misused | Fixed in PR #71 before merge |

## 1. D-1 Booking service accepts invalid durations

| | |
|---|---|
| Symptom | `ReservationBookingService.reserve()` stored reservations that end before they start, have no length, or last longer than 2 hours (SR-3, SR-4) |
| Discovery | Jalil, in the review of PR #13, shortly after the rule was written |
| Root cause | `DurationRule` was developed and tested on its own (CD-11). The booking service was developed in parallel (CD-10). No item and no test covered the connection, so nobody called the rule |
| Why the tests missed it | The five tests of the rule passed, because the rule itself was right. No test sent an invalid duration through the service |
| Fix | `dd8eab3`: `reserve()` calls the rule before the overlap check |
| Regression evidence | Four cases in `ReservationBookingServiceTest`. On `f75a62c`, before the fix, 3 of 16 tests failed in CI; on `dd8eab3` all 40 passed. They run in CI on every push |

## 2. D-2 Image is published before its health check

| | |
|---|---|
| Symptom | In the CI job `deploy-test`, the image was pushed to the registry first, and only then deployed and checked. A version that does not start would have been published under the `dev` tag |
| Discovery | Jalil, in the review of PR #19. No broken image was published, because the PR was not merged yet |
| Root cause | The steps were written in the order build, push, deploy. The push was seen as part of building, not as a release step that needs a passed check |
| Why the tests missed it | Every image so far was healthy, and with a healthy image both orders give the same result |
| Fix | `35bf2a1`: deploy and health check first, then push. A failed step stops the job, so the push is skipped |
| Regression evidence | The step order is visible in every run, for example [the run on `0b4ac66`](https://github.com/AliAliyev0/campusdesk/actions/runs/52129808755): step 4 health check, step 5 push. A failing version is exercised in the rollback rehearsal (CD-35) |

## 3. D-3 Load test reports FAIL but exits with 0

| | |
|---|---|
| Symptom | `scripts/nfr/availability_load.py` printed `NFR-1 FAIL` and still ended with exit code 0, so a script or a pipeline would take it as passed |
| Discovery | Jalil, in the review of PR #20 |
| Root cause | The result was only printed. The script was written for a person reading the output, not for automated use |
| Why the tests missed it | It had only been run against a working system, where 0 is the right exit code |
| Fix | `5d8fc07`: exit code 1 when the target is missed or a request fails, 2 when the test cannot run |
| Regression evidence | Repeated on 2026-12-28 against a stub server that answers half of the requests with HTTP 500. Version before the fix (`47cd640`): `errors=25`, `NFR-1 FAIL`, exit code **0**. Current version: same output, exit code **1** |

## 4. Lesson and change

The first three defects have the same pattern: **the part was checked only where it works, and nobody had seen the check fail.** A tested rule was never called, a health check came too late to stop anything, and a failed measurement looked like a success. Reviews found all three; no automated test did.

**Policy change:** the Definition of Done gets a new point 7 (`docs/process/kanban-policy.md`): a new check, test script or pipeline gate must have been seen failing once, and the PR says how.

It is already applied to the coverage limit (CD-30, PR #36), which was run with one test class only and failed at 18 %, and to the booking load test (CD-36), which exits with 1 on rejected bookings.

## 5. Findings of PO review #2

Found in PO review #2 on 2026-12-19 (`docs/meetings/2026-12-19-po-review-2.md`). None blocks the intended use. The campus view (CD-55) asks before cancelling, and since CD-41 the plain pages (`/rooms.html`) ask too. All five findings are fixed. F-3 is solved: since CD-43 the plain pages show a closed room as *Closed*, and so does the campus view.

| Finding | Defect | Severity | Item |
|---|---|---|---|
| F-1 | *Cancel booking* cancels without asking for confirmation | Medium | CD-41 (fixed: `be5ce82`, `d5abb47`) |
| F-2 | Reservations stay Confirmed after their end time | Medium | CD-42 (fixed: `f8ddb82`, `aea46f5`) |
| F-3 | Slots of a closed room are shown as "Free" | Low | Solved by CD-43 |
| F-4 | Closed-room message differs from the SRS | Low | CD-41 (fixed: `50f32ec`) |
| F-5 | Old error message stays after a cancellation | Low | Solved by the redesign: the message is replaced (checked 2026-12-29) |

## 6. Before v1.1.0

### D-4 Wrong passwords of a stranger keep the real admin out

| | |
|---|---|
| Symptom | After ten wrong passwords for `facilities`, the admin was refused for five minutes, also with the right password. The username is known, so anybody could repeat this |
| Discovery | Ali, in the review of PR #71 |
| Root cause | The wrong passwords were counted for the account only. The system could not tell the owner from a stranger |
| Why the tests missed it | The test checked that the right password has to wait, because this was the rule as written. Nobody asked who can cause the pause |
| Fix | `f434e95`: a browser that has signed in to this account before is counted on its own |
| Regression evidence | `SignInPauseTest`: on `4dee012`, before the fix, 4 of 4 tests failed; on `f434e95` all 342 tests pass |
| Remaining limit | A browser that has never signed in to the account is still refused during the pause |

### Findings of the full check by Jalil (CD-62 and others), 2027-01-01

| Finding | Severity | Status |
|---|---|---|
| Rooms could be booked for any year, and a date far in the future caused a server error | Medium | Fixed: at most 60 days ahead (SR-30) |
| One student could hold two rooms at the same time | Medium | Fixed (SR-31) |
| Passwords could be tried without limit | High | Fixed: pause after 10 (SR-35) |
| Other sign-ins stayed open after a change of the password | High | Fixed (SR-35) |
| The search for students did not find Turkish names typed with İ or I | Low | Fixed |
| A button ran out of its card at some window widths | Low | Fixed |
| A page stayed with an error when the sign-in had expired | Low | Fixed: it opens the sign-in page |
