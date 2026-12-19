# Process Improvements — CampusDesk

Each improvement starts from a problem seen in the flow metrics (`flow-metrics.md`), records the action taken, and compares the same measures before and after.

## Improvement #1 — Review is the bottleneck (CD-26)

**Status:** baseline measured 2026-12-15; action starts 2026-12-16; after-measurement 2026-12-16 … 2026-12-21.

### Problem (from the metrics)

| Measure (Sprint 1, 13 items) | Value |
|---|---|
| Share of cycle time spent waiting in Review | 78 % per item on average; 99 % of total cycle time |
| Longest Review wait | 41 h (CD-12, CD-13: opened Sunday evening, reviewed Tuesday afternoon) |
| Items merged without the other member's approval | 7 of 13 (54 %) |
| Days with a Review WIP breach | 1 of 3 (2026-12-15: 7 > 3) |

Implementation work is fast (median 12 min of active time per item); items then wait for the other member. When the reviewer is not online, items wait for days; when the author is in a hurry, the review step is skipped with an admin merge. Both undermine the Definition of Done (item 3: "the other member reviewed and approved the PR").

### Action (from 2026-12-16)

1. **Fixed review slots:** each member checks open PRs assigned to them twice a day (around 10:00 and 20:00) and reviews before starting new work.
2. **Notify on open:** the PR author adds the other member as reviewer and posts the PR link in the team chat.
3. **Stop starting, start finishing:** when Review is at its limit (3), nobody moves a new item to In Progress until a review is done.
4. **No admin merges** except for an emergency fix, which is written down here with the reason.

### Measures (before → after)

| Measure | Before (12-13 … 12-15) | After (12-16 … 12-21) |
|---|---|---|
| Median Review wait | 11 min (but 41 h when the reviewer is offline) | |
| Maximum Review wait | 41 h 18 min | |
| Items merged with approval | 6 of 13 (46 %) | |
| Days with a Review WIP breach | 1 of 3 | |

The "after" column is filled from the Linear history on 2026-12-21; the result and the decision (keep, adjust or drop the action) are recorded below.

### Result

*To be recorded on 2026-12-21.*
