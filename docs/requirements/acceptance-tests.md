# Acceptance Tests (CD-29)

Three automated scenarios for the main workflow, in `MainWorkflowAcceptanceTest`. The application runs on a real port with PostgreSQL 16. The tests only use HTTP, like a browser: each student signs in with the login form in their own session.

| ID | Given | When | Then | Requirements | Scenario |
|---|---|---|---|---|---|
| AT-1 | Study Room A is free tomorrow at 11:00 | Aylin books 11:00–12:30 | The booking is Confirmed, the slot is shown as booked and it is in her list | UR-1, UR-2, UR-4; SR-1, SR-2 | S-1, normal flow |
| AT-2 | Aylin has booked 10:00–11:00 | Mehmet asks for 10:30–11:30 | He is told "Room is already booked 10:00–11:00", he has no reservation and 11:00 stays free | UR-3; SR-6, SR-8 | S-1, flow 3a |
| AT-3 | Aylin has booked 14:00–15:00 and Mehmet was rejected for the same slot | Aylin cancels | Her reservation is Cancelled, the slot is free, and Mehmet can book it | UR-5; SR-9, SR-12 | S-2 |

They run in CI with `mvn verify`. To run only these (Docker is needed for the database):

```sh
mvn -B -ntp -Dtest=MainWorkflowAcceptanceTest test
```

## Seen failing

Checked on 2026-12-28 in isolated copies; no faulty code was committed.

| Deliberate fault | Result |
|---|---|
| Booking ignores a single overlap | AT-2 and AT-3 fail |
| Cancelling does not change the status | AT-3 fails |

## Not covered

- The page itself (`availability.js`): the tests use the same requests as the page, but do not click in a browser. The page was checked by hand in the PO reviews.
- The admin scenario S-3 (UR-6, UR-7, UR-8), which depends on CD-28.
