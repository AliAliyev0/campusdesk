# Generative AI Usage Log

| Date | Who | Tool | Purpose | Output adopted | Verified / corrected |
|---|---|---|---|---|---|
| 2026-12-15 | Jalil | Codex | CD-16 student reservation flow | Booking API, availability form, demo sign-in, rule feedback, and API tests | Maven verification passed (67 tests); checked public availability, demo sign-in, booking ownership, persistence, and rule failures |
| 2026-12-18 | Jalil | Codex | CD-19 cancellation and rebooking flow | Student reservation list, cancellation API, authorization integration and PostgreSQL tests | 90 Maven tests passed; verified login, cancellation, availability and rebooking against PostgreSQL in Compose |
| 2026-12-15 | Ali | Claude Code | PostgreSQL integration tests for booking, conflict and cancellation (CD-24) | Testcontainers setup, ReservationPostgresIntegrationTest | Run locally and in CI against PostgreSQL 16 |
| 2026-12-13 | Jalil | Codex | CD-12 inclusive opening hours TDD | Opening-hours rule, booking guard, and TDD tests | Replayed Red and Green; 47 tests passed after refactoring |
| 2026-12-13 | Jalil | Codex | CD-10 confirmed-reservation overlap TDD | Booking service, overlap query, integration tests, and cycle log | Red and Green reproduced before Refactor; 31 tests passed and all 12 overlap scenarios were verified on PostgreSQL |
| 2026-12-15 | Jalil | Codex | CD-17 concurrent booking TDD | PostgreSQL regression, room lock and NFR-3 stress test | Reproduced double booking in Red and verified one confirmed booking in each concurrent test |
| 2026-12-13 | Jalil | Codex | CD-9 reservation model, transition tests, and migration | Room and reservation JPA mappings, state transitions, Flyway V1 | 19 Maven tests passed; PostgreSQL migration and data round trip verified in Compose |
| 2026-12-15 | Jalil | Codex | CD-20 booking design diagrams | Class diagram and successful and overlapping booking sequences | Checked against the SRS, domain classes, and CD-16 implementation; all three diagrams rendered |
| 2026-12-18 | Jalil | Codex | CD-23 daily student quota TDD | Business rule, database locking, migration and regression tests | Red reproduced quota violations; Green rejected them across rooms and concurrent transactions; 85 tests passed after refactoring |
| 2026-12-13 | Ali | Claude Code | Initial repository layout, Kanban policy draft, Linear backlog breakdown | README, docs/process/kanban-policy.md, Linear issues | Reviewed by team |
| 2026-12-13 | Ali | Claude Code | Draft of the project proposal (CD-2) | docs/proposal.md | Reviewed by Ali and Jalil before submission |
| 2026-12-13 | Ali | Claude Code | Draft of SRS v1 (CD-14) | docs/requirements/srs.md | Reviewed by Ali and Jalil |
| 2026-12-13 | Ali | Claude Code | Draft of the risk register (CD-6) | docs/process/risk-register.md | Reviewed by Ali and Jalil |
| 2026-12-13 | Ali | Claude Code | Draft of use case and reservation state diagrams (CD-15) | docs/diagrams/use-case.md, docs/diagrams/reservation-state.md | Reviewed by Ali and Jalil |
| 2026-12-13 | Jalil | Codex | CD-7 Spring Boot skeleton, Compose setup, and Actuator smoke test | Java 21 Maven project, Docker configuration, README | Maven verification passed; Compose started both services and Actuator reported UP with PostgreSQL |
| 2026-12-13 | Ali | Claude Code | CI workflow and branch protection (CD-8) | .github/workflows/ci.yml, README | CI run checked on the PR; failing-test merge block demonstrated |
| 2026-12-13 | Jalil | Codex | Draft of the stakeholder analysis (CD-4) | docs/requirements/stakeholder-analysis.md | Checked against the proposal and SRS; contact arrangements corrected by Ali to the team-as-client decision |
| 2026-12-13 | Ali | Claude Code | TDD cycle for the duration rule (CD-11) | DurationRule, tests, docs/tdd/cycles.md | Red failed and Green/Refactor passed in CI |
| 2026-12-13 | Ali | Claude Code | Duration rule wired into the booking service (CD-11 review follow-up) | ReservationBookingService, service tests, docs/tdd/cycles.md | Red failed and Green passed in CI |
| 2026-12-13 | Jalil | Codex | CD-13 room and day availability API and screen | Availability API, web page, demo seed, and acceptance tests | Maven verification passed; checked PostgreSQL data, room/date selection, and canceled slots in the browser |
| 2026-12-15 | Ali | Claude Code | Interim report draft and NFR-1 load test script (CD-21) | docs/reports/interim-report.md, scripts/nfr/availability_load.py | NFR-1 measured locally; figures refreshed on 2026-12-19; script exit codes checked with passing, failing, slow and unreachable servers |
| 2026-12-15 | Ali | Claude Code | Versioned image and test deployment (CD-25) | .github/workflows/ci.yml, scripts/deploy-test.sh, compose.yaml, README | Deploy script run locally (health UP); CI run checked on the PR |
| 2026-12-15 | Ali | Claude Code | TDD cycle for cancellation authority (CD-18) | CancellationRule, Actor, tests, docs/tdd/cycles.md | Red failed and Green/Refactor passed in CI |
| 2026-12-15 | Ali | Claude Code | Draft of change request CR-1 and SRS v1.1 (CD-22) | docs/requirements/change-log.md, docs/requirements/srs.md | Quota value decided by Ali as PO |
| 2026-12-15 | Ali | Claude Code | Flow metrics from Linear history and improvement #1 baseline (CD-26) | docs/process/flow-metrics.md, docs/process/improvements.md | Numbers derived from Linear state history; action proposed in PR #22 and assessed in PR #30 |
| 2026-12-19 | Jalil | Codex | CD-26 measured process improvement | Consolidated Linear flow history and before/after assessment | Calculated from recorded issue histories and verified peer-approved GitHub PRs; cutoff 22:40 UTC+3 |
| 2026-12-19 | Ali | Claude Code | PO review #2 (CD-27) | docs/meetings/2026-12-19-po-review-2.md | Scenarios run in the browser and over HTTP on the Compose stack; decisions taken by Ali as PO |
| 2026-12-25 | Ali | Claude Code | Follow-up measurement for improvement #1 (CD-26) | docs/process/improvements.md | Calculated from the Linear state history and GitHub pull request timestamps; cutoff 20:45 UTC+3 |
