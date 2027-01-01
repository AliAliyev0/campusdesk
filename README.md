# CampusDesk — Study Room & Laboratory Reservation
> For local setup, demo data, and troubleshooting instructions, see [INSTALL.md](INSTALL.md).

Software Engineering semester project (Topic 1). Students check room/lab availability, reserve a time slot, cancel; an administrator sees all reservations and can cancel or close a room.

## Team
| Member | Role |
|---|---|
| Jalil Guliyev (@JalilG0) | Full-stack developer |
| Ali Aliyev (@AliAliyev0) | Product Owner, QA, DevOps |
| Tahircan Sert (@tahircnsrt) | Backend developer |
| Furkan Metin (@devopfurkan1) | Frontend developer |

Method: **Kanban** (see [docs/process/kanban-policy.md](docs/process/kanban-policy.md)).
Work management: Linear. Releases: **v1.0.0** on 2026-12-31, **v1.1.0** on 2027-01-01 ([release notes](docs/releases/v1.1.0.md)). Report: [docs/reports/final-report.md](docs/reports/final-report.md).

## Planned stack
Java 21 · Spring Boot · PostgreSQL · JUnit 5 · Maven · Docker Compose · GitHub Actions

## Local setup

Install Java 21 and Maven, or use Docker with Compose to start both services.

```sh
mvn verify
```

The smoke test exercises the Actuator endpoint with an in-memory test database.
For an end-to-end check with PostgreSQL, start Compose and wait for the app to finish starting.
On startup, Flyway applies the database migrations in `src/main/resources/db/migration`.

```sh
docker compose up --build -d
curl --fail --retry 20 --retry-delay 2 --retry-all-errors http://localhost:8080/actuator/health
docker compose down
```

The health request returns `{"status":"UP"}` when the application and its database are ready.
Compose publishes the app on loopback only. Set `APP_PORT` if port 8080 is occupied.
The bundled database settings are for local development. Override `POSTGRES_DB`,
`POSTGRES_USER`, and `POSTGRES_PASSWORD` in an untracked `.env` when needed.
Compose retains the database volume when the services stop.

## Try room availability

Start a local demo with sample rooms and reservations:

```sh
SPRING_PROFILES_ACTIVE=availability-demo docker compose up --build -d
```

Open [CampusDesk](http://localhost:8080). Choose a day and a length, then click a time under a room
and confirm it. Light blue times are free, crossed-out times are taken, dark blue times are your own bookings. Every page
needs JavaScript.

The *Computer Lab* (12 seats) and *Study Room B* (4 seats) are booked by seat: the time shows how many seats are free, and
the next step is a plan on which the student picks one. Several students can book the same time, each on their own seat.
*Study Room A* has one table, so a booking takes the whole room. The number of seats is in the column `rooms.seats`; 0
means that the room is booked as a whole.

Every page and the room data need an account, so CampusDesk opens with the sign-in page. The demo accounts are below.

The pages are in English and Turkish. The button **Türkçe** / **English** in the header and on the sign-in page changes the
language, and the browser remembers it. English is the text in the code, `static/language.js` holds the Turkish for it.
Notes and reasons that people write are shown as they are.

The sun or moon button next to it switches between the light and the dark theme. Until someone chooses, the pages follow
the setting of the device.

Only confirmed reservations fill a time slot. The demo profile creates sample data when the room table is
empty and keeps the data in the local database volume.

The start page uses `GET /api/rooms` and `GET /api/rooms/{id}/availability?date=YYYY-MM-DD`.
The API returns a room's closure status alongside its schedule.

## Accounts

Nobody registers. The university gives every student a student number, an e-mail address and a temporary password:

1. The facilities office opens **Students** in the admin panel (`/admin`) and creates the account, alone or from a list of up to 100 lines
   (`number, name, e-mail`). The temporary password is shown once.
2. The student signs in with the student number and the temporary password, and must choose a password before any other
   page or function opens.
3. From then on, the student signs in with the student number and that password. **My account** shows the university
   details, an optional phone number and the link to change the password.

If a student forgets the password, the office issues a new temporary one with **New password**. The student signs in with
it and chooses a password again; reservations and details are kept. The office can also deactivate a student who left.
Both sign the student out at once. A student who changes the password stays signed in there and is signed out everywhere
else. After 10 wrong passwords in a row, that username cannot sign in for 5 minutes. A browser that has signed in to the account before is counted on its own, so a stranger cannot keep its owner out. Passwords are stored only as BCrypt hashes in the table `accounts`. No e-mail is sent, so the
office hands over the temporary passwords itself.

| Setting | Meaning |
|---|---|
| `CAMPUSDESK_ADMIN_PASSWORD` | Password of the office account `facilities`. Without it, that account exists only in the demo profile |
| `CAMPUSDESK_UNIVERSITY_EMAIL_DOMAIN` | For example `university.edu.tr`: only addresses of that university and its subdomains are accepted. Without it, any address that ends like one of a university |

## Try booking as a student

With the same demo profile running, sign in with the student number `20270001` and password
`campusdesk-demo`. This synthetic student, Aylin Demir, is created only by the demo profile and is stored like any other
account, so use a separate database for real students. More students can be added in the admin panel.
Choose a day and a length, click a free time and press **Book**. Your booking then appears in dark blue
and under **My bookings**. A rejected booking displays the rule that prevented it.

Rooms can be booked up to 60 days ahead (`BookingPeriodRule`), and a student cannot hold two rooms at the same time.

The page sends `POST /api/reservations` with `roomId`, `date`, `start`, `end` and, in a room with seats, `seat`
using the student session and the CSRF token from `GET /api/session`. The page and
server use the same campus time zone. Compose defaults to `Europe/Istanbul`.
Set `CAMPUSDESK_TIME_ZONE` to use a different IANA time zone in Compose.

## Cancel and rebook

Sign in as a student to see your own reservations. A confirmed reservation can
be cancelled until one hour before its start, inclusive. **Cancel booking** first asks:
**Yes, cancel it** cancels, **Keep booking** changes nothing. The cancelled entry
moves to *Past and cancelled*, and another student can book the interval. A reservation that an admin cancelled is listed
there too, with the reason, and the student gets a notification.

**My bookings** (`/history.html`) lists the coming reservations, the waiting list, and the past and cancelled
reservations, newest first. The last list uses `GET /api/reservations/past`.

The page uses `GET /api/reservations/mine` and
`POST /api/reservations/{id}/cancel` with the existing session and CSRF token.

## Book the same time every week

Choose *Every week* for 2, 3 or 4 weeks under *Repeat* and press **Check the … weeks**. CampusDesk lists each week and
says why one is not possible. After your confirmation it books all possible weeks in one step, or none if one of them was
taken in the meantime. Every booking rule applies to each week, and each day can be cancelled on its own.
The page uses `POST /api/reservations/weekly/check` and `POST /api/reservations/weekly`.

## Wait for a taken time

Click a crossed-out time and press **Tell me when it is free**. As soon as the whole time is free, in a room with
seats on any one seat, all waiting students get a notification in the order of joining, and the first to book gets it.
The message is taken back when the time is taken again. *Waiting list* on **My bookings** shows your entries and lets you leave.
The page uses `GET` and `POST /api/waiting` and `DELETE /api/waiting/{id}`.

## Check in

From 15 minutes before until 15 minutes after the start, but not after the end, **My bookings** offers **I’m here**.
If nobody checks in, the reservation is cancelled with the reason *No check-in* and the room can be booked again.
The admin sees the time of each check-in in the reservation list, which updates every 15 seconds.

The page uses `POST /api/reservations/{id}/check-in`. The server looks for missed reservations once a minute.
It leaves reservations alone that have already ended, for example while the application was not running.
Restart or deploy the application outside opening hours: a student cannot check in while it is down.

## Notifications

A student sees unread notifications at the top of **Book a room** and **My bookings** until they choose **Got it**:

- An admin cancelled a reservation, with the reason.
- A room with your coming reservation is closed. The reservation is kept.
- A time you wait for is free.
- A reservation starts in 2 hours. There is no reminder for a reservation made less than 2 hours before the start.

An open page looks for new notifications every 30 seconds. CampusDesk sends no e-mail, so a student who does not open the
page does not see them. The server creates reminders once a minute and makes up for those that were due while it was down.
The page uses `GET /api/notifications` and `POST /api/notifications/{id}/read`.

## Manage reservations and rooms as admin

The admin panel is separate from the student site. Open http://localhost:8080/admin and sign in as `facilities` with the
same demo password. Student accounts do not work there, and the office account does not work on the student site. Both can
be signed in at the same time in one browser; signing out of one keeps the other.

| Page | What it is for |
|---|---|
| **Overview** (`/admin`) | Today's figures and reservations, and how full each room is now |
| **Reservations** | Reservations from today on, before today or all, filtered by room, date and status; cancels any confirmed one without a deadline |
| **Rooms** | Closes or reopens a room, and closes rooms for certain days |
| **Students** | Creates accounts, gives new temporary passwords, closes accounts |
| **Usage** | How much the rooms are used |

A closed room accepts no new bookings; existing reservations are kept. Before a room is closed, the page shows how many
coming reservations and students are affected (`GET /api/admin/affected?roomId=&from=&to=`). After the confirmation these
students are told.

**Closed days** closes one or all rooms from a first to a last day, for example for holidays, with a reason that
students see. **Remove** ends it. It uses `GET` and `POST /api/admin/closures` and `DELETE /api/admin/closures/{id}`.

Cancelling needs a reason, which the student sees: room maintenance or defect, exam or event,
reservation breaks the rules, or other with a note of up to 200 characters. The page sends
`{"reason": "Maintenance"}` (or `Event`, `RuleViolation`, `Other` with `"note"`) to
`POST /api/admin/reservations/{id}/cancel`; without a valid reason the answer is HTTP 422.

The page uses `GET /api/admin/reservations?roomId=&date=&from=&to=&status=`,
`POST /api/admin/rooms/{id}/close` and `POST /api/admin/rooms/{id}/reopen`.
Without an admin sign-in, `/api/admin` answers with HTTP 401, also for signed-in students.

## See how much the rooms are used

In the admin panel, open **Usage** (`/admin/usage.html`) and choose this week, this month or any period of up to 366 days.

- **Booked** is the time of Confirmed and Completed reservations from the first to the last day. Cancelled ones do not count.
- **Share** is the booked time divided by the opening hours (14 hours for each day of the period), rounded to one decimal.
  Days on which a room was closed are not deducted.
- **Cancelled** includes reservations without a check-in, which are also shown separately.
- **Busiest hours** shows for each weekday and hour which share of all rooms' time is booked. The same weekday of all weeks
  in the period is added up.

All figures are calculated from the stored reservations. The page uses `GET /api/admin/usage?from=&to=`.

## Continuous integration
GitHub Actions (`.github/workflows/ci.yml`) runs `mvn verify` on Java 21 for every push and for every pull request to `dev` or `main`. The JUnit report is published as the **Test report** check and uploaded as the `surefire-reports` artifact, also when tests fail. The `build` check is required on `dev` and `main`, so a failing test blocks the merge.

### Test coverage
`mvn verify` also measures coverage with JaCoCo and **fails when less than 80 % of the business rule lines are covered** (NFR-5). The job summary of the `build` check shows the figures, and the full HTML report is the `coverage-report` artifact (locally: `target/site/jacoco/index.html`).

| | Classes |
|---|---|
| In the 80 % limit | Everything in `reservation.rules`, plus `ReservationBookingService`, `ReservationCancellationService`, `CheckInService`, `NotificationService`, `WaitingListService`, `ReservationCompletionService`, `RoomClosureService`, `ClosingEffectService`, `UsageStatisticsService` and `ReservationStatus`, which apply the rules and the status transitions |
| Reported, but not in the limit | Controllers, security configuration, availability view, demo data, JPA entities and repositories: they hold no business rules and are covered by API and integration tests |

The overlap condition (SR-6) is a database query in `ReservationRepository`, so JaCoCo cannot measure it. It is covered by the overlap cases in `ReservationBookingServiceTest` and by the PostgreSQL integration tests.

## Versioned image and test deployment
After `build` is green, the CI job `deploy-test` builds a Docker image tagged with the commit SHA (`campusdesk:<sha>`), deploys it to a separate test environment (Compose project `campusdesk-test`, port 8081) and fails unless `/actuator/health` reports `UP`. On pushes to `dev` and `main`, only after this health check passes, the image is pushed to GHCR as `ghcr.io/alialiyev0/campusdesk:<sha>` and `:<branch>`.

Deploy a version locally the same way:

```sh
scripts/deploy-test.sh ghcr.io/alialiyev0/campusdesk:<sha>   # or a local tag, e.g. campusdesk:local
docker compose -p campusdesk-test down                       # stop the test environment
```

When the health check fails, the script exits with an error and prints the command that restores the last healthy version. Backup, rollback and the rules for database migrations: `docs/process/rollback.md`.

## Third-party files
The files are part of the repository, so CampusDesk loads nothing from other servers.

| File | Version | Licence |
|---|---|---|
| Instrument Sans in `src/main/resources/static/fonts/` | – | SIL Open Font License 1.1, see `OFL.txt` in the same folder |

The pages have no build step. `PageFilesTest` follows their imports and links and fails when a file is missing or not public.

## Repository layout
| Path | Content |
|---|---|
| `docs/requirements/` | SRS, requirement change log |
| `docs/diagrams/` | Use case, class, sequence, state diagrams |
| `docs/process/` | Kanban policy, Definition of Done, flow metrics, improvements |
| `docs/tdd/` | Red–Green–Refactor evidence |
| `docs/meetings/` | Client and team meeting notes |
| `docs/defects/` | Defect log |

## Git workflow
- `main` = release, `dev` = integration. No direct pushes.
- One short-lived branch per Linear issue, created from `dev` (e.g. `cd-12-overlap-rule`).
- Issue ID in branch name, commits and PR title (`CD-12: ...`).
- Every PR is reviewed by another member and CI must be green before merge.
- TDD: Red, Green and Refactor are separate commits; keep Red revisions (do not squash them away).
