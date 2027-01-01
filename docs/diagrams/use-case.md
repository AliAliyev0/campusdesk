# Use Case Diagram — CampusDesk v1.1

Source of the use cases: SRS v1.3 (`docs/requirements/srs.md`), user requirements UR-1 … UR-22.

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

## Actors

| Actor | Description |
|---|---|
| Student | Authenticated user with role STUDENT. Has an account from the university. Books, cancels and checks in to own reservations. |
| Admin | Authenticated user with role ADMIN (facilities office). Manages reservations, rooms and student accounts in the admin panel. |
| Time (scheduler) | Secondary actor. When a reservation's end time has passed, its status becomes Completed (SRS A-5). When nobody checked in, the reservation is cancelled (SR-21). |

Cleaning and security staff are stakeholders affected by room use, but they do not use the system, so they are not actors.

## Use cases

| Use case | Actor | Requirements | Scenario |
|---|---|---|---|
| Log in | Student, Admin | SR-16, NFR-7 | — |
| View room availability | Student | UR-1, SR-1 | S-1 |
| Create reservation | Student | UR-2, UR-3, SR-2 … SR-8, SR-14, SR-18 | S-1 |
| Check business rules | (included) | SR-3 … SR-7, SR-14, SR-18; FS-1 | S-1 |
| View own reservations | Student | UR-4 | S-2 |
| Cancel own reservation | Student | UR-5, SR-9, SR-10, SR-12; FS-2, DT-1 | S-2 |
| View and filter all reservations | Admin | UR-6, SR-13, SR-15 | S-3 |
| Cancel any reservation | Admin | UR-7, SR-11, SR-12; DT-1 | S-3 |
| Close / reopen room | Admin | UR-8, UR-13, SR-14, SR-15, SR-24 | S-3 |
| Close rooms for a period | Admin | UR-14, SR-24, SR-25 | — |
| Mark reservation completed | Time | SR-17, A-5 | — |
| Check in | Student | UR-10, SR-21 | — |
| Release missed reservation | Time | SR-21 | — |
| View room usage | Admin | UR-11, SR-22, SR-15 | — |
| Read notifications | Student | UR-12, SR-23, SR-15 | — |
| Remind of reservation | Time | SR-23 | — |
| Create weekly reservations | Student | UR-15, SR-26 | — |
| Wait for a taken time | Student | UR-16, SR-27 | — |
| View past reservations | Student | UR-17, SR-28 | — |
| Choose a seat | Student | UR-18, SR-29 | S-4 |
| Choose own password | Student | UR-20, SR-33, SR-35; FS-3, DT-2 | S-4 |
| Manage student accounts | Admin | UR-19, SR-32, SR-34 | S-4 |
| Give a new temporary password | Admin | UR-20, SR-34 | S-4 |
| View own account | Student | UR-19, SR-38 | — |

**Changed with CR-3:** viewing availability includes *Log in*. Until v1.0.0 a visitor could see the free times without an account. *Choose a seat* extends *Create reservation* only in rooms with seats, and *Choose own password* extends *Log in* after the first sign-in or a reset.
