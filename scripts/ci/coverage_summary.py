#!/usr/bin/env python3
"""Print a Markdown coverage summary from the JaCoCo CSV report (NFR-5).

Usage: python3 scripts/ci/coverage_summary.py [target/site/jacoco/jacoco.csv]
The 80 % limit itself is enforced by the JaCoCo check in pom.xml. RULE_CLASSES
must match the <includes> of that check.
Standard library only.
"""
import csv
import sys

RULES_PACKAGE = "com.campusdesk.reservation.rules"
RESERVATION_PACKAGE = "com.campusdesk.reservation"
RULE_CLASSES = ("ReservationBookingService", "ReservationCancellationService", "ReservationStatus")


def is_rule_code(row):
    return row["PACKAGE"] == RULES_PACKAGE or (
        row["PACKAGE"] == RESERVATION_PACKAGE and row["CLASS"].startswith(RULE_CLASSES))


def percent(rows, counter):
    covered = sum(int(row[f"{counter}_COVERED"]) for row in rows)
    total = covered + sum(int(row[f"{counter}_MISSED"]) for row in rows)
    return f"{100 * covered / total:.1f} % ({covered}/{total})" if total else "n/a"


path = sys.argv[1] if len(sys.argv) > 1 else "target/site/jacoco/jacoco.csv"
with open(path, newline="", encoding="utf-8") as report:
    all_rows = list(csv.DictReader(report))
rule_rows = [row for row in all_rows if is_rule_code(row)]
if not rule_rows:
    sys.exit(f"No business rule classes found in {path}")

print("### Test coverage (JaCoCo)")
print("| Scope | Lines | Branches |")
print("|---|---|---|")
print(f"| **Business rules** (NFR-5, limit 80 % of lines) | {percent(rule_rows, 'LINE')} | {percent(rule_rows, 'BRANCH')} |")
for row in sorted(rule_rows, key=lambda row: row["CLASS"]):
    print(f"| `{row['CLASS']}` | {percent([row], 'LINE')} | {percent([row], 'BRANCH')} |")
print(f"| Whole application | {percent(all_rows, 'LINE')} | {percent(all_rows, 'BRANCH')} |")
