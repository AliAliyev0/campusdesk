# Final Report — CampusDesk

**Study room and laboratory reservation for a university**

| | |
|---|---|
| Course | Software Engineering, semester project, Topic 1: Study Room and Laboratory Reservation |
| Team | Jalil Guliyev, Ali Aliyev, Tahircan Sert, Furkan Metin |
| Method | Kanban |
| Version described | 1.1.0, 2027-01-01 (application code: `844826f` on `main`) |
| Earlier release | [v1.0.0](https://github.com/AliAliyev0/campusdesk/releases/tag/v1.0.0), 2026-12-31 |
| Repository | https://github.com/AliAliyev0/campusdesk |
| Board | https://linear.app/campusdesk |
| Evidence | [evidence-index.md](../evidence-index.md) |

## 1. Summary

CampusDesk shows students which study rooms and laboratory seats are free and lets them book, check in and cancel. The facilities office manages rooms, reservations and student accounts in its own panel. The server checks every booking rule, and database locks prevent double bookings when many students click at the same moment.

The four planned capabilities work: availability, reservation, cancellation and the admin view. Three requirement changes added to them during the project.

| Result | Value | Where to check |
|---|---|---|
| Automated tests | 342, all pass | [CI run 53188950842](https://github.com/AliAliyev0/campusdesk/actions/runs/53188950842) |
| Coverage of the business rules | 99.6 % of lines (limit in CI: 80 %) | Section 6 |
| Simultaneous requests for one time | 100 requests, exactly 1 reservation, 10 of 10 rounds | `ConcurrentBookingTest` |
| Test-first cycles | 23 with separate Red and Green commits, at least one by each member | [cycles.md](../tdd/cycles.md) |
| Requirements | 22 user, 39 system, 7 measurable quality requirements | [SRS v1.3](../requirements/srs.md) |
| Requirement changes | 3, each with impact and approval | [change-log.md](../requirements/change-log.md) |
| Work items | 63 on the board: 60 done, 1 in progress (CD-40, because of the demo rehearsal), 2 cancelled | Appendix B |
| Pull requests | 72: 71 merged, 48 of them with the approval of another member | Appendix A |
| CI runs | 325: 260 green, 8 failed on purpose, 57 cancelled by a newer push | Section 7 |

**What is not finished.** The usability target was timed with one user instead of three, no first-time user has followed the setup guide, and the demo rehearsal is not recorded. Section 10 lists all limits.

![The booking page: one card for each room, each time shows how many seats are free](images/book.png)

*Figure 1. Booking page of version 1.1.0. All names and data in the pictures are invented.*

## 2. Project profile

### 2.1 Client and problem

The client role is the facilities office of a university, for example of its library or a laboratory building. There is no external client: the team plays this role, and Ali decides as the Product Owner. Each decision is written down with date and reason ([SRS](../requirements/srs.md), sections 1.5 and 8).

Before CampusDesk, students walk to a room to find out whether it is free, two groups may expect the same room, and booked rooms stay empty when nobody comes.

### 2.2 Stakeholders

| Stakeholder | Uses the system | Main interest |
|---|---|---|
| Student | Yes | Find a free room quickly, understand a rejection, cancel when plans change |
| Facilities office | Yes, admin panel | See all reservations, close rooms, know how much rooms are used |
| Cleaning and security staff | **No, but affected** | Know when a room is in use; they get this information from the office |
| Product Owner | For reviews | Keep the product within the course scope and the client's needs |

The full analysis with conflicts and decision rights is in [stakeholder-analysis.md](../requirements/stakeholder-analysis.md).

### 2.3 How we found the requirements

| Technique | What we did | Result |
|---|---|---|
| Document analysis | Read the topic of the course: client, core scope, key rules, change challenge | Four core capabilities and the first rules |
| Stakeholder and scenario analysis | Goals, conflicts and decision rights of four roles; scenarios with normal and failure paths | UR-1 to UR-8, scenarios S-1 to S-3 |
| Reviews of the working product | Product Owner reviews on [2026-12-19](../meetings/2026-12-19-po-review-2.md) and [2026-12-30](../meetings/release-acceptance-v1.0.0.md); trial of v1.0.0 by Jalil as student and as office | Five findings (F-1 to F-5), CR-2, CR-3 |

**Limit.** We did not interview a person outside the team. The planned client interview (CD-3) was cancelled on the first day, when the team took over the client role. Requirements were reviewed by team members in pull requests, not by an independent reader.

### 2.4 Feasibility

| Question | At the start, 2026-12-13 | At the end |
|---|---|---|
| Time | 2.5 weeks over the holidays; highest risk of the project (score 9 of 9) | v1.0.0 released on the target date, v1.1.0 one day later |
| Technology | Spring Boot, PostgreSQL and Docker not yet tried together | Runs with one command; 13 database migrations |
| People | Two members, one of them with most of the coding | Two more members joined on 2026-12-27; each delivered own items |
| Double bookings | Could happen | Excluded by locks, shown by tests on PostgreSQL |

## 3. Product

### 3.1 Scope

| Capability | Version | Requirement | Work item |
|---|---|---|---|
| **See free times** of a room on a day | 1.0.0 | UR-1 | CD-13 |
| **Book** with all rules checked and a clear reason on rejection | 1.0.0 | UR-2, UR-3 | CD-16, CD-17, CD-23 |
| **Cancel**; the time can be booked again | 1.0.0 | UR-5 | CD-18, CD-19 |
| **Admin view**: all reservations, cancel any, close a room | 1.0.0 | UR-6 to UR-8 | CD-28 |
| Reason of an admin cancellation, notifications and reminder | 1.0.0 | UR-9, UR-12 | CD-44, CD-47 |
| Check-in; the room is released when nobody comes | 1.0.0 | UR-10 | CD-45 |
| Usage figures and busiest hours | 1.0.0 | UR-11 | CD-46 |
| Closed days, effect of closing a room | 1.0.0 | UR-13, UR-14 | CD-48, CD-49 |
| Weekly reservation, waiting list, past reservations | 1.0.0 | UR-15 to UR-17 | CD-50 to CD-52 |
| Automatic *Completed* after the end | 1.0.0 | SR-39 | CD-42 |
| Booking in steps: day, length, time, seat | 1.1.0 | UR-2, UR-18 | CD-56, CD-61 |
| Student accounts issued by the university | 1.1.0 | UR-19, UR-20 | CD-58, CD-59 |
| Separate admin panel with an overview of the day | 1.1.0 | UR-21 | CD-60 |
| Turkish and English, light and dark theme, phone layout | 1.1.0 | UR-22 | CD-57 |

**Deferred:** sign-in with the university account (single sign-on), e-mail, equipment search, mobile app, calendar export.

### 3.2 Quick-start guide for students

1. **Sign in** with the student number and the temporary password from the facilities office. At the first sign-in, choose your own password.
2. **Book:** choose the day and how long you need the room, then click a time. In the Computer Lab and in Study Room B, choose a seat on the plan. Press *Book*.
3. **Every week:** choose *Repeat* to book the same time for up to four weeks. Either all weeks are booked or none.
4. **Taken time:** click it and choose to be told when it is free. The first student who books gets it.
5. **Check in** on *My bookings*, from 15 minutes before until 15 minutes after the start. Otherwise the place is given away.
6. **Cancel** on *My bookings*, until one hour before the start.

![Seat plan of the Computer Lab; a taken seat is crossed out](images/seats.png)

*Figure 2. Choosing a seat. Seat 6 is taken.*

![My bookings with a message from the office](images/mine.png)

*Figure 3. My bookings: a message about a cancellation with its reason, coming and past reservations.*

| | |
|---|---|
| ![Sign-in page](images/login.png) | ![Booking every week](images/weekly.png) |
| *Figure 4. Sign-in page of the students* | *Figure 5. The same time for three weeks* |
| ![Dark theme in Turkish](images/dark-tr.png) | ![My account](images/account.png) |
| *Figure 6. Turkish, dark theme* | *Figure 7. University details, phone number and password* |

### 3.3 Quick-start guide for the facilities office

1. Open `/admin` and sign in. This sign-in is separate from the one of the students.
2. **Overview** shows today's reservations and which rooms are in use now.
3. **Students:** create an account with number, name and university e-mail, or paste a list of up to 100 lines. Give the student the temporary password, which is shown once. *New password* helps a student who forgot it; reservations are kept.
4. **Rooms:** close a room, or close rooms for some days. The page first shows how many reservations are affected.
5. **Reservations:** search and cancel. A reason is required and the student reads it.
6. **Usage** shows how much of the opening hours is booked and which hours are busiest.

![Overview of the admin panel](images/admin-overview.png)

*Figure 8. Admin panel: overview of the day.*

| | |
|---|---|
| ![Admin sign-in](images/admin-login.png) | ![Reservations](images/admin-reservations.png) |
| *Figure 9. Own sign-in page of the panel* | *Figure 10. All reservations, with filters* |
| ![Rooms](images/admin-rooms.png) | ![Students](images/admin-students.png) |
| *Figure 11. Closing rooms and days* | *Figure 12. Student accounts* |

![Room usage](images/admin-usage.png)

*Figure 13. Usage of the rooms in one week, calculated from stored reservations.*

## 4. Requirements

### 4.1 The specification

The [SRS v1.3](../requirements/srs.md) has 22 user requirements, 39 system requirements and 7 measurable quality requirements. Every requirement has a source, a reason, a priority, dependencies, a status, a version and a way to check it. Four scenarios, three form-based specifications and two decision tables describe the difficult parts. Section 9 of the SRS traces each user requirement to the code and the tests.

### 4.2 One requirement from source to release

| Step | SR-7: simultaneous requests |
|---|---|
| Source | UR-2 and the topic of the course, which names simultaneous requests as a key rule |
| Statement | When two or more requests for overlapping slots of the same room, or of the same seat, arrive at the same time, at most one is stored as Confirmed. The database enforces this |
| Changed by | CR-3: "or of the same seat" |
| Code | `ReservationBookingService` locks the room row in the transaction, then looks for overlaps |
| Tests | `ConcurrentBookingTest` (100 requests), `SeatBookingTest` (8 requests for one seat), both on every CI run |
| Commits | Red `22dfeb5`, Green `7350bf2`, Refactor `0f6789a` (CD-17, [#25](https://github.com/AliAliyev0/campusdesk/pull/25)) |
| Release | v1.0.0; for seats since v1.1.0 |

### 4.3 Requirement changes

| | CR-1 | CR-2 | CR-3 |
|---|---|---|---|
| Date | 2026-12-15 | 2026-12-28 | 2027-01-01 |
| Requester | Product Owner, for the facilities office | Product Owner, for the facilities office | Jalil, for students and the office |
| Change | At most 2 Confirmed reservations per student and day | Nine more features | Seats, university accounts, admin panel, booking limits, simpler interface |
| SRS | 1.0 → 1.1 | 1.1 → 1.2 | 1.2 → 1.3 |
| Effect we did not expect | Counting alone was not enough: two requests for different rooms could both pass. Migration V2 added lock rows | – | The overlap rule changed from room to seat. Older reservations without a seat must hold the whole room |
| Approved by | Ali | Ali | Ali, in the review of [#71](https://github.com/AliAliyev0/campusdesk/pull/71) |
| Recorded | Before the implementation | Before the implementation | **After** the implementation, against our process |

CR-3 replaced working software of the same week. The 3D campus view (CD-55) showed free times as lit windows of a building. It looked good, but it was hard to see what a click does, and it needed a wide window and WebGL 2. Version 1.0.0 keeps it.

## 5. Design

### 5.1 Architecture

CampusDesk is **one** Spring Boot application with a PostgreSQL database. The pages are static files that only talk to the server through the REST API.

```mermaid
flowchart TB
    subgraph Browser
        direction LR
        S["Student pages<br/>HTML, CSS, JavaScript"]
        A["Admin panel, /admin<br/>HTML, CSS, JavaScript"]
    end
    subgraph App["Spring Boot application"]
        SEC["Security: two separate sign-ins, CSRF token,<br/>pause after wrong passwords"]
        API["REST controllers: /api and /api/admin"]
        SVC["Services: booking, cancellation, check-in,<br/>waiting list, accounts, usage"]
        RULES["Rule classes: duration, opening hours,<br/>period, quota, cancellation, check-in"]
        JOBS["Scheduled jobs: reminder,<br/>release, Completed"]
    end
    DB[("PostgreSQL<br/>Flyway V1 to V13")]
    S --> SEC
    A --> SEC
    SEC --> API
    API --> SVC
    SVC --> RULES
    JOBS --> SVC
    SVC --> DB
```

*Figure 14. Parts of the application.*

**Why not a separate front end?** The project is small, and one application means one setup, one image and one deployment. Front end and back end are already in separate folders (`src/main/resources/static` and `src/main/java`) and only meet at the REST API. A mobile app or a separate front-end team would be a reason to split them; the sign-in with session cookies would then have to change.

**Settings.** The database address, user and password come from environment variables, with defaults for a local start in `compose.yaml` and `application.properties`. An `.env` file can override them; it is excluded from Git. `CAMPUSDESK_ADMIN_PASSWORD` sets the password of the office. Student accounts are stored in the database as BCrypt hashes.

### 5.2 Use cases

```mermaid
flowchart LR
    student(["👤 Student"])
    admin(["👤 Admin<br/>(facilities office)"])
    clock(["⏱ Time<br/>(scheduler)"])

    subgraph CampusDesk["CampusDesk system"]
        direction TB
        uc0(["Log in"])
        uc1(["View room availability"])
        uc2(["Create reservation"])
        uc3(["View own reservations"])
        uc4(["Cancel own reservation"])
        uc5(["View and filter all reservations"])
        uc6(["Cancel any reservation"])
        uc7(["Close / reopen room"])
        uc8(["Mark reservation completed"])
        uc9(["Check in"])
        uc10(["Release missed reservation"])
        uc11(["View room usage"])
        uc12(["Read notifications"])
        uc13(["Remind of reservation"])
        uc14(["Close rooms for a period"])
        uc15(["Create weekly reservations"])
        uc16(["Wait for a taken time"])
        uc17(["View past reservations"])
        uc18(["Choose a seat"])
        uc19(["Choose own password"])
        uc20(["Manage student accounts"])
        uc21(["Give a new temporary password"])
        uc22(["View own account"])
        ucR(["Check business rules"])
    end

    student --- uc1
    student --- uc2
    student --- uc3
    student --- uc4
    student --- uc9
    student --- uc12
    student --- uc15
    student --- uc16
    student --- uc17
    student --- uc19
    student --- uc22

    admin --- uc5
    admin --- uc6
    admin --- uc7
    admin --- uc11
    admin --- uc14
    admin --- uc20

    clock --- uc8
    clock --- uc10
    clock --- uc13

    uc1 -. "«include»" .-> uc0
    uc18 -. "«extend»" .-> uc2
    uc19 -. "«extend»" .-> uc0
    uc20 -. "«include»" .-> uc0
    uc21 -. "«extend»" .-> uc20
    uc22 -. "«include»" .-> uc0
    uc2 -. "«include»" .-> ucR
    uc2 -. "«include»" .-> uc0
    uc3 -. "«include»" .-> uc0
    uc4 -. "«include»" .-> uc0
    uc9 -. "«include»" .-> uc0
    uc5 -. "«include»" .-> uc0
    uc6 -. "«extend»" .-> uc5
    uc7 -. "«include»" .-> uc0
    uc11 -. "«include»" .-> uc0
    uc12 -. "«include»" .-> uc0
    uc14 -. "«include»" .-> uc0
    uc15 -. "«include»" .-> ucR
    uc15 -. "«include»" .-> uc0
    uc16 -. "«include»" .-> uc0
    uc17 -. "«include»" .-> uc0
```

*Figure 15. Use cases. Source: [use-case.md](../diagrams/use-case.md).*

### 5.3 Classes

```mermaid
classDiagram
    direction LR
    class Room {
        +Long id
        +String name
        +boolean open
        +int seats
        +hasSeats() boolean
    }
    class Account {
        +Long id
        +String username
        +String studentNumber
        +String fullName
        +String email
        +String phone
        +String passwordHash
        +boolean passwordChangeRequired
        +boolean active
    }
    class Reservation {
        +Long id
        +String studentUsername
        +LocalDate date
        +LocalTime startTime
        +LocalTime endTime
        +Integer seat
        +ReservationStatus status
        +transitionTo(ReservationStatus)
    }
    class ReservationStatus {
        <<enumeration>>
        Requested
        Confirmed
        Cancelled
        Completed
    }
    class ReservationController {
        +reserve(request, student) ResponseEntity
    }
    class ReservationBookingService {
        +reserve(room, seat, studentUsername, date, start, end) Reservation
    }
    class RoomRepository {
        <<interface>>
        +findById(roomId) Optional
        +findForBookingById(roomId) Optional, locks the room
    }
    class ReservationRepository {
        <<interface>>
        +findConfirmedOverlaps(room, date, start, end, limit) List
        +save(reservation) Reservation
    }
    class DurationRule {
        +check(start, end)
    }
    class OpeningHoursRule {
        +check(start, end)
    }
    class BookingPeriodRule {
        +check(date, today)
    }
    class DailyBookingQuota {
        +lock(studentUsername, dates)
        +check(studentUsername, date)
    }

    Room "1" <-- "0..*" Reservation : room
    Reservation "0..*" --> "1" ReservationStatus : status
    Account "1" <.. "0..*" Reservation : studentUsername
    ReservationController --> RoomRepository : resolves room
    ReservationController --> ReservationBookingService : creates booking
    ReservationBookingService --> DurationRule
    ReservationBookingService --> OpeningHoursRule
    ReservationBookingService --> DailyBookingQuota
    ReservationBookingService --> BookingPeriodRule
    ReservationBookingService --> RoomRepository : locks room
    ReservationBookingService --> ReservationRepository
    DailyBookingQuota --> ReservationRepository : locks and counts
    ReservationBookingService ..> Reservation : creates and confirms
    RoomRepository ..> Room : loads
    ReservationRepository ..> Reservation : persists
```

*Figure 16. Classes of the booking. Source: [booking-class.md](../diagrams/booking-class.md).*

### 5.4 States of a reservation

```mermaid
stateDiagram-v2
    [*] --> Requested : student submits request (SR-2)

    Requested --> Confirmed : all rules pass
    Requested --> [*] : rule violated, rejected (SR-8)

    Confirmed --> Cancelled : owner (≥ 1 h before start) or admin cancels, or no check-in
    Confirmed --> Completed : end time passed

    Cancelled --> [*]
    Completed --> [*]

    note right of Confirmed
        Only Confirmed reservations
        hold the slot (SR-1, SR-6).
    end note
    note right of Cancelled
        Slot is free again
        and can be rebooked (SR-12).
    end note
```

*Figure 17. States. Source: [reservation-state.md](../diagrams/reservation-state.md).*

### 5.5 How a booking runs

The order of the steps matters: first the checks that need no lock, then the lock of the student's day, then the lock of the room. All transactions take the locks in this order, so they cannot block each other forever.

```mermaid
sequenceDiagram
    actor Student
    participant API as Security and controller
    participant Service as Booking service
    participant DB as PostgreSQL

    Student->>API: Book room, seat, day, start, end
    API->>Service: reserve(...) for the signed-in student
    Service->>Service: Check length and opening hours
    Service->>DB: Lock the day of this student
    Service->>DB: Lock the room
    Note over Service,DB: Other bookings of this student and day, or of this room, wait here
    Service->>Service: Check seat, open room, 60 days, closed days, time not over
    Service->>DB: Count the reservations of the day (fewer than 2)
    Service->>DB: Look for overlaps of the room or seat, and for another room
    alt A rule is broken
        Service-->>Student: Reason, nothing is stored
    else All rules hold
        Service->>DB: Store as Confirmed, end of the transaction
        Service-->>Student: 201 Created, Confirmed
    end
```

*Figure 18. A booking with its two locks. The full diagrams with all classes are in [booking-sequences.md](../diagrams/booking-sequences.md).*

### 5.6 A reservation from booking to end

| When | What happens | Status |
|---|---|---|
| Up to 60 days before | The student chooses day, length, time and, if the room has seats, a seat | – |
| At once | The server checks all rules. If one is broken, nothing is stored and the student reads the reason | Confirmed |
| 2 hours before the start | The student gets a reminder | Confirmed |
| Until 1 hour before the start | The student can cancel; waiting students are told | Cancelled |
| 15 minutes before to 15 minutes after the start | The student checks in | Confirmed |
| More than 15 minutes after the start, no check-in | The place is released within about a minute | Cancelled |
| Within about a minute after the end | The reservation moves to the past bookings | Completed |

### 5.7 Main decisions

| Decision | Reason | Consequence |
|---|---|---|
| Kanban with limits for work in progress | Small team, mixed work, 2.5 weeks | We could measure the flow; it showed Review as the bottleneck |
| One application with PostgreSQL | One deployable part is enough | Simple setup and deployment |
| Locks in the database | Checks in the application alone allow a race | 100 simultaneous requests give one booking |
| One class for each business rule | Rules carry the most risk and must be testable alone | It also hid defect D-1: a tested rule that nobody called |
| Migrations never rename or drop | An older version must still start after a rollback | Such a change would take two releases |
| The office creates the accounts | Only students of the university may book; the university sign-in is out of scope | The office hands over temporary passwords |
| Two separate sign-ins in one application | Students and office have different tasks | Two security configurations, tested separately |

## 6. Testing

### 6.1 Levels

| Level | What it checks | Examples |
|---|---|---|
| Unit | One rule with its limits | `DurationRuleTest`, `OpeningHoursRuleTest`, `CancellationRuleTest`, `CheckInRuleTest` |
| Service and API | Rules, permissions, messages and stored data together | `ReservationControllerTest`, `StudentAccountTest`, `SeatBookingTest`, `AdminControllerTest` |
| Integration on PostgreSQL | Migrations, locks, real transactions (Testcontainers) | `ReservationPostgresIntegrationTest`, `ConcurrentBookingTest` |
| Acceptance over HTTP | Main workflow through the real sign-in | `MainWorkflowAcceptanceTest`, AT-1 to AT-4 |
| By hand | Pages in the browser, phone size, both languages and themes | 20 steps for v1.0.0; main paths for v1.1.0 |

| Date | 12-13 | 12-15 | 12-18 | 12-28 | 12-30 | 12-31 | 01-01 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Automated tests in the project | 47 | 63 | 85 | 214 | 231 | 254 | 342 |

### 6.2 Test-driven development

Twenty-three cycles have a Red commit with failing tests before the Green commit with the code. Each cycle is described in [cycles.md](../tdd/cycles.md).

| Member | Cycles |
|---|---|
| Ali | Duration, duration in the service, cancellation authority, reason of a cancellation, check-in, usage, busiest hours, notifications, past reservations, closed days, effect of closing, weekly reservations, waiting list, review findings, filter by period, files of the campus view |
| Jalil | Overlap, opening hours, concurrent bookings, daily quota, sign-in pause |
| Tahircan | Automatic *Completed* |
| Furkan, with Tahircan | Message for a closed room |

**One cycle in detail: overlap (CD-10, Jalil).**

| Step | Commit | What happened |
|---|---|---|
| Red | `58ff90d` | Tests for a request inside, around and across an existing reservation, and for adjacent times. 5 of 12 tests fail |
| Green | `a25158f` | The service rejects a request when `start < existing end` and `end > existing start`. 12 of 12 pass |
| Refactor | `3e978c3` | The condition moves into one named query of the repository. All 31 tests stay green in CI |

**What was not test-first.** The seats, the student accounts, the 60-day limit and the check for a second room in v1.1.0 have automated tests, but the tests were committed together with the code. We do not count them as cycles.

### 6.3 Concurrency

| Situation | Test | Result |
|---|---|---|
| 100 students want the same room and time | 10 rounds on PostgreSQL | 1 reservation each time |
| One student books in several rooms at once to get past the daily limit | On PostgreSQL | At most 2 reservations |
| 8 students want the same seat | `SeatBookingTest` | 1 reservation |
| 8 students want 8 different seats | `SeatBookingTest` | 8 reservations |

### 6.4 Do the tests find faults?

On 2026-12-28 we put three faults into an isolated copy of the cancellation rule. The tests detected all three, and passed again after the fix (CD-31, [#37](https://github.com/AliAliyev0/campusdesk/pull/37)). Since then, each new check must be seen failing once before it counts (section 8.4).

### 6.5 Quality requirements

| Requirement | Target | Result for v1.1.0 | Status |
|---|---|---|---|
| NFR-1 Availability request | 95 % within 1 s, 50 users | 53 ms (one run) | Met |
| NFR-2 Booking request | 95 % within 2 s, 20 users | 136 ms, 400 requests, 0 errors (one run) | Met |
| NFR-3 Integrity | 1 booking of 100 requests, 10 of 10 runs | 10 of 10 | Met |
| NFR-4 Usability | First booking within 2 min, at least 3 users | 1 timed user on v1.0.0, about 1 min 30 s. Three more booked without a clock. Not repeated with the new pages | **Partly met** |
| NFR-5 Rule coverage | At least 80 % of lines | 99.6 % of lines (561 of 563), 97.3 % of branches | Met |
| NFR-6 Setup by a new person | Within 15 min | Only timed with a script: 1 min 2 s to the first page. No new person has tried it | **Open** |
| NFR-7 Passwords | BCrypt only, no plain text | 0 matches in a full database dump and in the logs | Met |

NFR-1 and NFR-2 were measured on one laptop, with the load script on the same machine, before the last change of the sign-in pause. For v1.0.0 the worst of several runs was 185 ms and 299 ms. Details: [nfr-results.md](nfr-results.md).

### 6.6 Acceptance

The Product Owner accepted v1.0.0 on 2026-12-30 after 20 steps with the expected result ([record](../meetings/release-acceptance-v1.0.0.md)). For v1.1.0 these steps were **not** repeated. Ali checked the update from v1.0.0, simultaneous bookings of a seat and the separate sign-ins in the review of #71, and approved the version.

## 7. Continuous integration and delivery

### 7.1 Pipeline

```mermaid
flowchart TB
    subgraph one["Job build: every push and pull request"]
        direction LR
        P["Push or<br/>pull request"] --> B["Build with Maven"]
        B --> T["342 tests, with<br/>PostgreSQL in containers"]
        T --> C["Coverage: at least 80 %<br/>of the rule lines"]
    end
    subgraph two["Job deploy-test: only after green tests"]
        direction LR
        I["Docker image,<br/>tag = commit"] --> D["Deploy to the<br/>test environment"]
        D --> H["Health check"]
        H --> G["Publish the image,<br/>only dev and main"]
    end
    one -- "a failed test blocks the merge" --> two
```

*Figure 19. The pipeline, defined in [ci.yml](../../.github/workflows/ci.yml).*

- It has run on every push and pull request since the first day (CD-8). Test reports are published also when a test fails.
- `dev` and `main` are protected: a green pipeline and the approval of another member are needed.
- A newer push cancels the older run of the same branch. This explains the 57 cancelled runs.

### 7.2 Failed runs

All 8 failed runs were intended: six Red commits of test-first cycles and two runs of [#10](https://github.com/AliAliyev0/campusdesk/pull/10), which shows that a failing test blocks the merge. It was closed without merging.

### 7.3 Release and rollback

| | v1.0.0 | v1.1.0 |
|---|---|---|
| Date | 2026-12-31 | 2027-01-01 |
| Commit on `main` | `5cded21`, tagged | `7fc9eba`, tagged |
| CI | Green, image published | [Green](https://github.com/AliAliyev0/campusdesk/actions/runs/53192820130), image published |
| Notes | [v1.0.0](../releases/v1.0.0.md) | [v1.1.0](../releases/v1.1.0.md) |

On 2026-12-28 we deployed two bad versions on purpose ([rollback.md](../process/rollback.md)):

| Bad version | Result |
|---|---|
| Migration adds a column | The health check failed; the earlier version ran again after **13 s**. Data kept |
| Migration renames a column | The earlier version did not start; it needed the **backup** and ran 9 s after the restore began. Data kept |

The rule "never rename or drop in one release" comes from this exercise.

### 7.4 Start the application

Docker is the only requirement:

```bash
SPRING_PROFILES_ACTIVE=availability-demo docker compose up --build -d
```

Then open `http://localhost:8080`. The demo accounts are in the [README](../../README.md), the full guide with troubleshooting is [INSTALL.md](../../INSTALL.md), and `scripts/reset-demo.sh` restores the demo data.

## 8. Process

### 8.1 How we worked

We used Kanban: continuous flow, members pull work, and limits for work in progress. The board is in Linear with the columns *To do*, *In Progress* (at most 2 per person), *Review* (at most 3) and *Done*. The three milestones are target dates of the course, not iterations.

![Linear board with the items in progress and done](images/linear-issues.png)

*Figure 20. The board on 2027-01-01, before CD-63 was finished at 23:12: two items in progress, 59 done.*

![The last items on the board](images/linear-done.png)

*Figure 21. The items of CR-3 (CD-56 to CD-62) and earlier features.*

| | |
|---|---|
| ![Project page with milestones](images/linear-project.png) | ![Goal and acceptance criteria of CD-61](images/linear-issue.png) |
| *Figure 22. Project page with the three milestones* | *Figure 23. Goal and acceptance criteria of CD-61* |

39 items were planned on 2026-12-13. 23 came later, each with a date and a source: 2 from the second Product Owner review, 10 for CR-2, 2 for the interface, 1 from code reviews and 8 for CR-3.

An item is **Done** when its acceptance criteria are met, tests pass, another member has approved it, CI is green, the documents are updated, no critical defect is open, and each new check has been seen failing once ([Kanban policy](../process/kanban-policy.md)).

### 8.2 Flow

| Measure | Milestone 1 (13 items) | Milestone 2 (12 items) | Milestone 3 (24 items, until 2026-12-31, 17:50) |
|---|---:|---:|---:|
| Median wait for a review | 11 min | 38 h 25 min | 20 min |
| Longest wait | 41 h 18 min | 102 h 16 min | 49 h 31 min |
| First pull request approved by another member | 6 of 13 | 11 of 12 | 11 of 24 |

Work of the last evening and of CR-3 is not in this table. Seven items of CR-3 went through one pull request (#71), which waited 25 minutes.

### 8.3 Improvement 1: approval by another member

**Problem.** In Milestone 1 only 6 of 13 items were approved by another member before the merge, and reviews took most of the cycle time.

**Action from 2026-12-16.** Two review times a day, a message for each new pull request, reviews before new work.

**Effect.** Approval rose from 46 % to 92 % in Milestone 2. Reviews did **not** get faster: the median wait went from 11 minutes to 38 hours. In Milestone 3 approval fell to 46 % again, because 13 items were merged without waiting. Since #50, every merged pull request has an approval.

### 8.4 Improvement 2: see each new check fail once

**Problem.** All three defects that we analysed had the same cause: a check had only been tried where it works.

**Action from 2026-12-28.** New point in the Definition of Done: a new test, script or pipeline gate must be seen failing once.

**Effect.** Before, 1 of 3 new checks had been seen failing; after, 4 of 4. The rule found a real defect on its first day: after two failed deployments, the deployment script suggested going back to a broken version.

### 8.5 Where we broke our own rules

- **23 pull requests were merged without the approval of another member**, all by the Product Owner with administrator rights: 7 in Milestone 1, #22, and 15 on December 27 and 28. Jalil reviewed 21 of them afterwards and found two bugs and several mistakes in documents. The list is in the [Kanban policy](../process/kanban-policy.md#merges-without-a-peer-approval).
- **Limits were exceeded.** Review held more than three items on December 15 to 18 and 28, and seven on January 1.
- **CR-3 was recorded after the code**, and seven items came in one large pull request.

### 8.6 Git

Work happens on short branches named after the work item and is merged into `dev`. `main` holds released versions. We do not squash, so Red, Green and Refactor commits stay visible. Every pull request names its work item.

### 8.7 Risks

Ten risks were recorded on the first day ([risk-register.md](../process/risk-register.md)).

| Risk | What happened |
|---|---|
| R-1 The scope does not fit before the deadline | The release was made on the target date |
| R-2 Most work depends on one developer | Occurred in Milestone 2: one person was the only reviewer |
| R-3 Concurrency bug | Did not reach a release; the locks were developed test-first |
| R-5 Reviews pile up | Occurred; see improvement 1 |
| R-6 A late change breaks rules | CR-1 and CR-3 changed rules; the full test suite passed after each |

The register was not reviewed on December 19 and 25, although this was planned.

## 9. Defects

| ID | Defect | Found by | Cause | Fix and proof |
|---|---|---|---|---|
| D-1 | The booking service accepted invalid durations | Jalil, review of #13 | The rule was tested alone, but nobody called it | `dd8eab3`; 3 tests failed before it |
| D-2 | The image was published before its health check | Jalil, review of #19 | Wrong order of the steps | `35bf2a1`; order visible in each run |
| D-3 | The load test printed FAIL but ended as a success | Jalil, review of #20 | The result was only printed | `5d8fc07`; repeated with a failing server |
| D-4 | Ten wrong passwords of a stranger kept the real admin out | Ali, review of #71 | The pause was counted for the account only | `f434e95`; 4 tests failed before it |

Analysis with severity and class: [defect-log.md](../defects/defect-log.md). Reviews found all four; no automated test did. This is the strongest argument in this project for reviews by another person.

Before v1.1.0 Jalil also checked the whole application by hand and by reading the code. Examples of what was fixed: bookings for any future year, two rooms at the same time for one student, unlimited attempts for a password, and sign-ins that stayed open after a change of the password.

## 10. Limitations and deviations

| Limitation | Practical effect |
|---|---|
| NFR-4: one timed user instead of three, on v1.0.0 | We cannot claim that new users manage the new pages in two minutes |
| NFR-6: no independent first-time setup | The guide may have gaps that we do not see |
| The demo rehearsal is not recorded | The timing of the demo is a plan |
| No sign-in with the university account, no check against its register | The office must enter correct student data |
| No e-mail | The office hands over temporary passwords; notifications are only inside the application |
| One shared admin account | The system cannot tell which employee cancelled a reservation |
| Sign-in pause: an unknown browser is refused during the pause; a restart forgets known browsers | An admin on a new computer may have to wait 5 minutes |
| A booking of 15 minutes or less is not released when nobody comes | It is over by then |
| Closed days count as opening time in the usage figures | A closed room shows a lower share |
| No automated test clicks through the pages; no check with a screen reader | Mistakes in the pages are found by hand only |
| Load measured on one laptop | The figures do not describe a real server |
| HTTPS is not part of the application | It needs a proxy with a certificate in front of it |

| Deviation from the plan | Reason |
|---|---|
| No client interview (CD-3) | There is no external client |
| Nine deferred features were built after all (CR-2) | The core was finished early |
| The 3D view was built and removed within four days | It was hard to understand in use. We should have tried a simple sketch with users first |
| A second version one day after the first | The trial of v1.0.0 showed problems that were worth fixing before the assessment |

## 11. Team and contributions

The figures come from Git and GitHub on 2027-01-01, 22:45, before the pull request with this report. Work items are counted by their owner in Linear at 23:12. They show traceable work, not the value of a person.

| | Jalil Guliyev | Ali Aliyev | Tahircan Sert | Furkan Metin |
|---|---:|---:|---:|---:|
| Role | Full-stack developer | Product Owner, QA, DevOps | Developer | Developer |
| In the team since | 2026-12-13 | 2026-12-13 | 2026-12-27 | 2026-12-27 |
| Work items finished, by owner | 18 | 39 | 2 | 1, joint with Tahircan |
| Commits without merges | 31 | 135 | 11 | 4, joint with Tahircan |
| Pull requests opened | 16 | 53 | 3 | 1, joint (#68) |
| Pull requests of others approved | 29 | 19 | – | – |
| Pull requests reviewed after the merge | 21 | – | – | – |
| Test-first cycles | 5 | 16 | 1 | 1, joint |

### 11.1 Jalil Guliyev — full-stack developer

**Foundation (Milestone 1)**

- **CD-7, #6:** Spring Boot project with PostgreSQL, Flyway, Docker Compose and a health check. Everything later is built on it.
- **CD-9, #11:** model of rooms and reservations with the allowed changes of status.
- **CD-10, #12 (test-first):** two Confirmed reservations of a room may not overlap; adjacent times are allowed.
- **CD-12, #15 (test-first):** opening hours from 08:00 to 22:00, limits included.
- **CD-13, #16:** first page that shows the free times of a room and a day.
- **CD-4, #7:** stakeholder analysis.

**Booking (Milestone 2)**

- **CD-16, #23:** the whole booking path: API, page, sign-in, messages for each rejection, campus time on both sides.
- **CD-17, #25 (test-first):** bookings at the same moment. The Red commit reproduces the double booking on PostgreSQL. The fix locks the row of the room inside the transaction; 100 parallel requests give one reservation.
- **CD-19, #27:** cancelling, and booking the released time again.
- **CD-23, #28 (test-first):** at most two reservations per day (CR-1). Parallel requests for different rooms could both pass, so the student's day gets its own lock, always taken before the room lock.
- **CD-20, #24:** class diagram and sequence diagrams.
- **CD-26, #30:** measured the effect of improvement 1.

**Version 1.1.0 (CR-3), #71 and #72**

- **CD-56, CD-57:** new booking pages in steps, Turkish and English, two themes, phone layout.
- **CD-58, CD-59:** student accounts with temporary passwords, reset and deactivation; sign-in required everywhere; pause after wrong passwords. The protection of the owner was added test-first after Ali's review (`4dee012`, `f434e95`).
- **CD-60:** admin panel with its own sign-in and an overview of the day.
- **CD-61:** seats, with the overlap rule, waiting list and usage figures for each seat.
- **CD-62:** 60-day limit, one room at a time, and corrections from a check of the whole application.
- **CD-63:** SRS 1.3, CR-3, diagrams, demo script and this report.

**Reviews.** Jalil reviewed 50 pull requests: 29 approvals before the merge and 21 reviews afterwards. They found D-1, D-2 and D-3, a repeated message about a closed room, and a check-in that was possible after the end of a short reservation. CD-34 (#66) timed the setup with a script.

### 11.2 Ali Aliyev — Product Owner, QA and DevOps

**Product and requirements**

- **CD-2, CD-14, CD-15:** proposal, SRS v1, use case and state diagrams.
- **CD-5, CD-6:** board, Kanban policy and risk register.
- **CD-22 (CR-1), CD-53 (CR-2):** change requests with impact analysis; approval of CR-3.
- **CD-27, CD-38:** Product Owner review of 2026-12-19 with five findings, and the acceptance of v1.0.0 with 20 steps.

**Pipeline and operation**

- **CD-8, #9 and #10:** CI from the first day, and the proof that a failing test blocks a merge.
- **CD-25, #19:** image for each commit, test deployment, health check, publishing.
- **CD-35, #41:** rollback exercise with two bad versions.
- **CD-39, #69 and #70:** release v1.0.0 and the evidence index.

**Code and tests**

- **CD-11, CD-18 (test-first):** rules for the duration and for who may cancel until when.
- **CD-28, #44:** admin view: list, filter, cancel, close and reopen rooms.
- **CD-43 to CD-52:** redesign of the pages and the nine features of CR-2, each feature test-first.
- **CD-54, CD-55:** corrections from the later reviews; 3D campus view of v1.0.0.
- **CD-24, CD-29 to CD-32, CD-36, CD-37:** integration and acceptance tests, coverage limit, fault injection, defect log, load tests, improvement 2.

**Reviews.** Ali approved 19 pull requests of Jalil, Tahircan and Furkan. The review of #71 found D-4. Ali also merged 65 of the 71 pull requests, and improved layout and buttons in #68.

### 11.3 Tahircan Sert — developer

- **CD-33, #61:** [INSTALL.md](../../INSTALL.md), a setup guide for a person who does not know the project, with troubleshooting and commands for Windows, and the script that resets the demo data.
- **CD-42, #63 (test-first):** reservations become *Completed* after their end. The Red commit `9ca4ceb` shows the missing behaviour, `f8ddb82` adds the scheduled job, `aea46f5` adds tests for the limits, for example a reservation that ends exactly now. This solved finding F-2.
- **CD-41, #68:** worked with Furkan on both parts; the commits were made together.

### 11.4 Furkan Metin — developer

- **CD-41, #68 (with Tahircan):** the page asks before a booking is cancelled, keeps the keyboard focus in the right place and ignores a double click (`be5ce82`). This solved finding F-1.
- **Test-first:** the message for a closed room is exactly *Room is closed*, as the SRS says (Red `6fca12e`, Green `50f32ec`, more tests in `c6eca06`). This solved finding F-4.

Git shows Tahircan as the author of these four commits and Furkan as co-author. The question before cancelling is also part of the new pages of v1.1.0.

### 11.5 What each member learned

These are the members' own words from the report of v1.0.0.

**Ali Aliyev.** "I learned that Kanban does not suit me. I would choose Scrum next time. The hardest part was waiting for another member's approval before work could be finished. I expect a QA to do these checks, or the Product Owner if there is no QA, and the Product Owner to decide what is added later. I missed such clear responsibilities in our way of working, and it felt like unnecessary effort.

"We planned almost the whole project at the beginning. As the Product Owner I missed some points, and 15 items were added later. The board allowed that, but we had no fixed moment to look at the plan again. In Scrum, the planning at the start of each Sprint would have given me that moment.

"We were few people, so I was the Product Owner and also worked on the software. As the Product Owner I could merge my own work. That was faster, but it caused problems: without a second pair of eyes, mistakes are easy to miss.

"The front end was not my strong side, and I used to leave it to Jalil. In this project I also worked on that part, with AI assistance: the admin view and later the campus view, where a student sees the free times on the building and books there. Besides that, my work was the requirements, the tests, the pipeline and the release."

**Jalil Guliyev.** "I prepared the first structure with Spring Boot and PostgreSQL, the room and reservation model, and the flow in which a student chooses a room, books and cancels. I wrote tests for the opening hours, overlapping reservations and the daily limit.

"I learned that two requests at the same moment can both see the room as free, and that locking in the database is needed to prevent this. The hardest part was to check that parallel requests and the daily limit work correctly together. Next time I would add these scenarios to the integration tests at the beginning of the project."

**Tahircan Sert.** "I learned to work test-first in a real project with Spring Boot and PostgreSQL, to isolate scheduled jobs in tests with a clock and a property, and to handle branches and merge conflicts in Git.

"The hardest parts were the Docker and WSL installation on Windows, the conflicts in documents such as `cycles.md` when I merged `dev`, and adding the setting for the scheduled job to the other tests. Next time I would plan that setting and the document updates from the start, and check earlier after a merge."

**Furkan Metin.** "I added the step that asks before a booking is cancelled, with keyboard focus and protection against a double click. I also changed the message for a closed room to *Room is closed* and wrote the tests for it.

"I learned the Git flow with branches and pull requests, how to follow tasks in Linear, and to pay attention to details such as the focus when I change existing code. The hardest parts were moving the focus to the right button when the question opens and closes, and keeping commits and branches in order in the terminal. Next time I would first read all acceptance criteria in Linear, and plan the tests and the branch more calmly before starting."

## 12. Use of AI assistance

We used AI assistants as one of our development tools. They helped us write code, tests and documents, including large parts of the implementation and the new interface, and they helped check and submit pull request reviews. The team decided on the scope, the rules and the design. We checked the results with automated tests, CI and trials in the browser, and corrected the mistakes we found. Each member is responsible for explaining their own part.

| Area | Used for | How we checked it |
|---|---|---|
| Requirements and documents | Drafts of the proposal, SRS, diagrams, reports and process records, including this report | Compared with the code, GitHub and Linear; reviewed in pull requests |
| Code | Large parts of the implementation, including CR-2, the campus view and CR-3 | Automated tests, CI, trials in the browser, reviews |
| Tests | Unit, integration and acceptance tests, load tests | Red commits, fault injection, seeing each new check fail |
| GitHub and Linear | Preparing and checking pull requests, submitting reviews on a member's instruction, updating the board | The member gave the instruction and is responsible for it |

**Corrected, for example:** the four defects of section 9, several interface designs that the team rejected, and the problems found in the check of the whole application before v1.1.0.

Tahircan and Furkan confirmed this section for their own work on 2027-01-01.

## 13. Tools and how they work together

| Step | Tool | Connection |
|---|---|---|
| Plan | Linear | The ID of the item is in the branch, commits and pull request |
| Code | Java 21, Spring Boot, HTML, CSS, JavaScript | Pages use the REST API |
| Version | Git, GitHub | Pull requests are linked to the item on the board |
| Test | JUnit 5, MockMvc, Testcontainers, JaCoCo | Run by Maven, locally and in CI |
| Integrate | GitHub Actions | Runs on each push; its result decides about the merge |
| Package | Docker, GitHub Container Registry | The image carries the ID of the commit |
| Deploy | Docker Compose, `scripts/deploy-test.sh` | Health check before publishing |
| Data | PostgreSQL 16, Flyway | Migrations run at each start |

## 14. Licences, dependencies and data

| Component | Licence |
|---|---|
| Spring Boot, Spring Security, Spring Data JPA, Flyway | Apache License 2.0 |
| PostgreSQL | PostgreSQL License |
| PostgreSQL JDBC driver | BSD 2-Clause |
| Testcontainers (tests only) | MIT |
| JUnit 5, JaCoCo (tests only) | Eclipse Public License 2.0 |
| H2 (tests only) | MPL 2.0 or EPL 1.0 |
| Font Instrument Sans | SIL Open Font License 1.1, text included in the repository |

All accounts, names, numbers and reservations in the project are invented. The application stores the name, student number, university e-mail and, if the student enters it, the phone number. Only the office and the student see the phone number. Real use would need a privacy notice and rules for deleting data.

## 15. Demo plan (15 minutes)

| Time | Part | Speaker |
|---|---|---|
| 0:00 – 1:30 | Problem, client and scope | Ali |
| 1:30 – 5:30 | Live: book, first sign-in, two students on two seats, waiting list | Jalil |
| 5:30 – 7:00 | Live: admin panel | Ali |
| 7:00 – 9:00 | One test-first cycle, 100 simultaneous requests | Jalil |
| 9:00 – 11:00 | Blocked merge, pipeline, rollback | Ali |
| 11:00 – 13:15 | Changed rule, one defect, board and bottleneck | Ali |
| 13:15 – 14:00 | Own work | Tahircan, Furkan |
| 14:00 – 15:00 | Limits and questions | All |

Clicks, words and answers to likely questions: [demo-script.md](demo-script.md).

## 16. Course criteria and evidence

| Criterion | Weight | Where in this report | Main evidence |
|---|---:|---|---|
| Method and process management | 25 % | 8, Appendix B | [Board](https://linear.app/campusdesk), [flow metrics](../process/flow-metrics.md), [two improvements](../process/improvements.md), [policy](../process/kanban-policy.md) |
| TDD and testing | 25 % | 6 | [23 cycles](../tdd/cycles.md), [acceptance tests](../requirements/acceptance-tests.md), [fault injection](https://github.com/AliAliyev0/campusdesk/pull/37) |
| Requirements and modelling | 15 % | 2, 4, 5 | [SRS v1.3](../requirements/srs.md), [3 changes](../requirements/change-log.md), [diagrams](../diagrams/README.md) |
| Continuous integration | 15 % | 7 | [Pipeline](../../.github/workflows/ci.yml), [runs](https://github.com/AliAliyev0/campusdesk/actions), [blocked merge](https://github.com/AliAliyev0/campusdesk/pull/10) |
| Git collaboration and reviews | 10 % | 8.5, 8.6, 11, Appendix A | [Pull requests](https://github.com/AliAliyev0/campusdesk/pulls?q=is%3Apr) |
| Reproducible delivery and operation | 5 % | 7.3, 7.4 | [INSTALL.md](../../INSTALL.md), [rollback](../process/rollback.md), [releases](https://github.com/AliAliyev0/campusdesk/releases) |
| Product behaviour and client acceptance | 5 % | 3, 6.6, 10 | [Acceptance of v1.0.0](../meetings/release-acceptance-v1.0.0.md) |

## Appendix A: all pull requests

Times are not shown; the date is the day of the merge in campus time. *Approved* means the approval of another member before the merge. *Later* means that Jalil reviewed it after the merge.

| No. | Title | Author | Merged | Review |
|---:|---|---|---|---|
| [#1](https://github.com/AliAliyev0/campusdesk/pull/1) | CD-5: Add Linear backlog plan, project MCP config and 2026-12-31 deadline | Ali | 2026-12-13 | Later, by Jalil |
| [#2](https://github.com/AliAliyev0/campusdesk/pull/2) | CD-2: Add project proposal | Ali | 2026-12-13 | Later, by Jalil |
| [#3](https://github.com/AliAliyev0/campusdesk/pull/3) | CD-14: Add SRS v1 | Ali | 2026-12-13 | Later, by Jalil |
| [#4](https://github.com/AliAliyev0/campusdesk/pull/4) | CD-6: Add risk register | Ali | 2026-12-13 | Later, by Jalil |
| [#5](https://github.com/AliAliyev0/campusdesk/pull/5) | CD-15: Add use case and reservation state diagrams | Ali | 2026-12-13 | Later, by Jalil |
| [#6](https://github.com/AliAliyev0/campusdesk/pull/6) | CD-7: Add Spring Boot skeleton and PostgreSQL | Jalil | 2026-12-13 | Approved by Ali |
| [#7](https://github.com/AliAliyev0/campusdesk/pull/7) | CD-4: Add stakeholder analysis | Jalil | 2026-12-13 | Approved by Ali |
| [#8](https://github.com/AliAliyev0/campusdesk/pull/8) | CD-4: Align stakeholder contacts with team-as-client decision | Ali | 2026-12-13 | Approved by Jalil |
| [#9](https://github.com/AliAliyev0/campusdesk/pull/9) | CD-8: Add CI pipeline for build and tests | Ali | 2026-12-13 | Later, by Jalil |
| [#10](https://github.com/AliAliyev0/campusdesk/pull/10) | CD-8 demo: failing test blocks merge (do not merge) | Ali | Closed | Demo of a blocked merge |
| [#11](https://github.com/AliAliyev0/campusdesk/pull/11) | CD-9: Add room and reservation domain model | Jalil | 2026-12-13 | Approved by Ali |
| [#12](https://github.com/AliAliyev0/campusdesk/pull/12) | CD-10: Prevent overlapping confirmed reservations | Jalil | 2026-12-13 | Approved by Ali |
| [#13](https://github.com/AliAliyev0/campusdesk/pull/13) | CD-11: TDD duration rule (end after start, max 2 h) | Ali | 2026-12-13 | None; corrected in #14 |
| [#14](https://github.com/AliAliyev0/campusdesk/pull/14) | CD-11: Apply duration rule in the booking service | Ali | 2026-12-13 | Approved by Jalil |
| [#15](https://github.com/AliAliyev0/campusdesk/pull/15) | CD-12: Enforce inclusive opening hours | Jalil | 2026-12-15 | Approved by Ali |
| [#16](https://github.com/AliAliyev0/campusdesk/pull/16) | CD-13: Add room and day availability view | Jalil | 2026-12-15 | Approved by Ali |
| [#17](https://github.com/AliAliyev0/campusdesk/pull/17) | CD-22: CR-1 per-student booking quota, SRS v1.1 | Ali | 2026-12-19 | Approved by Jalil |
| [#18](https://github.com/AliAliyev0/campusdesk/pull/18) | CD-18: TDD cancellation authority (DT-1) | Ali | 2026-12-19 | Approved by Jalil |
| [#19](https://github.com/AliAliyev0/campusdesk/pull/19) | CD-25: Versioned Docker image and test deployment | Ali | 2026-12-19 | Approved by Jalil |
| [#20](https://github.com/AliAliyev0/campusdesk/pull/20) | CD-21: Interim progress report and first NFR check | Ali | 2026-12-19 | Approved by Jalil |
| [#21](https://github.com/AliAliyev0/campusdesk/pull/21) | CD-24: PostgreSQL integration tests (booking, conflict, cancellation) | Ali | 2026-12-19 | Approved by Jalil |
| [#22](https://github.com/AliAliyev0/campusdesk/pull/22) | CD-26: Flow metrics from Linear and improvement #1 baseline | Ali | 2026-12-20 | None; approved as part of #30 |
| [#23](https://github.com/AliAliyev0/campusdesk/pull/23) | CD-16: Create the student reservation flow | Jalil | 2026-12-17 | Approved by Ali |
| [#24](https://github.com/AliAliyev0/campusdesk/pull/24) | CD-20: Add the booking class and sequence diagrams | Jalil | 2026-12-17 | Approved by Ali |
| [#25](https://github.com/AliAliyev0/campusdesk/pull/25) | CD-17: Prevent concurrent bookings of the same slot | Jalil | 2026-12-17 | Approved by Ali |
| [#26](https://github.com/AliAliyev0/campusdesk/pull/26) | Flow metrics: daily WIP log | Ali | 2026-12-19 | Approved by Jalil |
| [#27](https://github.com/AliAliyev0/campusdesk/pull/27) | CD-19: Add cancellation and rebooking flow | Jalil | 2026-12-19 | Approved by Ali |
| [#28](https://github.com/AliAliyev0/campusdesk/pull/28) | CD-23: Enforce the student daily booking quota | Jalil | 2026-12-19 | Approved by Ali |
| [#29](https://github.com/AliAliyev0/campusdesk/pull/29) | CD-27: PO review #2 of SRS v1.1 and the working increment | Ali | 2026-12-19 | Approved by Jalil |
| [#30](https://github.com/AliAliyev0/campusdesk/pull/30) | CD-26: Complete the measured review process improvement | Jalil | 2026-12-20 | Approved by Ali |
| [#31](https://github.com/AliAliyev0/campusdesk/pull/31) | CD-21: Correct the approval count in the interim report | Ali | 2026-12-27 | Approved by Jalil |
| [#32](https://github.com/AliAliyev0/campusdesk/pull/32) | Flow metrics: daily WIP log | Ali | 2026-12-27 | Approved by Jalil |
| [#33](https://github.com/AliAliyev0/campusdesk/pull/33) | CD-26: Follow-up measurement for improvement #1 | Ali | 2026-12-27 | Approved by Jalil |
| [#34](https://github.com/AliAliyev0/campusdesk/pull/34) | Docs: Remove the usage log and its references | Ali | 2026-12-27 | Later, by Jalil |
| [#35](https://github.com/AliAliyev0/campusdesk/pull/35) | Docs: Apply documentation cleanup to main | Jalil | 2026-12-27 | Approved by Ali |
| [#36](https://github.com/AliAliyev0/campusdesk/pull/36) | CD-30: Coverage of at least 80 % on business rules in CI | Ali | 2026-12-28 | Later, by Jalil |
| [#37](https://github.com/AliAliyev0/campusdesk/pull/37) | CD-31: Fault-injection exercise on the cancellation rule | Ali | 2026-12-28 | Later, by Jalil |
| [#38](https://github.com/AliAliyev0/campusdesk/pull/38) | CD-32: Defect log with three analysed defects | Ali | 2026-12-28 | Later, by Jalil |
| [#39](https://github.com/AliAliyev0/campusdesk/pull/39) | CD-36: NFR measurements and booking load test | Ali | 2026-12-28 | Later, by Jalil |
| [#40](https://github.com/AliAliyev0/campusdesk/pull/40) | CD-29: Three acceptance tests for the main workflow | Ali | 2026-12-28 | Later, by Jalil |
| [#41](https://github.com/AliAliyev0/campusdesk/pull/41) | CD-35: Rollback rehearsal, health check and logs | Ali | 2026-12-28 | Later, by Jalil |
| [#42](https://github.com/AliAliyev0/campusdesk/pull/42) | CD-37: Bottleneck record and process improvement #2 | Ali | 2026-12-28 | Later, by Jalil |
| [#43](https://github.com/AliAliyev0/campusdesk/pull/43) | CD-40: Draft of the final report, demo plan and evidence index | Ali | 2026-12-28 | Later, by Jalil |
| [#44](https://github.com/AliAliyev0/campusdesk/pull/44) | CD-28: Admin view: list, filter, cancel, close and reopen rooms | Ali | 2026-12-28 | Later, by Jalil |
| [#45](https://github.com/AliAliyev0/campusdesk/pull/45) | CD-43: Redesign the student, admin and sign-in pages | Ali | 2026-12-28 | Later, by Jalil |
| [#46](https://github.com/AliAliyev0/campusdesk/pull/46) | CD-53: Record requirement change CR-2 (more features in v1.0.0) | Ali | 2026-12-28 | Later, by Jalil |
| [#47](https://github.com/AliAliyev0/campusdesk/pull/47) | CD-44: Show who cancelled a reservation and why | Ali | 2026-12-28 | Later, by Jalil |
| [#48](https://github.com/AliAliyev0/campusdesk/pull/48) | CD-45: Check in to a reservation | Ali | 2026-12-28 | Later, by Jalil |
| [#49](https://github.com/AliAliyev0/campusdesk/pull/49) | CD-46: Add room usage statistics and readable error pages | Ali | 2026-12-28 | Later, by Jalil |
| [#50](https://github.com/AliAliyev0/campusdesk/pull/50) | CD-47: Notify students about cancelled and upcoming reservations | Ali | 2026-12-28 | Approved by Jalil |
| [#51](https://github.com/AliAliyev0/campusdesk/pull/51) | CD-40: Record the v1.0.0 scope, the five new features and the merges without approval | Ali | 2026-12-28 | Approved by Jalil |
| [#52](https://github.com/AliAliyev0/campusdesk/pull/52) | CD-52: Show past and cancelled reservations on their own page | Ali | 2026-12-28 | Approved by Jalil |
| [#53](https://github.com/AliAliyev0/campusdesk/pull/53) | CD-49: Close one or all rooms for a period | Ali | 2026-12-28 | Approved by Jalil |
| [#54](https://github.com/AliAliyev0/campusdesk/pull/54) | CD-48: Show the effect of closing a room and inform the students | Ali | 2026-12-28 | Approved by Jalil |
| [#55](https://github.com/AliAliyev0/campusdesk/pull/55) | CD-50: Book the same time for up to four weeks | Ali | 2026-12-28 | Approved by Jalil |
| [#56](https://github.com/AliAliyev0/campusdesk/pull/56) | CD-51: Waiting list for a taken time | Ali | 2026-12-28 | Approved by Jalil |
| [#57](https://github.com/AliAliyev0/campusdesk/pull/57) | CD-54: Fix the bugs found in the later reviews | Ali | 2026-12-28 | Approved by Jalil |
| [#58](https://github.com/AliAliyev0/campusdesk/pull/58) | CD-38: Prepare the v1.0.0 acceptance and release notes | Ali | 2026-12-29 | Approved by Jalil |
| [#59](https://github.com/AliAliyev0/campusdesk/pull/59) | Flow metrics: daily WIP log | Ali | 2026-12-29 | Approved by Jalil |
| [#60](https://github.com/AliAliyev0/campusdesk/pull/60) | CD-40: Add the new members to the README team table | Ali | 2026-12-29 | Approved by Jalil |
| [#61](https://github.com/AliAliyev0/campusdesk/pull/61) | CD-33: Add installation guide and demo reset script | Tahircan | 2026-12-31 | Approved by Ali |
| [#62](https://github.com/AliAliyev0/campusdesk/pull/62) | CD-55: Campus view in 3D for students and facilities | Ali | 2026-12-29 | Approved by Jalil |
| [#63](https://github.com/AliAliyev0/campusdesk/pull/63) | CD-42: complete ended confirmed reservations | Tahircan | 2026-12-31 | Approved by Ali |
| [#64](https://github.com/AliAliyev0/campusdesk/pull/64) | Flow metrics: daily WIP log | Ali | 2026-12-31 | Approved by Jalil |
| [#65](https://github.com/AliAliyev0/campusdesk/pull/65) | CD-40: Update the final report, release notes and acceptance steps | Ali | 2026-12-31 | Approved by Jalil |
| [#66](https://github.com/AliAliyev0/campusdesk/pull/66) | CD-34: Document the timed technical setup trial | Jalil | 2026-12-31 | Approved by Ali |
| [#67](https://github.com/AliAliyev0/campusdesk/pull/67) | CD-40: Final documents for v1.0.0 | Ali | 2026-12-31 | Approved by Jalil |
| [#68](https://github.com/AliAliyev0/campusdesk/pull/68) | CD-41: Add cancellation confirmation step and fix closed room message | Tahircan, Furkan | 2026-12-31 | Approved by Ali |
| [#69](https://github.com/AliAliyev0/campusdesk/pull/69) | CD-39: Release v1.0.0 | Ali | 2026-12-31 | Approved by Jalil |
| [#70](https://github.com/AliAliyev0/campusdesk/pull/70) | CD-39: Record the data of release v1.0.0 | Ali | 2026-12-31 | Approved by Jalil |
| [#71](https://github.com/AliAliyev0/campusdesk/pull/71) | CD-56 to CD-62: New interface, university accounts, seats and admin panel | Jalil | 2027-01-01 | Approved by Ali |
| [#72](https://github.com/AliAliyev0/campusdesk/pull/72) | CD-56 to CD-62: Bring the current version to main | Jalil | 2027-01-01 | Approved by Ali |

## Appendix B: all work items

The owner is the person in charge of the item in Linear. Several people can have worked on it.

| Item | Title | Owner | Milestone or change | Pull requests | Status |
|---|---|---|---|---|---|
| CD-2 | Write and submit project proposal | Ali | 1 | #2 | Done |
| CD-3 | Client interview #1 and business rule values | Ali | 1 | – | Cancelled |
| CD-4 | Stakeholder analysis (student, admin, cleaning/security staff) | Jalil | 1 | #7, #8 | Done |
| CD-5 | Kanban policies, Definition of Done and flow-metric log | Ali | 1 | #1 | Done |
| CD-6 | Risk register | Ali | 1 | #4 | Done |
| CD-7 | Spring Boot skeleton with health endpoint and PostgreSQL | Jalil | 1 | #6 | Done |
| CD-8 | CI pipeline: build and test on every push and PR | Ali | 1 | #9, #10 | Done |
| CD-9 | Domain model: Room, Reservation, ReservationStatus | Jalil | 1 | #11 | Done |
| CD-10 | TDD: interval overlap rule (adjacent slots allowed) | Jalil | 1 | #12 | Done |
| CD-11 | TDD: invalid and maximum duration | Ali | 1 | #13, #14 | Done |
| CD-12 | TDD: opening hours rule | Jalil | 1 | #15 | Done |
| CD-13 | Availability view for a room and day (feature 1) | Jalil | 1 | #16 | Done |
| CD-14 | SRS v1 | Ali | 1 | #3 | Done |
| CD-15 | Use case and state diagrams | Ali | 1 | #5 | Done |
| CD-16 | Create reservation flow, API and UI (feature 2) | Jalil | 2 | #23 | Done |
| CD-17 | TDD: simultaneous requests guarded at database level | Jalil | 2 | #25 | Done |
| CD-18 | TDD: cancellation authority | Ali | 2 | #18 | Done |
| CD-19 | Cancellation flow; cancelled slot can be rebooked (feature 3) | Jalil | 2 | #27 | Done |
| CD-20 | Class diagram and two sequence diagrams (one failure path) | Jalil | 2 | #24 | Done |
| CD-21 | Interim progress report (due 2026-12-22) | Ali | 2 | #20, #31 | Done |
| CD-22 | Requirement change: per-student booking quota | Ali | 2 | #17 | Done |
| CD-23 | Implement booking quota rule with TDD and regression | Jalil | 2 | #28 | Done |
| CD-24 | Three integration tests for persistence and API | Ali | 2 | #21 | Done |
| CD-25 | Versioned Docker image and deploy to test environment | Ali | 2 | #19 | Done |
| CD-26 | Process improvement #1 with before/after evidence | Ali | 2 | #22, #30, #33 | Done |
| CD-27 | Client review #2: SRS and working increment | Ali | 2 | #29 | Done |
| CD-28 | Admin view: all reservations, cancel, close room (feature 4) | Ali | 3 | #44 | Done |
| CD-29 | Three acceptance scenarios for the main workflow | Ali | 3 | #40 | Done |
| CD-30 | Coverage ≥ 80 % on business rules (JaCoCo in CI) | Ali | 3 | #36 | Done |
| CD-31 | Fault-injection exercise on one rule | Ali | 3 | #37 | Done |
| CD-32 | Defect log with three analysed defects | Ali | 3 | #38 | Done |
| CD-33 | Setup guide, synthetic seed data and reset procedure | Tahircan | 3 | #61 | Done |
| CD-34 | Independent setup attempt and fixes | Ali | 3 | #66 | Done |
| CD-35 | Health check, logging and rollback rehearsal | Ali | 3 | #41 | Done |
| CD-36 | NFR measurement checks | Ali | 3 | #39 | Done |
| CD-37 | Process improvement #2 and bottleneck record | Ali | 3 | #42 | Done |
| CD-38 | Client acceptance review | Ali | 3 | #58 | Done |
| CD-39 | Release v1.0.0 and evidence index | Ali | 3 | #69, #70 | Done |
| CD-40 | Final report and 15-minute demo rehearsal | Ali | 3 | #43, #51, #60, #65, #67 | In progress |
| CD-41 | Ask before cancelling; message for a closed room | Furkan, Tahircan | PO review 2 | #68 | Done |
| CD-42 | Set ended reservations to Completed | Tahircan | PO review 2 | #63 | Done |
| CD-43 | Redesign of the student, admin and sign-in pages | Ali | Interface | #45 | Done |
| CD-44 | Reason of an admin cancellation | Ali | CR-2 | #47 | Done |
| CD-45 | Check-in | Ali | CR-2 | #48 | Done |
| CD-46 | Room usage statistics | Ali | CR-2 | #49 | Done |
| CD-47 | Notifications about cancelled and upcoming reservations | Ali | CR-2 | #50 | Done |
| CD-48 | Effect of closing a room, information for students | Ali | CR-2 | #54 | Done |
| CD-49 | Close rooms for a period | Ali | CR-2 | #53 | Done |
| CD-50 | Weekly reservations | Ali | CR-2 | #55 | Done |
| CD-51 | Waiting list | Ali | CR-2 | #56 | Done |
| CD-52 | Past and cancelled reservations | Ali | CR-2 | #52 | Done |
| CD-53 | Record of CR-2 | Ali | CR-2 | #46 | Done |
| CD-54 | Bugs found in the later reviews | Ali | Reviews | #57 | Done |
| CD-55 | Campus view in 3D | Ali | Interface | #62 | Done |
| CD-56 | Simple booking interface in place of the 3D view | Jalil | CR-3 | #71, #72 | Done |
| CD-57 | Turkish and English, light and dark theme | Jalil | CR-3 | #71, #72 | Done |
| CD-58 | Student accounts issued by the university | Jalil | CR-3 | #71, #72 | Done |
| CD-59 | Required sign-in and protection of accounts | Jalil | CR-3 | #71, #72 | Done |
| CD-60 | Separate admin panel at /admin | Jalil | CR-3 | #71, #72 | Done |
| CD-61 | Choose a seat in a room | Jalil | CR-3 | #71, #72 | Done |
| CD-62 | Booking limits and fixes from the full check | Jalil | CR-3 | #71, #72 | Done |
| CD-63 | Update SRS, acceptance tests and final report | Ali | CR-3 | #73, #74, #75 | Done |

CD-1, *Get familiar with Linear*, is not part of the plan and was cancelled. CD-34 and CD-63 belong to Ali on the board; Jalil did the timed setup trial (#66) and wrote the documents (#73).
