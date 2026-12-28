# Release Acceptance — v1.0.0 (CD-38)

> **Not carried out yet.** The steps are prepared. The empty columns are filled in while the Product Owner goes through the release.

| Field | Content |
|---|---|
| Date | |
| Participants | Ali Aliyev (Product Owner, as the client), Jalil Guliyev (developer) |
| Version | `dev` at `a143637` or later. Write down the commit that was checked: |
| Environment | Docker Compose with PostgreSQL 16, `availability-demo` profile, accounts `aylin`, `mehmet` and `facilities` |

Write *Pass*, or what was different. A difference becomes an item in Linear. A changed requirement goes through the [change log](../requirements/change-log.md).

## 1. Main scenarios

Use two browsers, or one normal and one private window, to be signed in as two people.

| # | Do this | Expected | Result |
|---|---|---|---|
| **S-1** | **Student books a room** | | |
| 1 | As Aylin, choose tomorrow and Study Room A | The day from 08:00 to 22:00, free times lit | |
| 2 | Book 11:00–12:00 | Confirmed; the time shows as yours and is in *Your bookings* | |
| 3 | As Mehmet, choose the same room at 11:30 | Taken; it cannot be booked | |
| 4 | As Aylin, book a second time tomorrow, then try a third | The third is rejected: 2 per day | |
| **S-2** | **Student cancels** | | |
| 5 | As Aylin, cancel 11:00–12:00 | Cancelled; the time is free again. The question before cancelling is missing (CD-41) | |
| 6 | As Mehmet, book 11:00–12:00 | Confirmed | |
| **S-3** | **Admin closes a room** | | |
| 7 | As the admin, filter the reservations by Study Room A and tomorrow | Only these reservations | |
| 8 | Cancel Mehmet's booking with the reason *Room maintenance or defect* | Cancelled; Mehmet sees who cancelled it and why | |
| 9 | Close Study Room A | The number of affected bookings is shown first; then the room is closed | |
| 10 | As a student, try to book it | Not possible | |
| 11 | Reopen it | It can be booked again | |
| 12 | As a student, open `/admin.html` | No access | |

## 2. Features added by CR-2

| # | Do this | Expected | Result |
|---|---|---|---|
| 13 | Book a time that starts within 15 minutes and press *I'm here* | The admin sees the time of the check-in | |
| 14 | Book such a time and do not check in | Released within about a minute after the check-in period ends, with *No check-in* | |
| 15 | As the admin, open *Usage* for this week | Hours and shares match the reservations | |
| 16 | As the admin, close all rooms for a day with a reason | Students see the reason and cannot book; students with a booking are told | |
| 17 | Remove the closed day | The day can be booked again | |
| 18 | As a student, book the same time for 3 weeks | Each week is shown first; then all are booked | |
| 19 | As Mehmet, wait for a time that Aylin has booked; as Aylin, cancel it | Mehmet is told that it is free | |
| 20 | Open *Past bookings* | Past and cancelled bookings, newest first | |

## 3. Decision for each requirement

The automated evidence is there already. The decision is made by the Product Owner.

| Requirement | Automated evidence | Steps | Accepted, or deferred with a reason |
|---|---|---|---|
| UR-1 See free times | AT-1 | 1 | |
| UR-2 Book | AT-1, `ConcurrentBookingTest` | 2 | |
| UR-3 Reason of a rejection | AT-2 | 3, 4 | |
| UR-4 Own reservations | AT-1 | 2 | |
| UR-5 Cancel | AT-3 | 5, 6 | |
| UR-6 Admin sees all | AT-4 | 7 | |
| UR-7 Admin cancels any | AT-4 | 8 | |
| UR-8 Close and reopen | AT-4 | 9–11 | |
| UR-9 Reason of an admin cancellation | AT-4 | 8 | |
| UR-10 Check-in | `CheckInControllerTest` | 13, 14 | |
| UR-11 Usage | Tests of CD-46 | 15 | |
| UR-12 Notifications | `NotificationControllerTest` | 8 | |
| UR-13 Informed about a closed room | `AffectedReservationsTest` | 9, 16 | |
| UR-14 Closed days | `RoomClosureTest` | 16, 17 | |
| UR-15 Weekly reservations | `WeeklyReservationTest` | 18 | |
| UR-16 Waiting list | `WaitingListTest` | 19 | |
| UR-17 Past reservations | `PastReservationsTest` | 20 | |

## 4. Before the release

| Check | State on 2026-12-28 | Done |
|---|---|---|
| Speed (NFR-1, NFR-2) | Met on `a143637`: worst p95 131 ms and 153 ms | ☑ |
| Integrity, rule coverage (NFR-3, NFR-5) | Met: 1 of 100, 100 % of the rule lines | ☑ |
| Passwords (NFR-7) | Met on `a143637`: none in the database or the logs | ☑ |
| Usability with 3 people (NFR-4, CD-36) | Open | ☐ |
| Setup by a new person (NFR-6, CD-34) | Open; needs the setup guide (CD-33) | ☐ |
| Question before cancelling, wording for a closed room (CD-41) | Open | ☐ |
| Status *Completed* after the end (CD-42, SR-17) | Open | ☐ |
| Sections 1 to 3 filled in, reviewed by Jalil | Open | ☐ |

An open item is either finished, or deferred with a reason in section 3, in the release notes and in the final report.

## 5. Release steps (CD-39)

1. Set the version in `pom.xml` to `1.0.0` and finish the [release notes](../releases/v1.0.0.md).
2. Open a pull request from `dev` to `main`, get an approval and merge it without squashing.
3. Wait for the green CI run of this merge commit on `main`.
4. Set the tag `v1.0.0` on exactly this commit and publish the GitHub release with the notes.
5. Write the commit, the CI run and the image into the release notes and the [evidence index](../evidence-index.md).
