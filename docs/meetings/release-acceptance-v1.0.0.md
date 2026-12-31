# Release Acceptance — v1.0.0 (CD-38)

> **Carried out on 2026-12-30. All 20 steps gave the expected result.** The steps were clicked through on the screen for the Product Owner with a browser tool, on a clean copy with new demo data. The Product Owner decided on the results shown.

| Field | Content |
|---|---|
| Date | 2026-12-30, 14:52 to 14:59; step 14 ended at 15:15 |
| Participants | Ali Aliyev (Product Owner, as the client). Jalil Guliyev did not take part |
| Check by Jalil (CD-38) | A joint walkthrough did not take place. On 2026-12-31 Jalil first replayed steps 2 to 9, then checked `dev` at `1984922` independently: 16 tests passed (4 acceptance and 12 completion tests). The Product Owner accepted this in place of the walkthrough |
| Version | `dev` at `a225f54` |
| Tests | 231 automated tests pass on `a225f54` |
| Browser | Chromium 156, page size 1280 × 800 |
| Environment | Docker Compose with PostgreSQL 16, `availability-demo` profile, accounts `aylin`, `mehmet` and `facilities` |

Write *Pass*, or what was different. A difference becomes an item in Linear. A changed requirement goes through the [change log](../requirements/change-log.md).

## 1. Main scenarios

Use two browsers, or one normal and one private window, to be signed in as two people. All steps are done in the campus view. Do them between 08:00 and 20:00, because steps 13 and 14 need a time that starts soon.

| # | Do this | Expected | Result |
|---|---|---|---|
| **S-1** | **Student books a room** | | |
| 1 | As Aylin, choose tomorrow and the floor of Study Room A | Windows from 08:00 to 22:00; free ones are lit | Pass |
| 2 | Choose 11:00 and 1 hour, press *Book 11:00* | *Study Room A is yours.* The booking is in *Your bookings* | Pass |
| 3 | As Mehmet, choose the same room at 11:30 | *Taken until 12:00*; there is no button to book it | Pass. *Next free: 12:00* and *Tell me when it is free* are offered instead |
| 4 | As Aylin, book a second time tomorrow, then try a third | *You already have two bookings that day.* Nothing is stored | Pass |
| **S-2** | **Student cancels** | | |
| 5 | As Aylin, press *Cancel booking* for 11:00–12:00 | It asks first. After the second *Cancel booking* the time is free again, and the message of step 4 is gone | Pass |
| 6 | As Mehmet, book 11:00–12:00 | Confirmed | Pass |
| **S-3** | **Admin closes a room** | | |
| 7 | As the admin, open *Bookings*, choose Study Room A and with *Choose days* tomorrow | Only these reservations | Pass: three reservations, one of them cancelled |
| 8 | Cancel Mehmet's booking with the reason *Room maintenance or defect* | Cancelled; Mehmet sees in *Notifications* who cancelled it and why | Pass |
| 9 | Open *Rooms*, choose Study Room A and press *Close room* | The number of affected bookings is shown first; then the room is closed | Pass: 2 upcoming bookings of 2 students: Aylin tomorrow, and Mehmet today at 15:00, booked before step 1 for step 14 (see below) |
| 10 | As a student, choose it | It says *Closed*; there is no button to book it | Pass |
| 11 | As the admin, press *Open again* | It can be booked again | Pass |
| 12 | As a student, open `/admin.html` | No access | Pass: *This page is not available* (403) |

**Order of the session.** The booking for step 14 needs time to run out, so it was made first: at 14:52 Mehmet booked Study Room A for the same day at 15:00. It was still to come at step 9, and the number counts every upcoming booking of the room, not only those of one day. Steps 2 to 9 alone give 1 booking of 1 student.

Repeated on 2026-12-31 through the API on `a225f54` with new demo data and such a booking on the same day: three reservations at step 7, one of them cancelled; 2 bookings of 2 students at step 9.

## 2. Features added by CR-2

| # | Do this | Expected | Result |
|---|---|---|---|
| 13 | Book a time that starts within 15 minutes and press *I’m here* | The admin sees the time of the check-in in *Bookings* | Pass: 14:56 |
| 14 | Book such a time and do not check in | Released within about a minute after the check-in period ends, with *No check-in* | Pass: booking of 15:00, released at 15:15:05 with *No check-in* |
| 15 | As the admin, open *Usage* for this week | Hours and shares match the reservations | Pass: 3.5 of 294 hours, the same as the stored reservations |
| 16 | As the admin, open *Bookings*, then *Closed days*, and close all rooms for a day with a reason | Students see the reason and cannot book; students with a booking are told | Pass: *Building maintenance*; Aylin was told that her booking stays valid |
| 17 | Remove the closed day | The day can be booked again | Pass |
| 18 | As a student, set *Repeat* to 3 weeks and press *Check the weeks* | Each week is shown first; after *Book all 3 weeks* all are booked | Pass: 5, 12 and 19 January |
| 19 | As Mehmet, choose a time that Aylin has booked and press *Tell me when it is free*; as Aylin, cancel it | Mehmet is told in *Notifications* that it is free | Pass |
| 20 | Open *Your bookings*, then *Past bookings* | Past and cancelled bookings, newest first | Pass |

## 3. Decision for each requirement

The automated evidence is there already. The decision was made by the Product Owner on 2026-12-30.

| Requirement | Automated evidence | Steps | Accepted, or deferred with a reason |
|---|---|---|---|
| UR-1 See free times | AT-1 | 1 | Accepted |
| UR-2 Book | AT-1, `ConcurrentBookingTest` | 2 | Accepted |
| UR-3 Reason of a rejection | AT-2 | 3, 4 | Accepted |
| UR-4 Own reservations | AT-1 | 2 | Accepted |
| UR-5 Cancel | AT-3 | 5, 6 | Accepted |
| UR-6 Admin sees all | AT-4 | 7 | Accepted |
| UR-7 Admin cancels any | AT-4 | 8 | Accepted |
| UR-8 Close and reopen | AT-4 | 9–11 | Accepted |
| UR-9 Reason of an admin cancellation | AT-4 | 8 | Accepted |
| UR-10 Check-in | `CheckInControllerTest` | 13, 14 | Accepted |
| UR-11 Usage | Tests of CD-46 | 15 | Accepted |
| UR-12 Notifications | `NotificationControllerTest` | 8 | Accepted |
| UR-13 Informed about a closed room | `AffectedReservationsTest` | 9, 16 | Accepted |
| UR-14 Closed days | `RoomClosureTest` | 16, 17 | Accepted |
| UR-15 Weekly reservations | `WeeklyReservationTest` | 18 | Accepted |
| UR-16 Waiting list | `WaitingListTest` | 19 | Accepted |
| UR-17 Past reservations | `PastReservationsTest` | 20 | Accepted |

## 4. Before the release

| Check | State on 2026-12-31 | Done |
|---|---|---|
| Speed (NFR-1, NFR-2) | Met on `a225f54`: worst p95 185 ms and 299 ms | ☑ |
| Integrity, rule coverage (NFR-3, NFR-5) | Met: 1 of 100, 100 % of the rule lines | ☑ |
| Passwords (NFR-7) | Met on `a225f54`: none in the database or the logs | ☑ |
| Usability with 3 people (NFR-4, CD-36) | Partly met: 1 of 3 timed users, about 1 min 30 s. Closed by the Product Owner as a known limitation, no time for two more before the delivery | ☑ |
| Setup by a new person (NFR-6, CD-34) | Deferred: no first-time user was available. Timed by a script: open in 1 min 2 s, first booking in 1 min 50 s | ☑ |
| Question before cancelling on the plain pages, message for a closed room (CD-41) | Deferred: not finished in time. The campus view asks before cancelling | ☑ |
| Status *Completed* after the end (CD-42, SR-17) | Merged in #63. In the running application an ended reservation became Completed within about a minute | ☑ |
| Sections 1 to 3 filled in, reviewed by Jalil | Approved in #65 | ☑ |

An open item is either finished, or deferred with a reason in section 3, in the release notes and in the final report.

## 5. Release steps (CD-39)

1. The version in `pom.xml` is `1.0.0`. Finish the [release notes](../releases/v1.0.0.md).
2. Open a pull request from `dev` to `main`, get an approval and merge it without squashing.
3. Wait for the green CI run of this merge commit on `main`.
4. Set the tag `v1.0.0` on exactly this commit and publish the GitHub release with the notes.
5. Write the commit, the CI run and the image into the release notes and the [evidence index](../evidence-index.md).
