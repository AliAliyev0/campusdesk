# Fault-Injection Exercise (CD-31)

**Question:** do the tests notice when a business rule is broken?

| Field | Content |
|---|---|
| Date | 2026-12-28 |
| Rule | Cancellation authority, `CancellationRule` (SR-9, SR-10, SR-11, decision table DT-1) |
| Baseline | `dev` at `0b4ac66` |
| Tests | `CancellationRuleTest`, 6 tests |
| Isolation | Each fault was placed in its own copy of the source tree, exported with `git archive`. No faulty code was committed or pushed. |

## Runs

| Run | Change in `CancellationRule` | Result | Failing tests |
|---|---|---|---|
| Baseline | None | 6 of 6 pass, build green | — |
| Fault 1: wrong boundary | `now.isAfter(deadline)` → `!now.isBefore(deadline)` | **1 of 6 fails**, build red | `ownerCanCancelExactlyOneHourBeforeStart` |
| Fault 2: wrong limit | `STUDENT_DEADLINE` 1 hour → 30 minutes | **1 of 6 fails**, build red | `ownerCannotCancelLessThanOneHourBeforeStart` |
| Fault 3: inverted condition | `if (!isOwner(…))` → `if (isOwner(…))` | **5 of 6 fail**, build red | All except `adminCanCancelAnyReservationAtAnyTime` |
| Restored | Original file put back in all three copies and compared byte for byte; tests rerun in the fault 1 copy | 6 of 6 pass, build green | — |

## What it shows

- All three faults were detected.
- Faults 1 and 2 were each caught by exactly one test, the one next to the limit (exactly 1 hour, and 59 minutes). Tests well inside the allowed range did not notice them. Without these boundary cases the rule would look tested but be wrong.
- Line coverage would not have shown the gap: the faulty line is executed by the other tests too. Coverage (CD-30) says which code runs; boundary tests say whether it is right.

**Limits of the exercise:** one rule and three hand-picked faults. It does not show that every rule would catch every fault.

## Repeat it

```sh
mkdir /tmp/campusdesk-fault && git archive 0b4ac66 | tar -x -C /tmp/campusdesk-fault
cd /tmp/campusdesk-fault
# edit src/main/java/com/campusdesk/reservation/rules/CancellationRule.java
mvn -B -ntp -Dtest=CancellationRuleTest test
```
