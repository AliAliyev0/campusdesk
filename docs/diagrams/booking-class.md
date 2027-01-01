# Booking class diagram

The class diagram shows the core of the booking: room, reservation, student account and the rules.
It started with the Milestone 1 service and grew with the HTTP entry point
([CD-16 / PR #23](https://github.com/AliAliyev0/campusdesk/pull/23)), the room lock (CD-17),
the daily quota (CD-23), and with CR-3 the seats, the booking period and the accounts
(CD-58, CD-61, CD-62). Notifications, closures and the waiting list of CR-2 are left out.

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

Every reservation belongs to exactly one room and holds one status. A room can
have zero or more reservations. The reservation stores its owner as
`studentUsername`, taken from the authenticated student session at booking time. This is the
`username` of the account. It is a name and not a foreign key, so the reservations made before
there were stored accounts stay valid. `seats` is 0 for a room that is booked as a whole;
`seat` is empty for such a reservation.
See [SRS SR-2–SR-8 and SR-17](../requirements/srs.md) and the
[state diagram](reservation-state.md).
