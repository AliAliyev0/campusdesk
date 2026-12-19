# Flow Metrics — CampusDesk

Definitions are in `kanban-policy.md` (Flow measures). The board is the Linear project *CampusDesk MVP*. All times are local time (UTC+3). Source: the state history of each Linear issue.

- **Cycle time** starts when an item enters *In Progress* and ends when it enters *Done*.
- **Review wait** is the part of the cycle time an item spends in *Review* (PR open, waiting for the other member).
- **WIP** = items in In Progress + Review, recorded once per day at the end of the day.
- **Throughput** = items moved to Done per week (Monday–Sunday).
- **Work item age** = days since an item entered In Progress, for items not yet Done.

## Daily WIP log

Recorded once a day (end of day). Limits: To do 15, In Progress 3 (max 2 per person), Review 3.

| Date | To do | In Progress | Review | WIP (IP + Review) | Done (total) | Limit breach? | Note |
|---|---|---|---|---|---|---|---|
| 2026-12-13 | 0 | 0 | 2 | 2 | 11 | No | Board set up; whole Sprint 1 pulled into To do; 11 items Done the same evening. CD-12 and CD-13 left in Review at 22:45 / 22:48. |
| 2026-12-14 | 0 | 0 | 2 | 2 | 11 | No | No board movement. CD-12 and CD-13 waited in Review all day. |
| 2026-12-15 | 3 | 2 | 7 | 9 | 13 | **Yes — Review 7 > 3** | CD-12 and CD-13 moved to Done; CD-16, CD-17, CD-18, CD-20, CD-21, CD-22 and CD-25 moved to Review. |
| 2026-12-17 | 3 | 2 | 4 | 6 | 16 | **Yes — Review 4 > 3** | CD-16, CD-17 and CD-20 moved to Done; no issue moved to Review. |
| 2026-12-19 | 1 | 2 | 6 | 8 | 16 | **Yes — Review 6 > 3** | Snapshot at 18:45, before the evening merges. No issue moved to Done or Review today (CD-19 and CD-23 entered Review on 12-18). |

*Correction:* the first version of this log (written during the evening of 2026-12-13) recorded a mid-day snapshot (To do 9, In Progress 1, Review 3, Done 0). The row above is the end-of-day value from the Linear history.

## Cycle time per item

| Issue | Owner | Entered In Progress | Entered Review | Entered Done | Review wait | Cycle time | Merged with the other member's approval? |
|---|---|---|---|---|---|---|---|
| CD-2 | Ali | 12-13 21:31 | 12-13 21:32 | 12-13 21:43 | 11 min | 12 min | No (admin merge) |
| CD-5 | Ali | 12-13 21:40 | 12-13 21:40 | 12-13 21:43 | 3 min | 3 min | No (admin merge) |
| CD-14 | Ali | 12-13 21:31 | 12-13 21:33 | 12-13 21:44 | 11 min | 13 min | No (admin merge) |
| CD-6 | Ali | 12-13 21:34 | 12-13 21:34 | 12-13 21:45 | 11 min | 12 min | No (admin merge) |
| CD-15 | Ali | 12-13 21:34 | 12-13 21:40 | 12-13 21:48 | 7 min | 14 min | No (admin merge) |
| CD-7 | Jalil | 12-13 21:55 | 12-13 22:00 | 12-13 22:13 | 13 min | 17 min | Yes |
| CD-4 | Jalil | 12-13 21:58 | 12-13 22:00 | 12-13 22:14 | 14 min | 16 min | Yes |
| CD-8 | Ali | 12-13 22:15 | 12-13 22:18 | 12-13 22:21 | 3 min | 5 min | No (admin merge) |
| CD-9 | Jalil | 12-13 22:15 | 12-13 22:18 | 12-13 22:25 | 8 min | 11 min | Yes |
| CD-10 | Jalil | 12-13 22:27 | 12-13 22:31 | 12-13 22:34 | 3 min | 7 min | Yes |
| CD-11 | Ali | 12-13 22:28 | 12-13 22:32 | 12-13 22:36 | 4 min | 8 min | No (admin merge); follow-up PR #14 approved by Jalil |
| CD-12 | Jalil | 12-13 22:40 | 12-13 22:45 | 12-15 16:03 | **41 h 18 min** | 41 h 23 min | Yes |
| CD-13 | Jalil | 12-13 22:44 | 12-13 22:48 | 12-15 16:04 | **41 h 15 min** | 41 h 20 min | Yes |
| CD-16 | Jalil | 12-15 19:43 | 12-15 19:51 | 12-17 10:23 | **38 h 32 min** | 38 h 40 min | Yes (PR #23) |
| CD-17 | Jalil | 12-15 20:00 | 12-15 20:06 | 12-17 10:23 | **38 h 17 min** | 38 h 23 min | Yes (PR #25) |
| CD-20 | Jalil | 12-15 20:00 | 12-15 20:05 | 12-17 10:23 | **38 h 18 min** | 38 h 23 min | Yes (PR #24) |

**Summary (16 items Done up to the 2026-12-19 18:45 snapshot):**
- Median cycle time 13.5 min; mean 12 h 30 min. The mean is driven by the five items that waited in Review for 38 to 41 hours.
- Review wait is on average **82 %** of each item's cycle time, and **99.5 %** of the total (11948 of 12007 min). Work is fast; waiting for review is slow.
- **7 of 16** items (44 %) were merged by the repository owner without the other member's approval — all of them Ali's Sprint 1 items. Since 2026-12-15 every item was merged with approval.
- The baseline for improvement #1 uses only the 13 Sprint 1 items (`improvements.md`).

## Weekly throughput

| Week | Items Done | Note |
|---|---|---|
| 2026-12-07 – 12-13 | 11 | Project start on Sunday 12-13; Sprint 1 documents, skeleton, CI and three rules |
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
