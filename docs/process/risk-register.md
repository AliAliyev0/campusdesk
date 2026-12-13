# Risk Register — CampusDesk

Scale: Likelihood and Impact are rated **L** (low) = 1, **M** (medium) = 2, **H** (high) = 3. **Score** = Likelihood × Impact (1–9). Risks with a score ≥ 6 are reviewed at every daily check, the others at each checkpoint.

Status: **Open** (being watched) · **Mitigating** (action in progress) · **Closed** (no longer relevant) · **Occurred** (became an issue; see the linked Linear issue or defect).

## Register

| ID | Risk | Category | Owner | Likelihood | Impact | Score | Mitigation | Trigger / early warning | Status |
|---|---|---|---|---|---|---|---|---|---|
| R-1 | The deadline (2026-12-31) falls in the holiday period and the scope does not fit. | Schedule | Ali | H | H | 9 | MVP scope fixed in the proposal; deferred list kept; small work items (≤ 2 days); weekly throughput checked against the remaining backlog. | Throughput below 8 items/week; a milestone missed by more than 1 day. | Open |
| R-2 | Most implementation depends on one developer (Jalil); illness or overload stops feature work. | People | Ali | M | H | 6 | Ali owns TDD rule items and all test/CI work; both members can build and run the project; WIP max 2 per person. | Jalil has 2 items In Progress for more than 2 days. | Open |
| R-3 | A concurrency bug allows double bookings. | Technical | Jalil | M | H | 6 | Database-level constraint/lock (SR-7); concurrent integration test (CD-17, NFR-3) runs in CI. | Concurrent test fails or is flaky. | Open |
| R-4 | CI, Docker or Testcontainers setup takes much longer than planned and blocks testing. | Technical | Ali | M | M | 4 | Start CI in Sprint 1 (CD-8) with a minimal pipeline; add Docker image and integration tests in Sprint 2. | CD-8 not Done by 2026-12-17. | Open |
| R-5 | Reviews pile up because every PR needs the other member's approval. | Process | Ali | M | M | 4 | Review WIP limit 3; reviews are pulled before new work is started; small PRs. | Review column at 3 items; a PR waits more than 1 day. | Open |
| R-6 | A late requirement change (booking quota, CD-22) breaks existing rules. | Requirements | Ali | M | M | 4 | Change process in `change-log.md`; impact analysis before implementation; full regression run (CD-23). | Change request raised after 2026-12-23. | Open |
| R-7 | Requirements are ambiguous because there is no external client; the team decides without a second opinion. | Requirements | Ali | M | M | 4 | Every PO decision is written down with date and reason (SRS §1.5, §8); the other member reviews it in the PR. | A requirement is reopened during implementation. | Open |
| R-8 | Coverage target of 80 % on business rules (NFR-5) is not reached. | Quality | Ali | L | M | 2 | Business rules developed test-first; JaCoCo in CI early (CD-30). | Coverage below 70 % at the end of Sprint 2. | Open |
| R-9 | Merge conflicts on shared documents (SRS, logs) slow down integration. | Process | Ali | M | L | 2 | One document section per PR; short-lived branches; merge `dev` into the branch before review. | More than one conflict per day. | Open |
| R-10 | Work tracked in Linear and the repository drift apart (wrong status, missing links). | Process | Ali | L | L | 1 | Issue ID in branch, commit and PR title; status changed when the PR is opened and merged. | A merged PR whose issue is not Done. | Open |

## Review log

The register is reviewed at each checkpoint (milestone target date). Record the date, the reviewers and what changed.

| Date | Checkpoint | Reviewed by | Changes |
|---|---|---|---|
| 2026-12-13 | Initial version | Ali | Register created with R-1 … R-10. |
| 2026-12-19 | Sprint 1 · Launch & first increment | | |
| 2026-12-25 | Sprint 2 · Integrated increment & change | | |
| 2026-12-31 | Sprint 3 · Release & final | | |
