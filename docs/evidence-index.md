# Evidence Index — CampusDesk

**2027-01-01**, version 1.1.0. The version for assessment is the newest state of `main`; the earlier release v1.0.0 stays available under its tag.

| Topic | Evidence | Status |
|---|---|---|
| Repository | https://github.com/AliAliyev0/campusdesk | Available |
| Board | Linear project [*CampusDesk MVP*](https://linear.app/campusdesk) | Available to members |
| Proposal | [proposal.md](proposal.md) | Done |
| Requirements | [srs.md](requirements/srs.md), [stakeholder-analysis.md](requirements/stakeholder-analysis.md) | SRS v1.3, with a traceability table (§9) |
| Requirement change | [change-log.md](requirements/change-log.md) (CR-1, CR-2, CR-3), PR [#17](https://github.com/AliAliyev0/campusdesk/pull/17), PR [#28](https://github.com/AliAliyev0/campusdesk/pull/28), PR [#71](https://github.com/AliAliyev0/campusdesk/pull/71) | Done |
| Diagrams | [diagrams/](diagrams/README.md) | Use cases, classes, states, three sequences. Notifications, closures and the waiting list are not in the class diagram |
| TDD | [cycles.md](tdd/cycles.md); Red, Green and Refactor commits are kept, not squashed | 23 cycles, at least one by each member |
| Fault injection | [fault-injection.md](tdd/fault-injection.md) | Done |
| Acceptance tests | [acceptance-tests.md](requirements/acceptance-tests.md) | AT-1 to AT-4 |
| Coverage | Artifact `coverage-report` and job summary of each CI run | 99.6 % of rule lines |
| CI | [ci.yml](../.github/workflows/ci.yml), [runs](https://github.com/AliAliyev0/campusdesk/actions) | Available |
| Merge blocked by a failing test | PR [#10](https://github.com/AliAliyev0/campusdesk/pull/10) | Done |
| Deployment and rollback | [rollback.md](process/rollback.md), [deploy-test.sh](../scripts/deploy-test.sh) | Done |
| Non-functional requirements | [nfr-results.md](reports/nfr-results.md) | NFR-4 partly met, NFR-6 open |
| Defects | [defect-log.md](defects/defect-log.md) | Done; all findings of PO review #2 are fixed |
| Kanban process | [kanban-policy.md](process/kanban-policy.md), [flow-metrics.md](process/flow-metrics.md), [improvements.md](process/improvements.md) | Figures of 2026-12-31, 17:50; last snapshot 2027-01-01 |
| Risks | [risk-register.md](process/risk-register.md) | Final review on 2026-12-31 |
| Reviews with the Product Owner | [meetings/](meetings/README.md) | [Release review](meetings/release-acceptance-v1.0.0.md) (CD-38) carried out on 2026-12-30, checked by Jalil on 2026-12-31 |
| Reports | [interim-report.md](reports/interim-report.md), [final-report.md](reports/final-report.md) | Updated for v1.1.0 |
| Contributions | [final-report.md, section 11 and appendix](reports/final-report.md) | From the history of Git, GitHub and Linear |
| Setup guide and independent setup | [INSTALL.md](../INSTALL.md), [reset-demo.sh](../scripts/reset-demo.sh), [timed trial](reports/nfr-results.md#december-31-technical-setup-and-first-booking) | Guide done; no first-time user has tried it |
| Release | Tag [`v1.0.0`](https://github.com/AliAliyev0/campusdesk/releases/tag/v1.0.0) on commit `5cded21`, CI run [53008913433](https://github.com/AliAliyev0/campusdesk/actions/runs/53008913433); [release notes](releases/v1.0.0.md) | Done |
| Version 1.1.0 | PR [#71](https://github.com/AliAliyev0/campusdesk/pull/71) and [#72](https://github.com/AliAliyev0/campusdesk/pull/72), CI run [53188950842](https://github.com/AliAliyev0/campusdesk/actions/runs/53188950842) on `main` at `844826f`: green, 342 tests; [release notes](releases/v1.1.0.md) | Code on `main`; the tag `v1.1.0` follows after the documents are merged |
