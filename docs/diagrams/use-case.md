# Use Case Diagram — CampusDesk v1.0

Source of the use cases: SRS v1.2 (`docs/requirements/srs.md`), user requirements UR-1 … UR-17.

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

    admin --- uc1
    admin --- uc5
    admin --- uc6
    admin --- uc7
    admin --- uc11
    admin --- uc14

    clock --- uc8
    clock --- uc10
    clock --- uc13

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
| Student | Authenticated user with role STUDENT. Books, cancels and checks in to own reservations. |
| Admin | Authenticated user with role ADMIN (facilities office). Manages all reservations and rooms. |
| Time (scheduler) | Secondary actor. When a reservation's end time has passed, its status becomes Completed (SRS A-5). When nobody checked in, the reservation is cancelled (SR-21). |

Cleaning and security staff are stakeholders affected by room use, but they do not use the system, so they are not actors.

## Use cases

| Use case | Actor | Requirements | Scenario |
|---|---|---|---|
| Log in | Student, Admin | SR-16, NFR-7 | — |
| View room availability | Student, Admin | UR-1, SR-1 | S-1 |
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

Viewing availability does not require login (no «include» Log in), so a student can check free rooms before signing in.
