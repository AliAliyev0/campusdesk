# Booking sequence diagrams

These sequences describe the CD-16 HTTP flow from
[PR #23](https://github.com/AliAliyev0/campusdesk/pull/23) and use
[SRS scenario S-1](../requirements/srs.md) and form specification FS-1. The two locks
were added later: the room lock with CD-17 (SR-7), the lock per student and day with CD-23 (SR-19).
The booking period, the seat and the check for another room came with CR-3 (SR-29 to SR-31).
The student is signed in and the page already has the session's CSRF token.

## Successful booking

```mermaid
sequenceDiagram
    actor Student
    participant Browser as Student page
    participant Security as Spring Security
    participant Controller as ReservationController
    participant Rooms as RoomRepository
    participant Booking as ReservationBookingService
    participant Quota as DailyBookingQuota
    participant Reservations as ReservationRepository
    participant Database as PostgreSQL

    Student->>Browser: Select a free interval and confirm
    Browser->>Security: POST /api/reservations with session and CSRF token
    Security->>Controller: Pass request and authenticated student
    Controller->>Rooms: findById(roomId)
    Rooms->>Database: Load room
    Database-->>Rooms: Room
    Rooms-->>Controller: Room
    Controller->>Booking: reserve(room, seat, studentName, date, start, end)
    Booking->>Booking: Check duration and opening hours
    Booking->>Quota: lock(studentName, date)
    Quota->>Database: Lock the row for this student and date
    Booking->>Rooms: findForBookingById(roomId)
    Rooms->>Database: Lock the room row
    Note over Booking,Database: Other bookings of this student and day, or of this room, wait until the transaction ends
    Booking->>Booking: Check the seat, that the room is open, the day is at most 60 days ahead and the time is not over
    Booking->>Quota: check(studentName, date)
    Quota->>Database: Count confirmed reservations of the day
    Database-->>Quota: Fewer than 2
    Booking->>Reservations: Find confirmed overlaps of the room or the seat
    Reservations->>Database: Query same room and date
    Database-->>Reservations: No overlap
    Reservations-->>Booking: Empty result
    Booking->>Reservations: Does the student have another room at this time?
    Reservations-->>Booking: No
    Booking->>Booking: Create Requested and transition to Confirmed
    Booking->>Reservations: Save confirmed reservation
    Reservations->>Database: Insert reservation
    Database-->>Reservations: Reservation ID
    Reservations-->>Booking: Persisted reservation
    Booking-->>Controller: Confirmed reservation after transaction commits
    Controller-->>Browser: 201 Created with ID and Confirmed status
    Browser-->>Student: Show confirmation and refresh the day's availability
```

The locks are always taken in the same order, first student and day, then the room,
so two requests cannot wait for each other. The second of two simultaneous requests
gets the room only after the first has committed. It then finds the overlap and is
rejected, as shown below.

The diagrams leave out closed days, the reminder and the waiting list (CR-2).

## Rejected booking — overlapping interval

A confirmed 10:00–11:00 booking already exists for the same room and date.
The student submits 10:30–11:30, for example from a schedule loaded before
another student booked the interval.

```mermaid
sequenceDiagram
    actor Student
    participant Browser as Student page
    participant Security as Spring Security
    participant Controller as ReservationController
    participant Rooms as RoomRepository
    participant Booking as ReservationBookingService
    participant Quota as DailyBookingQuota
    participant Reservations as ReservationRepository
    participant Database as PostgreSQL

    Student->>Browser: Request 10:30–11:30
    Browser->>Security: POST /api/reservations with session and CSRF token
    Security->>Controller: Pass request and authenticated student
    Controller->>Rooms: findById(roomId)
    Rooms->>Database: Load room
    Database-->>Rooms: Room
    Rooms-->>Controller: Room
    Controller->>Booking: reserve(room, no seat, studentName, date, 10:30, 11:30)
    Booking->>Booking: Check duration and opening hours
    Booking->>Quota: lock(studentName, date)
    Quota->>Database: Lock the row for this student and date
    Booking->>Rooms: findForBookingById(roomId)
    Rooms->>Database: Lock the room row
    Note over Booking,Database: Other bookings of this student and day, or of this room, wait until the transaction ends
    Booking->>Booking: Check the seat, that the room is open, the day is at most 60 days ahead and the time is not over
    Booking->>Quota: check(studentName, date)
    Quota->>Database: Count confirmed reservations of the day
    Database-->>Quota: Fewer than 2
    Booking->>Reservations: Find confirmed overlap
    Reservations->>Database: Query same room and date
    Database-->>Reservations: Confirmed booking at 10:00–11:00
    Reservations-->>Booking: Conflicting reservation
    Booking-->>Controller: ReservationOverlapException
    Note over Booking,Database: The transaction rolls back, both locks are released and nothing is stored
    Controller-->>Browser: 409 Conflict with the occupied interval
    Browser-->>Student: Show Room is already booked 10:00–11:00 and refresh availability
```

Adjacent reservations are valid because the overlap test uses strict comparisons
on both ends (SR-6). The request and response examples cover SR-2, SR-6, and SR-8.

## First sign-in with a temporary password

Scenario S-4 and form specification FS-3 (CD-58). The student cannot do anything else
before choosing a password.

```mermaid
sequenceDiagram
    actor Admin as Facilities office
    actor Student
    participant Filter as AccountStateFilter
    participant Service as AccountService
    participant Database as PostgreSQL

    Admin->>Service: Create account (number, name, e-mail)
    Service->>Database: Store BCrypt hash, "must choose a password"
    Service-->>Admin: Temporary password, shown once
    Admin-->>Student: Hands over the temporary password
    Student->>Filter: Sign in, then open any page
    Filter-->>Student: Only the page "Choose your password"
    Student->>Service: Temporary password and new password
    alt New password breaks a rule
        Service-->>Student: Reason, nothing is changed
    else All rules hold
        Service->>Database: Store the new hash, remove the mark
        Service-->>Student: All pages are open
    end
```
