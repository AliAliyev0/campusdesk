# Booking class diagram

The class diagram covers the Milestone 2 booking increment. The HTTP entry point is
implemented in [CD-16 / PR #23](https://github.com/AliAliyev0/campusdesk/pull/23).
The entities, relationships and opening-hours, duration, and overlap rules are
already present in the Milestone 1 service. The room lock (CD-17) and the daily quota (CD-23)
are included; the features of CR-2 are not.

```mermaid
classDiagram
    direction LR
    class Room {
        +Long id
        +String name
        +boolean open
    }
    class Reservation {
        +Long id
        +String studentUsername
        +LocalDate date
        +LocalTime startTime
        +LocalTime endTime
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
        +reserve(room, studentUsername, date, start, end) Reservation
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
    class DailyBookingQuota {
        +lock(studentUsername, dates)
        +check(studentUsername, date)
    }

    Room "1" <-- "0..*" Reservation : room
    Reservation "0..*" --> "1" ReservationStatus : status
    ReservationController --> RoomRepository : resolves room
    ReservationController --> ReservationBookingService : creates booking
    ReservationBookingService --> DurationRule
    ReservationBookingService --> OpeningHoursRule
    ReservationBookingService --> DailyBookingQuota
    ReservationBookingService --> RoomRepository : locks room
    ReservationBookingService --> ReservationRepository
    DailyBookingQuota --> ReservationRepository : locks and counts
    ReservationBookingService ..> Reservation : creates and confirms
    RoomRepository ..> Room : loads
    ReservationRepository ..> Reservation : persists
```

Every reservation belongs to exactly one room and holds one status. A room can
have zero or more reservations. The reservation stores its owner as
`studentUsername`, taken from the authenticated student session at booking time.
See [SRS SR-2–SR-8 and SR-17](../requirements/srs.md) and the
[state diagram](reservation-state.md).
