# Software Requirements Specification — CampusDesk

| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | 2026-12-13 | Ali Aliyev (PO) | First version (CD-14) |
| 1.1 | 2026-12-15 | Ali Aliyev (PO) | CR-1: per-student daily booking quota — new SR-19, updated SR-8, S-1, §1.5 (CD-22) |
| 1.2 | 2026-12-28 | Ali Aliyev (PO) | CR-2: more features in v1.0.0 — new UR-9 to UR-17, SR-20 to SR-28 (CD-53) |
| 1.3 | 2027-01-01 | Jalil Guliyev | CR-3: seats, accounts issued by the university, admin panel, booking limits, two languages — new UR-18 to UR-22, SR-29 to SR-39, scenario S-4, FS-3, DT-2, §9; updated SR-1, SR-2, SR-6 to SR-8, SR-15, SR-16, SR-22, SR-27 (CD-63) |

## 1. Introduction

### 1.1 Purpose
This document specifies the requirements for CampusDesk v1.1.0 (SRS version 1.3), a web system for reserving study rooms and laboratories. It is the reference for design, implementation, testing and acceptance.

### 1.2 Scope
In scope: availability view, creating a reservation, cancelling a reservation and an admin view (list, cancel, close room). Added by CR-2: cancellation reasons, check-in, usage statistics, notifications in the application, information about closed rooms, closing rooms for a period, weekly reservations, a waiting list and a page with past reservations. Added by CR-3: seats in a room, student accounts issued by the university, a separate admin panel, a limit on how far ahead and how many rooms at once a student can book, and pages in Turkish and English. Out of scope: single sign-on with the university account, e-mail and push messages, equipment search and a mobile app.

### 1.3 Client and sources
The client role is the facilities office of a university, for example of its library or a laboratory building. There is no external client. The team acts as the client; client decisions are made by the Product Owner (Ali) and recorded with a date. Requirement sources used below:

| Source code | Meaning |
|---|---|
| TOPIC | Course project topic 1 (study room & lab reservation) |
| PROP | Project proposal, `docs/proposal.md` |
| PO-2026-12-13 | Product Owner decision of 2026-12-13 (this document) |
| CR-1 | Change request CR-1, `change-log.md` (approved 2026-12-15) |
| CR-2 | Change request CR-2, `change-log.md` (scope approved 2026-12-28) |
| CR-3 | Change request CR-3, `change-log.md` (approved 2027-01-01) |

### 1.4 Glossary

| Term | Definition |
|---|---|
| Room | A study room or laboratory that can be reserved. A room is *open* or *closed*. |
| Seat | A numbered place in a room. A room with seats is booked by seat; a room without seats is booked as a whole. |
| Reservation | A booking of one room, or of one seat in a room with seats, for one continuous time interval on one day. |
| Slot | A time interval `[start, end)`; the end time is not part of the slot, so 10:00–11:00 and 11:00–12:00 do not overlap. |
| Student | A user with the role STUDENT. The account is created by the facilities office with the student number of the university. |
| Temporary password | A password made by the system for the first sign-in or after a reset. It only opens the page on which the student chooses an own password. |
| Admin | A user with the role ADMIN (facilities office). Works in the admin panel, `/admin`. |
| Opening hours | 08:00–22:00 local time, every day. |

### 1.5 Business rule values (PO decision 2026-12-13)

| Rule | Value |
|---|---|
| Opening hours | 08:00–22:00 |
| Maximum duration | 2 hours (exactly 2 h is allowed) |
| Minimum duration | End must be after start |
| Overlap | Not allowed for Confirmed reservations of the same room or, in a room with seats, of the same seat (CR-3); adjacent slots allowed |
| Seats (CR-3) | Computer Lab 12, Study Room B 4, Study Room A none: it is booked as a whole |
| Booking period (CR-3) | From today until 60 days ahead, the last day included |
| Rooms at the same time (CR-3) | One reservation per student at any moment, in all rooms together |
| Student cancellation deadline | Until 1 hour before the start time |
| Admin cancellation | Always allowed |
| Closed room | Accepts no new reservations; existing reservations are kept |
| Reservations in the past | Not allowed |
| Booking quota (CR-1, v1.1) | At most 2 Confirmed reservations per student per day |
| Check-in period (CR-2, confirmed 2026-12-28) | From 15 minutes before until 15 minutes after the start, both included. A shorter reservation can be checked in to until just before its end (CD-54) |
| No check-in (CR-2, confirmed 2026-12-28) | The reservation is cancelled with the reason "No check-in" and the room becomes free |
| Reminder (CR-2, confirmed 2026-12-28) | 2 hours before the start, while the student can still cancel |
| Weekly reservations (CR-2, confirmed 2026-12-28) | At most 4 weeks; all chosen weeks are booked or none |
| Waiting list (CR-2, confirmed 2026-12-28) | All waiting students are notified; the first to book gets the time |
| Student number (CR-3) | 4 to 20 characters with at least one digit; one account per number and per e-mail address |
| Own password (CR-3) | At least 8 characters; not the current password, the student number or the e-mail address |
| Wrong passwords (CR-3) | After 10 in a row the account has to wait 5 minutes; a browser that has signed in to it before is counted on its own |

### 1.6 Reservation statuses

| Status | Meaning | Allowed next status |
|---|---|---|
| Requested | Created, being validated | Confirmed (all rules pass) or rejected (not stored) |
| Confirmed | Valid, holds the slot | Cancelled, Completed |
| Cancelled | Cancelled by the student, by an admin, or because nobody checked in (SR-21); frees the slot | — (final) |
| Completed | End time has passed | — (final) |

## 2. User requirements

Classification: F = functional, NF = non-functional. Priority: MoSCoW (M = Must, S = Should, C = Could). Status of all requirements: **Approved**. *Proposed* means that a rule value in §1.5 still needs the PO's confirmation.

| ID | Statement | Class | Source | Rationale | Priority | Depends on | Status | Version | Verification |
|---|---|---|---|---|---|---|---|---|---|
| UR-1 | A student shall be able to see which time slots of a selected room are free and which are booked on a selected day. | F | TOPIC, PROP REQ-1 | Students cannot see availability today without walking to the room. | M | — | Approved | 1.0 | Acceptance test AT-1 |
| UR-2 | A student shall be able to reserve a free time slot in a room. | F | TOPIC | Core purpose of the system. | M | UR-1 | Approved | 1.0 | Acceptance test AT-1 |
| UR-3 | A student shall be told why a reservation request was rejected. | F | PROP REQ-2 | Without a reason the student cannot choose a valid slot. | M | UR-2 | Approved | 1.0 | Acceptance test AT-2 |
| UR-4 | A student shall be able to see a list of their own reservations. | F | PO-2026-12-13 | Students need to find a reservation in order to cancel it. | S | UR-2 | Approved | 1.0 | Demo / UI test |
| UR-5 | A student shall be able to cancel their own reservation so that others can use the room. | F | TOPIC | Reduces rooms that are booked but empty. | M | UR-2 | Approved | 1.0 | Acceptance test AT-3 |
| UR-6 | An admin shall be able to see and filter all reservations. | F | TOPIC | Facilities office needs an overview. | M | UR-2 | Approved | 1.0 | Integration test, demo |
| UR-7 | An admin shall be able to cancel any reservation. | F | TOPIC | Resolve conflicts and misuse. | M | UR-6 | Approved | 1.0 | Unit test (SR-11) |
| UR-8 | An admin shall be able to close a room so that it cannot be reserved (e.g. maintenance). | F | TOPIC | Rooms are sometimes unavailable. | M | UR-6 | Approved | 1.0 | Unit + integration test (SR-14) |
| UR-9 | A student shall be able to see that an admin cancelled their reservation, and why. | F | CR-2 | The student otherwise does not know what happened. | M | UR-7 | Approved | 1.2 | See SR-20 |
| UR-10 | A student shall be able to confirm that they have arrived, and an admin shall be able to see it. | F | CR-2 | Students who do not come block the room. | S | UR-2 | Approved | 1.2 | See SR-21 |
| UR-11 | An admin shall be able to see how much each room is used. | F | CR-2 | The facilities office plans with real figures. | S | UR-6 | Approved | 1.2 | See SR-22 |
| UR-12 | A student shall be notified when an admin cancels their reservation and before a reservation starts. | F | CR-2 | The student should not have to look for changes. | S | UR-9 | Approved | 1.2 | See SR-23 |
| UR-13 | A student with an upcoming reservation shall be informed when the room is closed. | F | CR-2 | Existing reservations are kept, but the student needs to know. | S | UR-8, UR-12 | Approved | 1.2 | See SR-24 |
| UR-14 | An admin shall be able to close one or all rooms for a period. | F | CR-2 | Holidays and exam weeks affect many days at once. | S | UR-8 | Approved | 1.2 | See SR-25 |
| UR-15 | A student shall be able to reserve the same room and time for several weeks at once. | F | CR-2 | Groups meet weekly. | C | UR-2 | Approved | 1.2 | See SR-26 |
| UR-16 | A student shall be able to join a waiting list for a taken time. | F | CR-2 | Cancelled times are otherwise easily missed. | C | UR-2, UR-12 | Approved | 1.2 | See SR-27 |
| UR-17 | A student shall be able to see their past and cancelled reservations on one page. | F | CR-2 | The current list shows them only in a folded section. | C | UR-4 | Approved | 1.2 | See SR-28 |
| UR-18 | A student shall be able to choose a seat in a room that has seats, while other students use the other seats. | F | CR-3 | One student should not block a laboratory with 12 computers. | M | UR-2 | Approved | 1.3 | See SR-29 |
| UR-19 | The facilities office shall be able to give every student an account with the student number of the university, and to withdraw it. | F | CR-3 | Only students of the university may book; nobody registers alone. | M | — | Approved | 1.3 | See SR-32, SR-34 |
| UR-20 | A student shall be able to sign in with the student number and a password that only the student knows, and to get a new one when it is forgotten, without losing reservations. | F | CR-3 | The office hands out the first password, so it must not stay valid. | M | UR-19 | Approved | 1.3 | See SR-33, SR-34 |
| UR-21 | The facilities office shall work in a panel that is separate from the pages of the students. | F | CR-3 | Students should not meet functions they cannot use. | S | UR-6 | Approved | 1.3 | See SR-36 |
| UR-22 | A user shall be able to use the pages in Turkish or English, in a light or dark theme, and on a phone. | F | CR-3 | Students of the university read both languages and often use a phone. | S | — | Approved | 1.3 | See SR-37 |

## 3. System requirements

| ID | Statement | Class | Source | Rationale | Priority | Depends on | Status | Version | Verification |
|---|---|---|---|---|---|---|---|---|---|
| SR-1 | For a given room and date the system shall return to a signed-in user the day from 08:00 to 22:00 with every Confirmed reservation marked as booked; Cancelled reservations shall be shown as free. In a room with seats a time is booked only when no seat is free, and the number of free seats shall be shown. | F | UR-1, UR-18 | Availability must reflect only reservations that hold the slot. | M | SR-12, SR-16 | Approved | 1.3 | Integration test |
| SR-2 | The system shall accept a reservation request with room, date, start time, end time and, in a room with seats, the seat from an authenticated student, and on success store it with status Confirmed and the student as owner. | F | UR-2, UR-18 | Defines the booking input and result. | M | SR-16 | Approved | 1.3 | Unit + integration test |
| SR-3 | The system shall reject a request whose end time is before or equal to its start time. | F | UR-2, §1.5 | An empty or negative interval is meaningless. | M | SR-2 | Approved | 1.0 | Unit test (TDD, CD-11) |
| SR-4 | The system shall reject a request longer than 2 hours; a request of exactly 2 hours shall be accepted. | F | §1.5 | Fair use of rooms. | M | SR-2 | Approved | 1.0 | Unit test (TDD, CD-11) |
| SR-5 | The system shall reject a request that starts before 08:00 or ends after 22:00; a start at 08:00 and an end at 22:00 shall be accepted. | F | §1.5 | Rooms are only open during opening hours. | M | SR-2 | Approved | 1.0 | Unit test (TDD, CD-12) |
| SR-6 | The system shall reject a request that overlaps a Confirmed reservation of the same room, where two slots overlap when `newStart < existingEnd` and `newEnd > existingStart`. Adjacent slots shall be accepted. In a room with seats the rule applies to each seat. | F | UR-2, UR-18, PROP REQ-2 | Prevents double bookings. | M | SR-2 | Approved | 1.3 | Unit test (TDD, CD-10), form spec FS-1 |
| SR-7 | When two or more requests for overlapping slots of the same room, or of the same seat in a room with seats, arrive at the same time, at most one shall be stored as Confirmed; this shall be enforced by the database (constraint or lock), not only by application code. | F | UR-2 | Application checks alone allow a race condition. | M | SR-6 | Approved | 1.3 | Concurrent integration tests (CD-17, CD-61) |
| SR-8 | When a request is rejected, the system shall return a message that names the violated rule, and no reservation shall be stored. | F | UR-3 | The student needs the reason; rejected data must not hold a slot. | M | SR-3…SR-7, SR-14, SR-18, SR-19, SR-25, SR-29 to SR-31 | Approved | 1.3 | Unit + acceptance test (AT-2) |
| SR-9 | The owner of a Confirmed reservation shall be able to cancel it until 1 hour before its start time. | F | UR-5, §1.5 | Gives others a fair chance to rebook. | M | SR-2 | Approved | 1.0 | Unit test (TDD, CD-18), form spec FS-2, DT-1 |
| SR-10 | The system shall reject a cancellation by a student who is not the owner, and a cancellation by the owner later than 1 hour before the start time. | F | UR-5, §1.5 | Students must not cancel others' bookings; late cancellations waste the slot. | M | SR-9 | Approved | 1.0 | Unit test (TDD, CD-18), DT-1 |
| SR-11 | An admin shall be able to cancel any Confirmed reservation at any time. | F | UR-7 | Admin resolves conflicts and misuse. | M | SR-16 | Approved | 1.0 | Unit test (TDD, CD-18), DT-1 |
| SR-12 | A successful cancellation shall set the status to Cancelled, and the slot shall then be available for a new reservation. | F | UR-5 | Cancelled bookings must not block the room. | M | SR-9, SR-11 | Approved | 1.0 | Acceptance test AT-3 |
| SR-13 | The system shall list all reservations to an admin and allow filtering by room, date and status. | F | UR-6 | Overview for the facilities office. | M | SR-16 | Approved | 1.0 | Integration test |
| SR-14 | An admin shall be able to close and reopen a room. While a room is closed the system shall reject every new reservation for it; existing reservations are kept. | F | UR-8, §1.5 | Maintenance and events. Existing bookings are handled by the admin case by case. | M | SR-16 | Approved | 1.0 | Unit + integration test |
| SR-15 | The system shall deny admin functions (SR-11, SR-13, SR-14) to everyone who is not signed in to the admin panel, with HTTP 401. A signed-in student counts as not signed in there. (Until v1.0.0: HTTP 403.) | F | UR-6…UR-8 | Only the facilities office may manage rooms. | M | SR-16, SR-36 | Approved | 1.3 | Integration test |
| SR-16 | The system shall authenticate users with a username and password and assign each user the role STUDENT or ADMIN. A student signs in with the student number. Every page and all room data shall need a sign-in. The demo profile creates one synthetic student and one admin. | F | PROP §6, UR-19 | Ownership and admin rights need an identity; SSO is deferred. | M | SR-32 | Approved | 1.3 | Integration test |
| SR-17 | The system shall only allow the status transitions defined in §1.6; any other transition shall be rejected. | F | §1.6 | Keeps reservation data consistent. | M | — | Approved | 1.0 | Unit test (CD-9) |
| SR-18 | The system shall reject a request whose start time is in the past. | F | PO-2026-12-13 | Past slots cannot be used. | S | SR-2 | Approved | 1.0 | Unit test |
| SR-19 | The system shall reject a request when the student already holds 2 Confirmed reservations on the same date (any room). Cancelled and Completed reservations do not count. | F | CR-1 | A few students booked most popular slots; the quota keeps rooms available to more students. | M | SR-2, SR-12 | Approved | 1.1 | Unit test (TDD, CD-23) + regression suite |
| SR-20 | The system shall require a reason when an admin cancels a reservation: maintenance or defect, exam or event, rule violation, or other with a note. It shall show the owner that the admin cancelled the reservation, and the reason. | F | UR-9 | The reason must be recorded when it is known. | M | SR-11, SR-12 | Approved | 1.2 | Automated tests (CD-44) |
| SR-21 | The system shall accept a check-in from the owner within the check-in period (§1.5) and show its time to the admin. A reservation without check-in shall be handled as stated in §1.5. | F | UR-10, §1.5 | Frees rooms that nobody uses. | S | SR-2, SR-17 | Approved | 1.2 | Automated tests (CD-45) |
| SR-22 | The system shall show an admin, per room and period, the booked hours, their share of the opening hours, the number of Confirmed, Completed and Cancelled reservations, and the booked share of all rooms per weekday and hour. Booked hours count Confirmed and Completed reservations; opening hours are 14 hours for each day of the period. In a room with seats every seat counts on its own. All figures shall be calculated from stored reservations. | F | UR-11 | Estimated figures would mislead planning. | S | SR-13, SR-15 | Approved | 1.3 | Automated tests (CD-46) |
| SR-23 | The system shall create a notification for the owner when an admin cancels a reservation and at the reminder time (§1.5). A reservation made after its reminder time gets no reminder, and a reminder is no longer shown once the reservation is cancelled or over. It shall show unread notifications after sign-in, only to their owner. | F | UR-12, §1.5 | Works without e-mail. | S | SR-20 | Approved | 1.2 | Automated tests (CD-47) |
| SR-24 | Before a room is closed the system shall show the admin the number of upcoming reservations in it. After closing it shall notify their owners. | F | UR-13 | The admin sees the effect before deciding. | S | SR-14, SR-23 | Approved | 1.2 | Automated tests (CD-48) |
| SR-25 | An admin shall be able to close one or all rooms from a first to a last day, with a reason, and remove the closure. The system shall reject every new reservation on a closed day. | F | UR-14 | Avoids closing and reopening by hand. | S | SR-14 | Approved | 1.2 | Automated tests (CD-49) |
| SR-26 | The system shall create weekly reservations up to the maximum number of weeks (§1.5). Each one shall pass all booking rules, and weeks that are not possible shall be shown before the student confirms. | F | UR-15, §1.5 | A series must not bypass the rules. | C | SR-2 to SR-8, SR-19 | Approved | 1.2 | Automated tests (CD-50) |
| SR-27 | The system shall keep a waiting list per room and time in the order of joining, and act as stated in §1.5 when the time becomes free. In a room with seats the list opens when no seat is free, and the time counts as free when any seat is. | F | UR-16, §1.5 | Fair order. | C | SR-12, SR-23 | Approved | 1.3 | Automated tests (CD-51) |
| SR-28 | The system shall list a student's own past and cancelled reservations, newest first, with room, time, status and cancellation reason. | F | UR-17 | Students can check what happened. | C | SR-20 | Approved | 1.2 | Automated tests (CD-52) |
| SR-29 | For each room the system shall store the number of seats; 0 means that the room is booked as a whole. In a room with seats it shall reject a request without a seat ("Choose a seat."), with a seat that does not exist ("This room does not have this seat."), and a second seat of the same student at an overlapping time. A reservation without a seat that was made before this rule shall hold all seats. | F | UR-18, §1.5 | Several students can use a laboratory at the same time. | M | SR-2, SR-6 | Approved | 1.3 | Automated tests (CD-61) |
| SR-30 | The system shall reject a request for a day more than 60 days ahead; the 60th day shall be accepted. | F | CR-3, §1.5 | Without a limit a room could be booked for any year. | S | SR-2 | Approved | 1.3 | Automated test (CD-62) |
| SR-31 | The system shall reject a request when the student already has a Confirmed reservation in another room at an overlapping time. | F | CR-3, §1.5 | Nobody can use two rooms at once. | S | SR-2, SR-19 | Approved | 1.3 | Automated tests (CD-62) |
| SR-32 | The system shall let the admin create student accounts with student number, name and university e-mail address, one at a time or from a list of up to 100 lines. A list shall create all accounts or none. There shall be no registration page. | F | UR-19, §1.5 | The university decides who is a student. | M | SR-16 | Approved | 1.3 | Automated tests (CD-58) |
| SR-33 | The system shall create a random temporary password, show it once to the admin, and open no other page or function to the student before the student has chosen a password that follows §1.5. | F | UR-20 | The office knows the first password, but must not know the final one. | M | SR-32 | Approved | 1.3 | Automated tests (CD-58), FS-3, DT-2 |
| SR-34 | The system shall let the admin give a student a new temporary password, and deactivate and activate an account. Both a new temporary password and a deactivation shall end the student's sign-ins. Reservations and details shall be kept. | F | UR-19, UR-20 | Students forget passwords and leave the university. | M | SR-33 | Approved | 1.3 | Automated tests (CD-58) |
| SR-35 | The system shall pause the sign-in to an account as stated in §1.5 after too many wrong passwords. A stranger's attempts shall not keep out the owner who uses a browser that has signed in to this account before. When a student changes the password, all other sign-ins of the student shall end. | F | UR-20, §1.5 | Student numbers can be guessed, so passwords must not be tried without limit. | M | SR-16 | Approved | 1.3 | Automated tests (CD-59) |
| SR-36 | The admin panel shall have its own address and sign-in page. Student accounts shall be rejected there, and the admin account on the page of the students. Both sign-ins can be open in one browser, and signing out of one shall not end the other. | F | UR-21 | Two kinds of users with different tasks. | S | SR-16 | Approved | 1.3 | Automated tests (CD-60) |
| SR-37 | Every page shall offer Turkish and English and a light and a dark theme, and the browser shall remember the choice. | F | UR-22 | Students read both languages. | S | — | Approved | 1.3 | Automated file check, trial by hand (CD-57) |
| SR-38 | A student shall be able to see the own account details, and to enter or remove a phone number. The number shall be shown only to the student and to the admin. | F | UR-19, CR-3 | The office may have to reach a student; other students must not see the number. | C | SR-32 | Approved | 1.3 | Automated tests (CD-58) |
| SR-39 | The system shall set a Confirmed reservation to Completed after its end time. | F | A-5 | Until now only an assumption; the rule is implemented since CD-42. | S | SR-17 | Approved | 1.3 | Automated tests (CD-42) |

## 4. Non-functional requirements

| ID | Statement | Class | Source | Rationale | Priority | Depends on | Status | Version | Verification |
|---|---|---|---|---|---|---|---|---|---|
| NFR-1 | Performance: the availability request (SR-1) shall respond within 1 s for 95 % of requests with 50 concurrent users on the test environment. | NF | PROP REQ-3 | Students check availability often. | S | SR-1 | Approved | 1.0 | Load test (CD-36) |
| NFR-2 | Performance: a reservation request (SR-2) shall respond within 2 s for 95 % of requests with 20 concurrent users on the test environment. | NF | PO-2026-12-13 | Booking must feel immediate. | S | SR-2 | Approved | 1.0 | Load test (CD-36) |
| NFR-3 | Integrity: in a test of 100 simultaneous requests for the same slot, exactly 1 reservation shall be Confirmed, in 10 out of 10 runs. In a room with seats the same holds for one seat. | NF | UR-2 | Double booking is the main problem we solve. | M | SR-7 | Approved | 1.0 | Concurrent integration test (CD-17) |
| NFR-4 | Usability: a first-time student shall complete a booking within 2 minutes without help; measured with at least 3 test users. | NF | PO-2026-12-13 | The system must be faster than walking to the room. | S | UR-2 | Approved | 1.0 | Usability check (CD-36) |
| NFR-5 | Maintainability: line coverage of the business rule code shall be at least 80 %, reported by JaCoCo in CI. | NF | PO-2026-12-13 | Rules are the most critical code. | M | — | Approved | 1.0 | CI coverage report (CD-30) |
| NFR-6 | Deployability: a new person shall start the release with Docker Compose by following the setup guide in at most 15 minutes. | NF | PO-2026-12-13 | Course release must be reproducible. | S | — | Approved | 1.0 | Independent setup attempt (CD-34) |
| NFR-7 | Security: passwords shall be stored only as BCrypt hashes; no plain-text password shall appear in the database or logs. | NF | SR-16 | Protects user accounts. | M | SR-16 | Approved | 1.0 | Code review + database inspection |

## 5. Scenarios

### S-1 Student books a room (UR-1, UR-2, UR-3)
- **Actor:** Student (Aylin), logged in.
- **Precondition:** Study Room A is open; tomorrow it has one Confirmed reservation 10:00–11:00.
- **Normal flow:**
  1. Aylin selects Study Room A and tomorrow's date.
  2. The system shows 08:00–22:00 with 10:00–11:00 booked and the rest free (SR-1).
  3. Aylin selects 11:00–12:30 and confirms.
  4. The system checks: end after start (SR-3), 1.5 h ≤ 2 h (SR-4), within opening hours (SR-5), no overlap — 11:00 is adjacent (SR-6), not in the past (SR-18), room open (SR-14).
  5. The system stores the reservation as Confirmed (SR-2) and shows it in Aylin's list (UR-4).
- **Alternative / failure flows:**
  - 3a. Aylin selects 10:30–11:30 → rejected with "Room is already booked 10:00–11:00"; nothing is stored (SR-6, SR-8).
  - 3b. Aylin selects 12:00–14:30 → rejected with "Maximum duration is 2 hours" (SR-4).
  - 3c. Aylin already holds 2 Confirmed reservations tomorrow → rejected with "Daily booking limit reached (2 per day)"; nothing is stored (SR-19, SR-8).
  - 3d. Aylin chooses a day 61 days ahead → rejected with "Rooms can be booked at most 60 days ahead" (SR-30).
  - 3e. Aylin has a seat in the Computer Lab at 11:00 → rejected with "You already have a booking in another room at this time" (SR-31).
  - 4a. Another student books 11:00–12:00 at the same moment → only one of the two is Confirmed; the other receives the overlap message (SR-7).
- **Postcondition:** At most one Confirmed reservation holds any part of a slot.

### S-2 Student cancels a reservation (UR-5)
- **Actor:** Student (Aylin), owner of a Confirmed reservation tomorrow 11:00–12:30.
- **Precondition:** The current time is at least 1 hour before 11:00.
- **Normal flow:**
  1. Aylin opens her reservation list and selects the reservation.
  2. She chooses *Cancel* and confirms.
  3. The system checks she is the owner and the deadline has not passed (SR-9).
  4. The status becomes Cancelled and the slot is shown as free (SR-12, SR-1).
  5. Another student books 11:00–12:00 successfully.
- **Alternative / failure flows:**
  - 3a. It is 10:15 on the day → rejected with "Cancellation is only possible until 1 hour before start" (SR-10).
  - 3b. Student Mehmet tries to cancel Aylin's reservation → rejected with "You can only cancel your own reservations" (SR-10).
- **Postcondition:** The reservation is Cancelled and the slot can be rebooked, or nothing changed and the reason was shown.

### S-3 Admin closes a room (UR-6, UR-7, UR-8)
- **Actor:** Admin (facilities office).
- **Precondition:** Lab 2 is open and has two Confirmed reservations next Monday.
- **Normal flow:**
  1. The admin filters reservations by room Lab 2 and next Monday (SR-13).
  2. The admin cancels both reservations with the reason "Room maintenance or defect" (SR-20); no deadline applies to admins (SR-11). Their owners see the reason.
  3. The admin closes Lab 2 (SR-14).
  4. A student tries to book Lab 2 → rejected with "Room is closed" (SR-14, SR-8).
  5. After maintenance the admin reopens Lab 2 and bookings are accepted again.
- **Alternative / failure flows:**
  - 1a. A student calls the admin endpoint → HTTP 401 (SR-15).
- **Postcondition:** No new reservation exists for Lab 2 while it is closed.

### S-4 New student signs in for the first time and books a seat (UR-18, UR-19, UR-20)
- **Actors:** Admin (facilities office); student (Mehmet).
- **Precondition:** Mehmet has a student number and an e-mail address of the university, but no account.
- **Normal flow:**
  1. The admin opens *Students* in the admin panel and enters number, name and e-mail address (SR-32).
  2. The system creates the account and shows the temporary password once (SR-33). The admin gives it to Mehmet.
  3. Mehmet signs in with the student number and the temporary password. Only the page for choosing a password opens (SR-33).
  4. He chooses a password and can use all pages.
  5. He chooses tomorrow, one hour and 15:00 in the Computer Lab. The system shows the plan of 12 seats with the taken ones marked (SR-1, SR-29).
  6. He chooses seat 2. The reservation is Confirmed with this seat.
- **Alternative / failure flows:**
  - 1a. The number or the address already has an account → rejected, nothing is stored (SR-32).
  - 3a. Mehmet opens another page before he has chosen a password → the page for choosing a password opens; a request to the API gets HTTP 403 (SR-33).
  - 4a. The new password has fewer than 8 characters → rejected with the reason; the temporary one stays valid (SR-33).
  - 6a. Another student books seat 2 at the same moment → only one of the two is Confirmed (SR-7).
  - Later: Mehmet forgets his password → the admin gives him a new temporary one; his reservations are kept (SR-34).
- **Postcondition:** Mehmet has an own password that the admin does not know, and holds one seat. The other 11 seats can be booked by others.

## 6. Form-based specifications

### FS-1 Check overlap (SR-6)

| Field | Content |
|---|---|
| Function | Check whether a requested slot overlaps an existing reservation |
| Description | Decides whether a new reservation request for a room, or for a seat in a room with seats, conflicts with a Confirmed reservation. |
| Inputs | Room ID, seat (only in a room with seats), date, requested start, requested end |
| Source | Reservation request from the student (SR-2) |
| Outputs | `OK` or `OVERLAP` with the conflicting reservation's start and end |
| Destination | Reservation service, which stores the reservation or returns the rejection message (SR-8) |
| Action | Load the Confirmed reservations of the room on the date. For each, if `requestedStart < existingEnd` and `requestedEnd > existingStart`, and the existing reservation has the same seat or no seat, return `OVERLAP`. Otherwise return `OK`. |
| Requires | Room exists; SR-3 already passed (end after start) |
| Precondition | The room's reservations for the date can be read |
| Postcondition | No data is changed |
| Side effects | None. The final guarantee against simultaneous requests is the database constraint (SR-7). |

### FS-2 Cancel reservation (SR-9, SR-10, SR-11)

| Field | Content |
|---|---|
| Function | Cancel a reservation |
| Description | Cancels a Confirmed reservation if the requesting user is allowed to. |
| Inputs | Reservation ID, requesting user (ID and role), current time; for an admin also the reason and, for *other*, a note (SR-20) |
| Source | Student's reservation list or admin view |
| Outputs | Updated reservation with status Cancelled, or a rejection message |
| Destination | Requesting user; availability view (SR-1) |
| Action | Apply decision table DT-1. For an admin, check that a reason is given (SR-20). If allowed, set status to Cancelled and save it with the admin's reason. If not, return the matching rejection message. |
| Requires | Reservation exists and is Confirmed |
| Precondition | User is authenticated (SR-16) |
| Postcondition | If allowed: status is Cancelled and the slot is free for new reservations (SR-12). If not: reservation unchanged. |
| Side effects | The slot appears free in the availability view. Students who wait for this time are notified (SR-27). |

### FS-3 Choose an own password (SR-33)

| Field | Content |
|---|---|
| Function | Replace the temporary or current password of a student |
| Description | The student proves the current password and sets a new one that only the student knows. |
| Inputs | Signed-in student, current password, new password |
| Source | The page *Choose your password* after the first sign-in, or *My account* |
| Outputs | Confirmation, or the reason of the rejection |
| Destination | Table `accounts` (only the BCrypt hash); the student |
| Action | Check the current password. Check the new one: at least 8 characters, not longer than BCrypt can read (72 bytes), different from the current one, not the student number or e-mail address. If all hold, store the hash and remove the mark "must choose a password". |
| Requires | Account is active |
| Precondition | The student is signed in |
| Postcondition | If accepted: only the new password works and all pages are open. If not: nothing changed. |
| Side effects | All other sign-ins of this student end (SR-35). |

## 7. Decision table

### DT-1 Who may cancel a reservation (SR-9, SR-10, SR-11)

| Condition / Rule | R1 | R2 | R3 | R4 |
|---|---|---|---|---|
| User role is ADMIN | Y | N | N | N |
| User is the owner | – | Y | Y | N |
| Time until start ≥ 1 hour | – | Y | N | – |
| **Action** | | | | |
| Cancel the reservation | X | X | | |
| Reject: "Cancellation is only possible until 1 hour before start" | | | X | |
| Reject: "You can only cancel your own reservations" | | | | X |

`–` = does not matter. Boundary: exactly 1 hour before start counts as "≥ 1 hour" and is allowed.

### DT-2 What a sign-in on the student page opens (SR-16, SR-33, SR-34, SR-35)

| Condition / Rule | R1 | R2 | R3 | R4 | R5 |
|---|---|---|---|---|---|
| Sign-in is paused for this browser | Y | N | N | N | N |
| Password is right | – | N | Y | Y | Y |
| Account is active | – | – | N | Y | Y |
| Password is a temporary one | – | – | – | Y | N |
| **Action** | | | | | |
| Reject: "Too many wrong passwords. Please wait 5 minutes and try again." | X | | | | |
| Reject: "The student number or password is wrong." | | X | X | | |
| Open only the page for choosing a password | | | | X | |
| Open all pages of the student | | | | | X |

## 8. Assumptions and open points

| ID | Assumption | Decided by | Date |
|---|---|---|---|
| A-1 | All rooms share the same opening hours (08:00–22:00). | PO | 2026-12-13 |
| A-2 | A reservation lies within a single day. | PO | 2026-12-13 |
| A-3 | Times are entered to the minute in the server's local time zone. | PO | 2026-12-13 |
| A-4 | Closing a room does not cancel existing reservations automatically; the admin cancels them if needed. | PO | 2026-12-13 |
| A-5 | Completed status is set when the end time has passed (since v1.3: SR-39). Check-in was not required until CR-2 (SR-21). | PO | 2026-12-13 |
| A-6 | The university gives every student a student number and an e-mail address. CampusDesk does not check them against a register of the university. | CR-3 | 2027-01-01 |
| A-7 | The office hands over the temporary password itself, because CampusDesk sends no e-mail. | CR-3 | 2027-01-01 |
| A-8 | The whole office uses one admin account. | CR-3 | 2027-01-01 |

## 9. Traceability

From each user requirement to the code and to the tests that check it. Classes are in `src/main/java/com/campusdesk`, tests in `src/test/java/com/campusdesk`.

| User requirement | System requirements | Code | Automated tests |
|---|---|---|---|
| UR-1 Free times | SR-1 | `AvailabilityService` | `AvailabilityControllerTest`, AT-1 |
| UR-2 Book | SR-2 to SR-7, SR-18, SR-19, SR-30, SR-31 | `ReservationBookingService`, `DurationRule`, `OpeningHoursRule`, `DailyBookingQuota`, `BookingPeriodRule` | `ReservationBookingServiceTest`, `DurationRuleTest`, `OpeningHoursRuleTest`, `BookingQuotaTest`, `ConcurrentBookingTest`, AT-1 |
| UR-3 Reason of a rejection | SR-8 | `ReservationRuleViolation`, `ReservationController` | `ReservationControllerTest`, AT-2 |
| UR-4 Own reservations | SR-2 | `ReservationController` | `ReservationControllerTest`, AT-1 |
| UR-5 Cancel | SR-9, SR-10, SR-12 | `CancellationRule`, `ReservationCancellationService` | `CancellationRuleTest`, `ReservationCancellationControllerTest`, AT-3 |
| UR-6, UR-7 Admin list and cancellation | SR-11, SR-13, SR-15 | `AdminService`, `CancellationRule` | `AdminControllerTest`, AT-4 |
| UR-8 Close a room | SR-14 | `AdminService` | `AdminControllerTest`, AT-4 |
| UR-9 Reason of an admin cancellation | SR-20 | `CancellationReasonRule` | `CancellationReasonRuleTest`, AT-4 |
| UR-10 Check-in | SR-21, SR-39 | `CheckInRule`, `CheckInService`, `ReservationCompletionService` | `CheckInRuleTest`, `CheckInControllerTest`, `ReservationCompletionTest` |
| UR-11 Usage | SR-22 | `UsageStatisticsService` | `UsageStatisticsTest` |
| UR-12 Notifications | SR-23 | `NotificationService` | `NotificationControllerTest` |
| UR-13 Informed about a closed room | SR-24 | `ClosingEffectService` | `AffectedReservationsTest` |
| UR-14 Closed days | SR-25 | `RoomClosureService` | `RoomClosureTest` |
| UR-15 Weekly reservations | SR-26 | `WeeklySeriesRule`, `ReservationBookingService` | `WeeklyReservationTest` |
| UR-16 Waiting list | SR-27 | `WaitingListService` | `WaitingListTest`, `SeatBookingTest` |
| UR-17 Past reservations | SR-28 | `ReservationController` | `PastReservationsTest` |
| UR-18 Seats | SR-29 | `Room`, `ReservationBookingService` | `SeatBookingTest` |
| UR-19 Accounts of the university | SR-16, SR-32, SR-34, SR-38 | `AccountService`, `StudentAdminController` | `StudentAccountTest` |
| UR-20 Own password | SR-33, SR-34, SR-35 | `AccountService`, `AccountStateFilter`, `SignInAttempts`, `KnownBrowsers` | `StudentAccountTest`, `SignInPauseTest`, `LoginPageTest` |
| UR-21 Admin panel | SR-15, SR-36 | `SecurityConfiguration`, `AdminPages` | `AdminPanelSignInTest` |
| UR-22 Languages and themes | SR-37 | `static/language.js`, `static/theme.js` | `PageFilesTest` checks that every page loads them; the texts were tried by hand |

Changes to this document follow the process in `change-log.md`: a change request with ID, reason, affected requirements and impact, approved by the PO, and a new SRS version.
