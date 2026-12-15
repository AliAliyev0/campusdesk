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
| 2026-12-15 | 7 | 1 | 4 | 5 | 13 | **Yes — Review 4 > 3** | CD-12, CD-13 reviewed and merged (Sprint 1 Done). Sprint 2 pulled into To do; CD-18, CD-21, CD-22, CD-25 opened for review within 10 minutes; CD-24 In Progress. Snapshot at 16:30. |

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

**Summary (13 items Done):**
- Median cycle time 12 min; mean 6 h 31 min. The mean is driven entirely by CD-12 and CD-13.
- Review wait is on average **78 %** of each item's cycle time, and **99 %** of the total cycle time of all 13 items (5041 of 5081 min). Work is fast; waiting for review is slow.
- **6 of 13** items (46 %) were merged by the repository owner without the other member's approval — all of them Ali's items, before CI and the review routine existed.

## Work item age (not Done, 2026-12-15 16:30)

| Issue | Owner | Column | Entered In Progress | Age |
|---|---|---|---|---|
| CD-22 | Ali | Review | 12-15 16:14 | 0 d |
| CD-18 | Ali | Review | 12-15 16:15 | 0 d |
| CD-25 | Ali | Review | 12-15 16:19 | 0 d |
| CD-21 | Ali | Review | 12-15 16:22 | 0 d |
| CD-24 | Ali | In Progress | 12-15 16:28 | 0 d (partly blocked by CD-19) |

## Weekly throughput

| Week | Items Done | Note |
|---|---|---|
| 2026-12-07 – 12-13 | 11 | Project start on Sunday 12-13; Sprint 1 documents, skeleton, CI and three rules |
| 2026-12-14 – 12-20 | 2 (so far) | CD-12, CD-13 on 12-15 |
