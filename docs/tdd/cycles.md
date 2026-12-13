# TDD Cycles

## CD-10 — Confirmed reservation overlap (SR-6)

Given Room A has a confirmed 10:00–11:00 reservation, reject a request
for 10:30–11:30 without creating a record. Accept the adjacent 11:00–12:00
request. The same half-open interval rule applies at both boundaries.
Only confirmed reservations for the same room and date hold the slot.

| Phase | Commit | Observed result |
|---|---|---|
| Red | 58ff90d | The focused suite ran 12 cases. Five overlap cases failed because booking did not raise an exception. Adjacent and out-of-scope reservations passed. |
| Green | a25158f | Added the room/date/status filter and both strict interval comparisons before saving. All 12 cases passed. |
| Refactor | CD-10: Refactor - express the confirmed overlap query | Replaced the long derived repository method with an explicit existence query. The same 12 tests passed on PostgreSQL 16.14, and the full 31-test suite passed. |

To replay the focused tests on any of the three revisions:

```sh
mvn -B -ntp -Dtest=ReservationBookingServiceTest test
```

After the refactor, run the full suite with `mvn -B -ntp clean verify`.
The PostgreSQL run used the same focused tests with the real test database
selected via `spring.test.database.replace=none` and the PostgreSQL
datasource properties. Concurrent booking protection is tracked in CD-17.
