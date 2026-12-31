# State Diagram — Reservation

Statuses and allowed transitions follow SRS v1.0 §1.6 and SR-17. The domain model (CD-9, `ReservationStatus`) must use exactly these four statuses: **Requested, Confirmed, Cancelled, Completed**.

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

## Transition table

| From | Event | Guard | To | Requirement |
|---|---|---|---|---|
| — | Student submits a request | — | Requested | SR-2 |
| Requested | Validation | All rules pass | Confirmed | SR-3 … SR-7, SR-14, SR-18 |
| Requested | Validation | A rule fails | (rejected, not stored) | SR-8 |
| Confirmed | Owner cancels | Now ≤ start − 1 h | Cancelled | SR-9 |
| Confirmed | Admin cancels | A reason is given | Cancelled | SR-11, SR-20 |
| Confirmed | No check-in | Now > start + 15 min, not ended | Cancelled | SR-21 |
| Confirmed | End time passes | — | Completed | A-5 |
| Cancelled | any | — | (no transition, final) | SR-17 |
| Completed | any | — | (no transition, final) | SR-17 |

Any transition not in this table is rejected (SR-17). Rejected cancellations (not the owner, or later than 1 h before start) leave the reservation Confirmed (SR-10, DT-1).
