# Flow Metrics — CampusDesk

Definitions are in [kanban-policy.md](kanban-policy.md). Source is the Linear CampusDesk MVP state history and the linked GitHub pull requests. The last snapshot was captured on **2026-12-31 at 17:50 (UTC+3)**. The December 30 row is the end-of-day count, reconstructed from the state history. Dates and times use the campus time zone. The last row of the daily log was added on 2027-01-01 at 22:35; the tables of cycle times and the summary still end on December 31.

- Cycle time begins on entry to In Progress and ends on entry to Done.
- Review wait is the total time in Review. Times are rounded to the nearest minute for display.
- WIP is the number of items in In Progress and Review. The Review limit is 3. The To do and In Progress limits are 15 and 3.
- Throughput counts items entering Done during a calendar week (Monday–Sunday).
- Work item age is measured since the item entered In Progress.

## Daily WIP log

The December 13–18 rows are end-of-day reconstructions from Linear. December 19 is the stated observation-time snapshot, so it is excluded from the comparable end-of-day breach rate.

| Date | To do | In Progress | Review | WIP | Done | Limit breach? |
|---|---:|---:|---:|---:|---:|---|
| 2026-12-13 | 0 | 0 | 2 | 2 | 11 | No |
| 2026-12-14 | 0 | 0 | 2 | 2 | 11 | No |
| 2026-12-15 | 3 | 2 | 7 | 9 | 13 | Yes — Review > 3 |
| 2026-12-16 | 3 | 2 | 7 | 9 | 13 | Yes — Review > 3 |
| 2026-12-17 | 3 | 2 | 4 | 6 | 16 | Yes — Review > 3 |
| 2026-12-18 | 1 | 2 | 6 | 8 | 16 | Yes — Review > 3 |
| 2026-12-19 22:40 (snapshot) | 0 | 1 | 0 | 1 | 24 | No |
| 2026-12-21 | 0 | 1 | 0 | 1 | 24 | No |
| 2026-12-27 | 0 | 0 | 1 | 1 | 24 | No |
| 2026-12-28 | 5 | 3 | 0 | 3 | 44 | Yes — In Progress > 2 per person (Ali: 3) |
| 2026-12-29 | 3 | 3 | 2 | 5 | 45 | Yes — In Progress > 2 per person (Ali: 3) |
| 2026-12-30 | 3 | 1 | 3 | 4 | 46 | No |
| 2026-12-31 16:45 (snapshot) | 2 | 2 | 3 | 5 | 46 | No |
| 2026-12-31 17:50 (snapshot) | 2 | 2 | 0 | 2 | 49 | No |
| 2027-01-01 22:35 (snapshot) | 0 | 2 | 0 | 2 | 59 | Yes, earlier that day — Review > 3 (seven items in #71) |

The original December 13 row was an earlier snapshot (To do 9, In Progress 1, Review 3, Done 0). The December 15 16:30 snapshot had To do 7, In Progress 1, Review 4, Done 13. The December 19 18:45 snapshot in PR #26 had To do 1, In Progress 2, Review 6, Done 16. These dated observations are retained here alongside the reconstructed daily counts.

## Cycle time and review wait

The table covers the 13 completed Milestone 1 items and 12 Milestone 2 items, and the 24 Milestone 3 items completed by the cutoff. CD-3 was cancelled.

| Issue | Owner | Entered In Progress (MM-DD hh:mm) | Entered Review | Entered Done | Review wait | Cycle time | Peer approval on initial PR |
|---|---|---|---|---|---|---|---|
| CD-2 | Ali | 12-13 21:31 | 12-13 21:32 | 12-13 21:43 | 12 min | 12 min | No ([#2](https://github.com/AliAliyev0/campusdesk/pull/2)) |
| CD-4 | Jalil | 12-13 21:58 | 12-13 22:00 | 12-13 22:14 | 14 min | 16 min | Yes ([#7](https://github.com/AliAliyev0/campusdesk/pull/7), [#8](https://github.com/AliAliyev0/campusdesk/pull/8)) |
| CD-5 | Ali | — (direct to Review) | 12-13 21:40 | 12-13 21:43 | 3 min | 3 min* | No ([#1](https://github.com/AliAliyev0/campusdesk/pull/1)) |
| CD-6 | Ali | 12-13 21:34 | 12-13 21:34 | 12-13 21:45 | 11 min | 12 min | No ([#4](https://github.com/AliAliyev0/campusdesk/pull/4)) |
| CD-7 | Jalil | 12-13 21:55 | 12-13 22:00 | 12-13 22:13 | 13 min | 17 min | Yes ([#6](https://github.com/AliAliyev0/campusdesk/pull/6)) |
| CD-8 | Ali | 12-13 22:15 | 12-13 22:18 | 12-13 22:21 | 3 min | 5 min | No ([#9](https://github.com/AliAliyev0/campusdesk/pull/9)) |
| CD-9 | Jalil | 12-13 22:15 | 12-13 22:18 | 12-13 22:25 | 8 min | 11 min | Yes ([#11](https://github.com/AliAliyev0/campusdesk/pull/11)) |
| CD-10 | Jalil | 12-13 22:27 | 12-13 22:31 | 12-13 22:34 | 3 min | 7 min | Yes ([#12](https://github.com/AliAliyev0/campusdesk/pull/12)) |
| CD-11 | Ali | 12-13 22:28 | 12-13 22:32 | 12-13 22:36 | 4 min | 8 min | No ([#13](https://github.com/AliAliyev0/campusdesk/pull/13), [#14](https://github.com/AliAliyev0/campusdesk/pull/14)) |
| CD-12 | Jalil | 12-13 22:40 | 12-13 22:45 | 12-15 16:03 | 41 h 18 min | 41 h 23 min | Yes ([#15](https://github.com/AliAliyev0/campusdesk/pull/15)) |
| CD-13 | Jalil | 12-13 22:44 | 12-13 22:48 | 12-15 16:04 | 41 h 15 min | 41 h 20 min | Yes ([#16](https://github.com/AliAliyev0/campusdesk/pull/16)) |
| CD-14 | Ali | 12-13 21:31 | 12-13 21:33 | 12-13 21:44 | 11 min | 13 min | No ([#3](https://github.com/AliAliyev0/campusdesk/pull/3)) |
| CD-15 | Ali | 12-13 21:34 | 12-13 21:40 | 12-13 21:48 | 7 min | 14 min | No ([#5](https://github.com/AliAliyev0/campusdesk/pull/5)) |
| CD-16 | Jalil | 12-15 19:43 | 12-15 19:51 | 12-17 10:23 | 38 h 32 min | 38 h 40 min | Yes ([#23](https://github.com/AliAliyev0/campusdesk/pull/23)) |
| CD-17 | Jalil | 12-15 20:00 | 12-15 20:06 | 12-17 10:23 | 38 h 17 min | 38 h 23 min | Yes ([#25](https://github.com/AliAliyev0/campusdesk/pull/25)) |
| CD-18 | Ali | 12-15 16:15 | 12-15 16:19 | 12-19 21:42 | 101 h 23 min | 101 h 27 min | Yes ([#18](https://github.com/AliAliyev0/campusdesk/pull/18)) |
| CD-19 | Jalil | 12-18 21:27 | 12-18 21:32 | 12-19 21:42 | 24 h 10 min | 24 h 15 min | Yes ([#27](https://github.com/AliAliyev0/campusdesk/pull/27)) |
| CD-20 | Jalil | 12-15 20:00 | 12-15 20:05 | 12-17 10:23 | 38 h 18 min | 38 h 23 min | Yes ([#24](https://github.com/AliAliyev0/campusdesk/pull/24)) |
| CD-21 | Ali | 12-15 16:22 | 12-15 16:24 | 12-19 22:39 | 102 h 16 min | 102 h 17 min | Yes ([#20](https://github.com/AliAliyev0/campusdesk/pull/20)) |
| CD-22 | Ali | 12-15 16:14 | 12-15 16:15 | 12-19 21:42 | 101 h 27 min | 101 h 28 min | Yes ([#17](https://github.com/AliAliyev0/campusdesk/pull/17)) |
| CD-23 | Jalil | 12-18 21:33 | 12-18 21:38 | 12-19 21:42 | 24 h 4 min | 24 h 9 min | Yes ([#28](https://github.com/AliAliyev0/campusdesk/pull/28)) |
| CD-24 | Ali | 12-15 16:28 | 12-19 21:52 | 12-19 22:40 | 48 min | 102 h 12 min | Yes ([#21](https://github.com/AliAliyev0/campusdesk/pull/21)) |
| CD-25 | Ali | 12-15 16:19 | 12-15 16:22 | 12-19 22:36 | 102 h 13 min | 102 h 17 min | Yes ([#19](https://github.com/AliAliyev0/campusdesk/pull/19)) |
| CD-26 | Ali | 12-15 16:33 | 12-19 22:42† | 12-27 18:18 | 64 h 33 min | 289 h 45 min | No ([#22](https://github.com/AliAliyev0/campusdesk/pull/22)); final PRs [#30](https://github.com/AliAliyev0/campusdesk/pull/30) and [#33](https://github.com/AliAliyev0/campusdesk/pull/33) approved |
| CD-27 | Ali | 12-19 22:09 | 12-19 22:09 | 12-19 22:36 | 26 min | 27 min | Yes ([#29](https://github.com/AliAliyev0/campusdesk/pull/29)) |
| CD-28 | Ali | 12-28 16:10 | 12-28 16:15 | 12-28 16:18 | 3 min | 8 min | No ([#44](https://github.com/AliAliyev0/campusdesk/pull/44)) |
| CD-29 | Ali | 12-28 15:47 | 12-28 15:51 | 12-28 16:02 | 12 min | 15 min | No ([#40](https://github.com/AliAliyev0/campusdesk/pull/40)) |
| CD-30 | Ali | 12-28 15:35 | 12-28 15:42 | 12-28 16:02 | 20 min | 27 min | No ([#36](https://github.com/AliAliyev0/campusdesk/pull/36)) |
| CD-31 | Ali | 12-28 15:35 | 12-28 15:42 | 12-28 16:02 | 20 min | 27 min | No ([#37](https://github.com/AliAliyev0/campusdesk/pull/37)) |
| CD-32 | Ali | 12-28 15:42 | 12-28 15:46 | 12-28 16:02 | 16 min | 20 min | No ([#38](https://github.com/AliAliyev0/campusdesk/pull/38)) |
| CD-33 | Tahircan | — (direct to Review) | 12-29 15:34 | 12-31 17:04 | 49 h 31 min | 49 h 31 min* | Yes ([#61](https://github.com/AliAliyev0/campusdesk/pull/61)) |
| CD-35 | Ali | 12-28 15:51 | 12-28 15:55 | 12-28 16:02 | 7 min | 12 min | No ([#41](https://github.com/AliAliyev0/campusdesk/pull/41)) |
| CD-36 | Ali | 12-28 15:42 | — (direct to Done) | 12-30 15:44 | 0 min‡ | 48 h 2 min | No ([#39](https://github.com/AliAliyev0/campusdesk/pull/39)) |
| CD-37 | Ali | 12-28 16:00 | 12-28 16:02 | 12-28 16:07 | 5 min | 7 min | No ([#42](https://github.com/AliAliyev0/campusdesk/pull/42)) |
| CD-38 | Ali | 12-28 22:09 | 12-30 15:16 | 12-31 17:12 | 25 h 56 min | 67 h 3 min | Yes ([#58](https://github.com/AliAliyev0/campusdesk/pull/58)) |
| CD-42 | Tahircan | 12-29 16:30 | 12-29 17:08 | 12-31 17:04 | 47 h 56 min | 48 h 35 min | Yes ([#63](https://github.com/AliAliyev0/campusdesk/pull/63)) |
| CD-43 | Ali | 12-28 16:24 | 12-28 16:30 | 12-28 19:21 | 2 h 52 min | 2 h 57 min | No ([#45](https://github.com/AliAliyev0/campusdesk/pull/45)) |
| CD-44 | Ali | 12-28 19:08 | 12-28 19:13 | 12-28 19:21 | 8 min | 13 min | No ([#47](https://github.com/AliAliyev0/campusdesk/pull/47)) |
| CD-45 | Ali | 12-28 19:24 | 12-28 19:32 | 12-28 19:37 | 5 min | 13 min | No ([#48](https://github.com/AliAliyev0/campusdesk/pull/48)) |
| CD-46 | Ali | 12-28 19:32 | 12-28 19:41 | 12-28 19:58 | 17 min | 26 min | No ([#49](https://github.com/AliAliyev0/campusdesk/pull/49)) |
| CD-47 | Ali | 12-28 19:59 | 12-28 20:05 | 12-28 22:04 | 1 h 59 min | 2 h 5 min | Yes ([#50](https://github.com/AliAliyev0/campusdesk/pull/50)) |
| CD-48 | Ali | 12-28 20:24 | 12-28 20:39 | 12-28 22:04 | 1 h 25 min | 1 h 40 min | Yes ([#54](https://github.com/AliAliyev0/campusdesk/pull/54)) |
| CD-49 | Ali | 12-28 20:21 | 12-28 20:39 | 12-28 22:04 | 1 h 25 min | 1 h 43 min | Yes ([#53](https://github.com/AliAliyev0/campusdesk/pull/53)) |
| CD-50 | Ali | 12-28 20:25 | 12-28 20:39 | 12-28 22:04 | 1 h 25 min | 1 h 39 min | Yes ([#55](https://github.com/AliAliyev0/campusdesk/pull/55)) |
| CD-51 | Ali | 12-28 20:28 | 12-28 20:39 | 12-28 22:04 | 1 h 25 min | 1 h 36 min | Yes ([#56](https://github.com/AliAliyev0/campusdesk/pull/56)) |
| CD-52 | Ali | 12-28 20:18 | 12-28 20:39 | 12-28 22:04 | 1 h 25 min | 1 h 46 min | Yes ([#52](https://github.com/AliAliyev0/campusdesk/pull/52)) |
| CD-53 | Ali | 12-28 19:06 | 12-28 19:07 | 12-28 19:21 | 14 min | 15 min | No ([#46](https://github.com/AliAliyev0/campusdesk/pull/46)) |
| CD-54 | Ali | 12-28 21:56 | 12-28 22:01 | 12-28 22:08 | 7 min | 11 min | Yes ([#57](https://github.com/AliAliyev0/campusdesk/pull/57)) |
| CD-55 | Ali | 12-29 15:30 | 12-29 16:19 | 12-29 21:08 | 4 h 49 min | 5 h 38 min | Yes ([#62](https://github.com/AliAliyev0/campusdesk/pull/62)) |

*CD-5 went directly from To do to Review. Its three-minute cycle time is a proxy using the first active state, because no In Progress interval was recorded. The same applies to CD-33. CD-11's initial PR #13 lacked peer approval. Its later corrective PR #14 was approved. The primary approval metric counts the initial merge, in agreement with Ali's updated baseline. A secondary measure including corrective PRs is also reported.*

†CD-26 was in Review twice: 12-19 22:42 to 12-20 17:44 (#30) and 12-25 20:46 to 12-27 18:18 (#33). Its Review wait is the sum of both. Its initial PR #22 (the baseline) had no review of its own and was merged together with #30, so CD-26 does not count for the initial PR. It counts for the final or corrective PR, because #30 and #33 were approved.

‡CD-36 went directly from In Progress to Done, so no Review interval was recorded and its Review wait counts as 0 min. Its PR #39 was merged on December 28.

## Summary

| Measure | Milestone 1 (13 completed items) | Milestone 2 (12 completed items) | Milestone 3 (24 completed items at the cutoff) |
|---|---:|---:|---:|
| Median Review wait | 11 min | 38 h 25 min | 20 min |
| Maximum Review wait | 41 h 18 min | 102 h 16 min | 49 h 31 min |
| Share of total cycle time in Review | 99.2% | 66.0% | 60.5% |
| Items with peer approval on initial PR | 6/13 | 11/12 | 11/24 |
| Items with peer approval on final or corrective PR | 7/13 | 12/12 | 11/24 |

The daily counts show that Review exceeded its limit on every completed day from December 16 to 18. At 22:40 on December 19, the review queue had been cleared. The remaining Milestone 2 item was CD-26.

In Milestone 3 the median hides three slow items: CD-33 and CD-42 waited two days, because their review points were open, and CD-38 waited one day. They make up most of the time in Review.

## Weekly throughput

| Week | Items Done | Note |
|---|---:|---|
| 2026-12-07 – 2026-12-13 | 11 | Milestone 1 launch |
| 2026-12-14 – 2026-12-20 | 13 so far | 2 on December 15, 3 on December 17 and 8 on December 19 through 22:40 |
| 2026-12-21 – 2026-12-27 | 1 | CD-26 on December 27 |
| 2026-12-28 – 2027-01-03 | 34 so far | 19 on December 28, 1 on December 29, 1 on December 30, 3 on December 31 until 17:50, and 10 after that until January 1, 22:35: CD-34, CD-39, CD-41 and the seven items of #71 |

## Work item age at cutoff

| Issue | Owner | Status | Entered In Progress | Age |
|---|---|---|---|---|
| [CD-34](https://linear.app/campusdesk/issue/CD-34) | Ali | To do | — | — |
| [CD-39](https://linear.app/campusdesk/issue/CD-39) | Ali | To do | — | — |
| [CD-40](https://linear.app/campusdesk/issue/CD-40) | Ali | In Progress | 12-28 16:02 | 3 days |
| [CD-41](https://linear.app/campusdesk/issue/CD-41) | Furkan | In Progress | 12-31 14:57 | 0 days |

## Evidence

- Linear issue state history provided the timestamps and daily board states.
- GitHub PR #26 recorded the daily snapshots and five early cycle-time entries. PR approvals and final merge dates were checked against GitHub on December 19.
- The comparison and action assessment are in [improvements.md](improvements.md).
