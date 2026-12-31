# Risk Register — CampusDesk

Scale: Likelihood and Impact are rated **L** (low) = 1, **M** (medium) = 2, **H** (high) = 3. **Score** = Likelihood × Impact (1–9). Risks with a score ≥ 6 are reviewed at every daily check, the others at each checkpoint.

Status: **Open** (being watched) · **Mitigating** (action in progress) · **Closed** (no longer relevant) · **Occurred** (became an issue; see the linked Linear issue or defect).

## Register

| ID | Risk | Category | Owner | Likelihood | Impact | Score | Mitigation | Trigger / early warning | Status |
|---|---|---|---|---|---|---|---|---|---|
| R-1 | The deadline (2026-12-31) falls in the holiday period and the scope does not fit. | Schedule | Ali | H | H | 9 | MVP scope fixed in the proposal; deferred list kept; small work items (≤ 2 days); weekly throughput checked against the remaining backlog. | Throughput below 8 items/week; a milestone missed by more than 1 day. | Occurred in part: CD-41 was not finished and is deferred. All four planned features are in v1.0.0 |
| R-2 | Most implementation depends on one developer (Jalil); illness or overload stops feature work. | People | Ali | M | H | 6 | Ali owns TDD rule items and all test/CI work; both members can build and run the project; WIP max 2 per person. | Jalil has 2 items In Progress for more than 2 days. | Occurred: Jalil was the only reviewer. Tahircan and Furkan joined on 2026-12-27 |
| R-3 | A concurrency bug allows double bookings. | Technical | Jalil | M | H | 6 | Database-level constraint/lock (SR-7); concurrent integration test (CD-17, NFR-3) runs in CI. | Concurrent test fails or is flaky. | Closed: 100 simultaneous requests give one booking, in every CI run (CD-17) |
| R-4 | CI, Docker or Testcontainers setup takes much longer than planned and blocks testing. | Technical | Ali | M | M | 4 | Start CI in Milestone 1 (CD-8) with a minimal pipeline; add Docker image and integration tests in Milestone 2. | CD-8 not Done by 2026-12-17. | Closed: CI since 2026-12-13, integration tests since 2026-12-19 |
| R-5 | Reviews pile up because every PR needs the other member's approval. | Process | Ali | M | M | 4 | Review WIP limit 3; reviews are pulled before new work is started; small PRs. | Review column at 3 items; a PR waits more than 1 day. | Occurred: the review limit was exceeded on December 15 to 18 and 28; see `improvements.md` |
| R-6 | A late requirement change (booking quota, CD-22) breaks existing rules. | Requirements | Ali | M | M | 4 | Change process in `change-log.md`; impact analysis before implementation; full regression run (CD-23). | Change request raised after 2026-12-23. | Occurred: CR-1 on 2026-12-15 was implemented without a regression. CR-2 on 2026-12-28 came after the warning date |
| R-7 | Requirements are ambiguous because there is no external client; the team decides without a second opinion. | Requirements | Ali | M | M | 4 | Every PO decision is written down with date and reason (SRS §1.5, §8); the other member reviews it in the PR. | A requirement is reopened during implementation. | Closed: the project ends with v1.0.0 |
| R-8 | Coverage target of 80 % on business rules (NFR-5) is not reached. | Quality | Ali | L | M | 2 | Business rules developed test-first; JaCoCo in CI early (CD-30). | Coverage below 70 % at the end of Milestone 2. | Closed: 100 % of the rule lines |
| R-9 | Merge conflicts on shared documents (SRS, logs) slow down integration. | Process | Ali | M | L | 2 | One document section per PR; short-lived branches; merge `dev` into the branch before review. | More than one conflict per day. | Closed: the project ends. PR #63 had one conflict in `cycles.md`; it was resolved |
| R-10 | Work tracked in Linear and the repository drift apart (wrong status, missing links). | Process | Ali | L | L | 1 | Issue ID in branch, commit and PR title; status changed when the PR is opened and merged. | A merged PR whose issue is not Done. | Closed: the project ends with v1.0.0 |

## Review log

The register is reviewed at each checkpoint (milestone target date). Record the date, the reviewers and what changed.

| Date | Checkpoint | Reviewed by | Changes |
|---|---|---|---|
| 2026-12-13 | Initial version | Ali | Register created with R-1 … R-10. |
| 2026-12-19 | Milestone 1 · Launch & first increment | — | No review was recorded. |
| 2026-12-25 | Milestone 2 · Integrated increment & change | — | No review was recorded. |
| 2026-12-28 | Catch-up after Jalil's review of #4 | Ali | Status of R-2 to R-6 and R-8 updated from the project history. R-1 stays the highest risk: three days are left, and CR-2 added nine features. |
| 2026-12-31 | Milestone 3 · Release & final | Ali | R-1 occurred in part: CD-41 is deferred, the planned features are finished. R-3, R-7, R-9 and R-10 closed. R-2, R-4, R-5, R-6 and R-8 unchanged. |
