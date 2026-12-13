# TDD Cycles

Each business rule is developed test-first. Red, Green and Refactor are separate commits and are not squashed, so every step stays visible in the history and in CI.

| Cycle | Issue | Rule (SRS) | Owner | Red | Green | Refactor |
|---|---|---|---|---|---|---|
| 1 | CD-11 | Duration: end after start, at most 2 h (SR-3, SR-4) | Ali | `0996549` — CI failed (3 of 5 tests) | `2e0273d` — CI green | `dae7ac0` — CI green |

## Cycle 1 — Duration rule (CD-11)

**Red** (`0996549`). Five tests in `DurationRuleTest`:

| Test | Input | Expected |
|---|---|---|
| rejectsEndBeforeStart | 11:00–10:00 | Rejected: "End time must be after start time" |
| rejectsEndEqualToStart | 10:00–10:00 | Rejected: "End time must be after start time" |
| rejectsLongerThanTwoHours | 10:00–12:01 | Rejected: "Maximum duration is 2 hours" |
| acceptsExactlyTwoHours | 10:00–12:00 | Accepted (boundary) |
| acceptsShortReservation | 10:00–10:01 | Accepted |

`DurationRule.check` was an empty stub. The three rejection tests failed and CI on the branch was red.

**Green** (`2e0273d`). Two checks: `!end.isAfter(start)` → reject, `end.isAfter(start.plusHours(2))` → reject. All 5 tests pass, CI green.

**Refactor** (`dae7ac0`). Maximum duration moved to the constant `MAX_DURATION` and compared with `Duration.between`, so the limit lives in one place for the quota/regression work later (CD-23). Rejection messages are constants shared by the code and the tests. Behaviour unchanged; all tests still pass.

**Notes.**
- Reservations lie within one day (SRS A-2), so a slot that crosses midnight is rejected by the first check.
- `ReservationRuleViolation` is the shared exception for rule failures (SR-8). The overlap (CD-10) and opening hours (CD-12) rules can throw it too.
