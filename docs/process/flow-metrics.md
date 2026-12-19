# Flow Metrics — CampusDesk

Definitions are in `kanban-policy.md` (Flow measures). The board is the Linear project *CampusDesk MVP*.

- **Cycle time** starts when an item enters *In Progress* and ends when it enters *Done*. Measured in calendar days, read from the Linear issue history.
- **WIP** = items in In Progress + Review, recorded once per day.
- **Throughput** = items moved to Done per week (Monday–Sunday).
- **Work item age** = days since an item entered In Progress, for items not yet Done.

## Daily WIP log

Recorded once a day (end of day) by Ali. Limits: To do 15, In Progress 3 (max 2 per person), Review 3.

| Date | To do | In Progress | Review | WIP (IP + Review) | Done (total) | Limit breach? | Note |
|---|---|---|---|---|---|---|---|
| 2026-12-13 | 9 | 1 | 3 | 4 | 0 | No | Board set up; Sprint 1 pulled into To do; first documents (CD-2, CD-6, CD-14, CD-15) written. |
| 2026-12-15 | 3 | 2 | 7 | 9 | 13 | **Yes — Review 7 > 3** | CD-12 and CD-13 moved to Done; CD-16, CD-17, CD-18, CD-20, CD-21, CD-22 and CD-25 moved to Review. |
| 2026-12-17 | 3 | 2 | 4 | 6 | 16 | **Yes — Review 4 > 3** | CD-16, CD-17 and CD-20 moved to Done; no issue moved to Review. |
| 2026-12-19 | 1 | 2 | 6 | 8 | 16 | **Yes — Review 6 > 3** | No issue moved to Done or Review today (CD-19 and CD-23 entered Review on 12-18). |

## Cycle time per item

| Issue | Owner | Entered In Progress | Entered Review | Entered Done | Review wait | Cycle time (days) | Merged with other member's approval? |
|---|---|---|---|---|---|---|---|
| CD-12 | Jalil | 12-13 22:40 | 12-13 22:45 | 12-15 16:03 | 41 h 18 min | 1.7 | Yes (PR #15, approved by Ali) |
| CD-13 | Jalil | 12-13 22:44 | 12-13 22:48 | 12-15 16:04 | 41 h 15 min | 1.7 | Yes (PR #16, approved by Ali) |
| CD-16 | Jalil | 12-15 19:43 | 12-15 19:51 | 12-17 10:23 | 38 h 32 min | 1.6 | Yes (PR #23, approved by Ali) |
| CD-17 | Jalil | 12-15 20:00 | 12-15 20:06 | 12-17 10:23 | 38 h 17 min | 1.6 | Yes (PR #25, approved by Ali) |
| CD-20 | Jalil | 12-15 20:00 | 12-15 20:05 | 12-17 10:23 | 38 h 18 min | 1.6 | Yes (PR #24, approved by Ali) |

Times are local (UTC+3), read from the Linear state history.

**Summary**

- Median cycle time: 1.6 days; mean cycle time: 1.7 days (5 items).
- Review-wait share: 99.8 % of cycle time was spent waiting in Review.
- Merged without the other member's approval: 0.

## Weekly throughput

| Week | Items Done | Note |
|---|---|---|
| 2026-12-14 – 2026-12-20 | 5 | CD-12, CD-13, CD-16, CD-17 and CD-20 (in progress, week not finished). |

## Work item age (snapshot 2026-12-19 18:45)

| Issue | Owner | Status | Entered In Progress | Age (days) |
|---|---|---|---|---|
| CD-24 | Ali | In Progress | 12-15 16:28 | 4 |
| CD-26 | Ali | In Progress | 12-15 16:33 | 4 |
| CD-22 | Ali | Review | 12-15 16:14 | 4 |
| CD-18 | Ali | Review | 12-15 16:15 | 4 |
| CD-25 | Ali | Review | 12-15 16:19 | 4 |
| CD-21 | Ali | Review | 12-15 16:22 | 4 |
| CD-19 | Jalil | Review | 12-18 21:27 | 0 |
| CD-23 | Jalil | Review | 12-18 21:33 | 0 |
