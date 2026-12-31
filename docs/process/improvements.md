# Process Improvements — CampusDesk

Each improvement starts from a problem observed in [flow-metrics.md](flow-metrics.md), records the action and measures its effect with the same definitions before and after.

## Improvement #1 — Review is the bottleneck (CD-26)

**Assessment date:** 2026-12-19, 22:40 (UTC+3). The baseline covers December 13–15. The first after-measurement covers December 16–19 through the stated cutoff. The follow-up planned for December 21 checks whether review waiting time improves over a longer interval. It was carried out on December 25 and is recorded at the end of this section.

### Problem

The Milestone 1 baseline identified long review waits and a high share of cycle time in Review. Two items (CD-12 and CD-13) waited for approximately 41 hours. Seven of 13 items had no peer-approved initial PR. CD-11 subsequently received approval for its corrective PR #14. The Review WIP limit of 3 was breached on December 15.

### Action from December 16

The baseline in PR #22 proposed the following team routine.

1. Review assigned PRs twice a day, around 10:00 and 20:00, before starting new work.
2. Request the other member's review when opening a PR and share the PR link in the team chat.
3. Prioritize reviewing when the Review column reaches its WIP limit of 3.
4. Use peer approval for merges and record the reason for any emergency admin merge.

The GitHub review history records the peer-approval practice. Reviewer assignments and approvals are present for all 11 completed Milestone 2 items. The Linear history also shows that review queue limits were exceeded and some reviews waited several days. There is no separate attendance log for the two daily review slots.

### Measured effect

| Measure | Before (Dec 13–15) | After (Dec 16–19, 22:40 snapshot) |
|---|---:|---:|
| Completed items in the measured cohort | 13 | 11 |
| Median Review wait | 11 min | 38 h 18 min |
| Maximum Review wait | 41 h 18 min | 102 h 16 min |
| Items with peer approval on initial PR | 6/13 (46%) | 11/11 (100%) |
| Items with peer approval on final or corrective PR | 7/13 (54%) | 11/11 (100%) |
| Share of total cycle time in Review | 99.2% | 84.9% |
| End-of-day Review WIP breaches | 1 of 3 completed days | 3 of 3 completed days (Dec 16–18) |

December 19 had six items in Review at the 18:45 snapshot in PR #26. By 22:40, Review contained zero items. As the day was still in progress at the cutoff, its end-of-day breach result is outside the rate calculation. The two full-day windows are compared using the same Review limit. The completed-item cohorts contain different work sizes, so the comparison measures observed flow rather than isolating the effect of a single practice.

### Result and decision

Peer approval on initial merges improved from 46% to 100%. Counting the approved CD-11 corrective PR, the issue-level baseline is 54%. The review queue still exceeded its limit, and both median and maximum review waiting times increased. The improvement therefore met the peer-review objective, with review speed and WIP still needing attention.

Keep the peer-review rule and reviewer notification. Adjust the team routine so that the reviewer prioritizes the oldest queued item and the author escalates a missed review slot in the team chat. The end-of-day WIP and review-wait measures were rechecked in the follow-up below.

### Follow-up

**Measured:** 2026-12-25, 20:45 (UTC+3), four days later than planned. It covers the period after the first after-measurement (December 19, 22:40). The daily counts are end-of-day states reconstructed from the Linear history.

| Date | To do | In Progress | Review | WIP | Done | Limit breach? |
|---|---:|---:|---:|---:|---:|---|
| 2026-12-19 (end of day) | 0 | 0 | 1 | 1 | 24 | No |
| 2026-12-20 to 2026-12-24 (each day) | 0 | 1 | 0 | 1 | 24 | No |

| Pull request | Opened | Approved | Review wait |
|---|---|---|---:|
| [#30](https://github.com/AliAliyev0/campusdesk/pull/30) (CD-26) | 12-19 22:42 | 12-20 17:44 | 19 h 1 min |
| [#31](https://github.com/AliAliyev0/campusdesk/pull/31) (CD-21 report correction) | 12-19 22:44 | Not yet | 142 h 0 min and still waiting |
| [#32](https://github.com/AliAliyev0/campusdesk/pull/32) (daily WIP log) | 12-19 23:10 | Not yet | 141 h 34 min and still waiting |

- **WIP:** no limit was breached on the six completed days (December 19–24), compared with three of three days before. This is not evidence of a faster review: no new item was started and no item reached Done in this period, so the queue had almost nothing in it.
- **Review wait:** the only completed review took 19 h 1 min, which is shorter than the earlier median of 38 h 18 min. One review is too few to show a trend. Two other pull requests have waited longer than the previous maximum of 102 h 16 min.
- **Peer approval:** the rule still holds. The only pull request reviewed and merged in this period (#30) was approved by the other member. It also contained the commits of #22.
- **Hidden queue:** the board showed an empty Review column while two pull requests were waiting. #31 belongs to an item that is already Done, and #32 has no board item in Review.

**Conclusion:** improvement #1 achieved its approval goal but did not make reviews faster. Review remains the bottleneck. Two points are proposed as input for improvement #2 (CD-37): keep a board item in Review for every open pull request, and agree on a maximum review wait for the final milestone.

The underlying issue history, per-item review waits and peer-approved PR references are in [flow-metrics.md](flow-metrics.md).

## Bottleneck record — Review (CD-37)

**Recorded:** 2026-12-28. Times are from GitHub: from opening a pull request to its first approval.

| Pull requests | Period | Approved | Wait |
|---|---|---:|---|
| #31, #32, #33 | Opened 12-19 to 12-25 | 3 of 3 | 187 h 32 min, 187 h 6 min and 45 h 30 min |
| #34 | 12-27 | 0 of 1 | Merged by the Product Owner after 9 min |
| #35 | 12-27 | 1 of 1 | 5 min |
| #36 – #41 (Milestone 3) | 12-28 | 0 of 6 | Merged by the Product Owner after 3 to 17 min |

- **Bottleneck:** Review. Every approval depends on one person, and the three oldest reviews were given together on December 27.
- **Seven exceptions:** #34 and #36–#41 were merged with admin rights and without a peer review, so that Milestone 3 could go on. CI was green on each of #36–#41. This breaks point 4 of the routine in improvement #1 and point 3 of the Definition of Done. The queue got shorter because the review was skipped, not because reviews became faster.
- **Limit breach:** Review held five items on December 28, with a limit of 3.

**Proposed actions.** On 2026-12-28 Jalil accepted actions 1 and 3 in the review of #42. Actions 2 and 4 are still open:

1. The other member reviews #36–#41 after the merge. Findings become new items.
2. Two more members (Tahircan, Furkan) can review as soon as they join the repository, so approval no longer depends on one person.
3. A review is given within 24 hours. After that, the author asks a different member.
4. Every open pull request has an item in Review. On December 19–27 two waiting pull requests were not visible on the board. On December 28 five of six were visible; #39 was not, because CD-36 is still In Progress.

Action 1 was carried out on 2026-12-28: Jalil reviewed 21 pull requests after their merge (see the [Kanban policy](kanban-policy.md#merges-without-a-peer-approval)). The effect of the other actions is not measured yet.

## Improvement #2 — See every new check fail once (CD-37)

### Problem

The defect log (CD-32) shows one pattern in all three analysed defects: a check was only tried where it works. Of the three checks introduced in Milestones 1 and 2, two could not stop a bad version, and only code review noticed it.

### Action from December 28

New point 7 in the Definition of Done: a new check, test script or pipeline gate has been seen failing once, and the pull request says how.

### Measured effect

Measure: checks that were seen failing on purpose before their pull request was opened.

| Before (Milestones 1 and 2) | Seen failing? | After (Milestone 3, until December 28) | Seen failing? |
|---|---|---|---|
| CI blocks a merge on a failing test (CD-8) | Yes, PR #10 | Coverage limit (CD-30) | Yes, fails at 18 % |
| Availability load test (CD-21) | No: exit code 0 on failure (D-3) | Booking load test (CD-36) | Yes, exit code 1 on rejected bookings |
| Health check before publishing (CD-25) | No: published first (D-2) | Acceptance tests (CD-29) | Yes, with two deliberate faults |
| | | Rollback hint in the deployment script (CD-35) | Yes, with two bad versions |
| **Total** | **1 of 3** | **Total** | **4 of 4** |

The rollback rehearsal also found a defect before the pull request was opened: after two failed deployments in a row, the script suggested going back to a broken version. It was fixed in the same change (`rollback.md`, section 4).

### Result and decision

The rule is kept. It costs a few minutes per check, and it found one real defect on its first day.

**Limits:** seven checks are few, all four new ones were made by the same person on one day, and none has had a peer review yet. The comparison shows that the rule was followed, not that fewer defects reach a release.
