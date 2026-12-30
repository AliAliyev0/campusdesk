# Evidence Index — CampusDesk

**Draft, 2026-12-30.** Rows marked *Open* are completed with the release (CD-39).

| Topic | Evidence | Status |
|---|---|---|
| Repository | https://github.com/AliAliyev0/campusdesk | Available |
| Board | Linear project [*CampusDesk MVP*](https://linear.app/campusdesk) | Available to members |
| Proposal | [proposal.md](proposal.md) | Done |
| Requirements | [srs.md](requirements/srs.md), [stakeholder-analysis.md](requirements/stakeholder-analysis.md) | SRS v1.2 |
| Requirement change | [change-log.md](requirements/change-log.md) (CR-1, CR-2), PR [#17](https://github.com/AliAliyev0/campusdesk/pull/17), PR [#28](https://github.com/AliAliyev0/campusdesk/pull/28) | Done |
| Diagrams | [diagrams/](diagrams/README.md) | Done; the features of CR-2 are not in the booking diagrams |
| TDD | [cycles.md](tdd/cycles.md); Red, Green and Refactor commits are kept, not squashed | Done |
| Fault injection | [fault-injection.md](tdd/fault-injection.md) | Done |
| Acceptance tests | [acceptance-tests.md](requirements/acceptance-tests.md) | AT-1 to AT-4 |
| Coverage | Artifact `coverage-report` and job summary of each CI run | 100 % of rule lines |
| CI | [ci.yml](../.github/workflows/ci.yml), [runs](https://github.com/AliAliyev0/campusdesk/actions) | Available |
| Merge blocked by a failing test | PR [#10](https://github.com/AliAliyev0/campusdesk/pull/10) | Done |
| Deployment and rollback | [rollback.md](process/rollback.md), [deploy-test.sh](../scripts/deploy-test.sh) | Done |
| Non-functional requirements | [nfr-results.md](reports/nfr-results.md) | NFR-4 partly shown, NFR-6 open |
| Defects | [defect-log.md](defects/defect-log.md) | Done; F-1 (plain pages only), F-2, F-4 and F-5 open |
| Kanban process | [kanban-policy.md](process/kanban-policy.md), [flow-metrics.md](process/flow-metrics.md), [improvements.md](process/improvements.md) | Final figures open |
| Risks | [risk-register.md](process/risk-register.md) | Status of 2026-12-28; final review open |
| Reviews with the Product Owner | [meetings/](meetings/README.md) | [Release review](meetings/release-acceptance-v1.0.0.md) (CD-38) carried out on 2026-12-30, review open |
| Reports | [interim-report.md](reports/interim-report.md), [final-report.md](reports/final-report.md) | Final report is a draft |
| Setup guide and independent setup | CD-33, CD-34 | *Open* |
| Release | Tag `v1.0.0`, its commit and its green CI run; [release notes](releases/v1.0.0.md) | *Open*, notes are a draft |
