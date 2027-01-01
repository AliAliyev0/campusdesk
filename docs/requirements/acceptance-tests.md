# Acceptance Tests (CD-29, CD-28, CD-44, CD-63)

Four automated scenarios for the main workflow, in `MainWorkflowAcceptanceTest`. The application runs on a real port with PostgreSQL 16. The tests only use HTTP, like a browser: each user signs in with the login form in their own session, students with the student number and the admin on the separate page of the admin panel. Updated for v1.1.0 (CR-3).

| ID | Given | When | Then | Requirements | Scenario |
|---|---|---|---|---|---|
| AT-1 | Study Room A is free tomorrow at 11:00 | Aylin books 11:00–12:30 | The booking is Confirmed, the slot is shown as booked and it is in her list | UR-1, UR-2, UR-4; SR-1, SR-2 | S-1, normal flow |
| AT-2 | Aylin has booked 10:00–11:00 | Mehmet asks for 10:30–11:30 | He is told "Room is already booked 10:00–11:00", he has no reservation and 11:00 stays free | UR-3; SR-6, SR-8 | S-1, flow 3a |
| AT-3 | Aylin has booked 14:00–15:00 and Mehmet was rejected for the same slot | Aylin cancels | Her reservation is Cancelled, the slot is free, and Mehmet can book it | UR-5; SR-9, SR-12 | S-2 |
| AT-4 | Computer Lab has two Confirmed bookings tomorrow on seat 1 at different times, Study Room A has one | The admin filters by the lab, cancels both bookings for maintenance, closes the lab and later reopens it | Only the two lab bookings are listed; a student gets 401 on the admin list, because a student is not signed in to the admin panel; the student sees the reason of the cancellation; no booking is accepted while the lab is closed; one is accepted after reopening | UR-6, UR-7, UR-8; SR-11, SR-13, SR-14, SR-15, SR-20 | S-3 |

They run in CI with `mvn verify`. To run only these (Docker is needed for the database):

```sh
mvn -B -ntp -Dtest=MainWorkflowAcceptanceTest test
```

## New in v1.1.0: automated checks of scenario S-4

S-4 (first sign-in and a seat) is covered by tests of the single steps, not by one test through the whole path. The whole path was tried by hand in the browser on 2027-01-01.

| Given | When | Then | Requirements | Test |
|---|---|---|---|---|
| A new student number | The office creates the account | The temporary password is shown once, and only its hash is stored | UR-19; SR-32, SR-33 | `StudentAccountTest.theOfficeCreatesAnAccountWithATemporaryPassword` |
| A student with a temporary password | The student opens any page | Only the page for choosing a password opens | UR-20; SR-33 | `StudentAccountTest.aTemporaryPasswordOpensOnlyThePasswordPage` |
| The same student | A new password is chosen | Only the new password works | UR-20; SR-33 | `StudentAccountTest.afterTheChangeOnlyTheNewPasswordWorks` |
| A student with reservations forgot the password | The office gives a new one | Reservations and details are still there | UR-20; SR-34 | `StudentAccountTest.aStudentWithAForgottenPasswordKeepsReservationsAndDetails` |
| A room with seats | Two students book the same time on different seats | Both are Confirmed | UR-18; SR-29 | `SeatBookingTest.twoStudentsBookDifferentSeatsAtTheSameTime` |
| A room with seats | 8 students ask for the same seat at the same moment | Exactly one reservation is Confirmed | SR-7, NFR-3 | `SeatBookingTest.simultaneousRequestsGiveEachSeatToOneStudent` |
| 10 wrong passwords for an account | The owner signs in with the right one in a known browser | The owner gets in, the stranger has to wait | SR-35 | `SignInPauseTest.aStrangerDoesNotKeepTheOwnerOut` |
| A signed-in student | The student opens the admin panel | The panel asks for its own sign-in | UR-21; SR-36 | `AdminPanelSignInTest.aSignedInStudentIsAStrangerToThePanel` |

## Seen failing

Checked on 2026-12-28 in isolated copies; no faulty code was committed.

| Deliberate fault | Result |
|---|---|
| Booking ignores a single overlap | AT-2 and AT-3 fail |
| Cancelling does not change the status | AT-3 fails |

AT-4 was written before the admin view (CD-28) and failed until it existed.

## Not covered

- The pages themselves (`static/*.js` and `static/admin/*.js`): the tests use the same requests as the pages, but do not click in a browser. The pages of v1.1.0 were tried by hand on 2027-01-01. `PageFilesTest` checks that every file a page names exists, opens as intended and that no page is forgotten.
