#!/usr/bin/env python3
"""Print a Markdown coverage summary from the JaCoCo CSV report (NFR-5).

Usage: python3 scripts/ci/coverage_summary.py [target/site/jacoco/jacoco.csv]
The 80 % limit itself is enforced by the JaCoCo check in pom.xml. The rule classes
are read from the <includes> of that check, so both always cover the same code.
Run it in the project folder.
Standard library only.
"""
import csv
import re
import sys
from fnmatch import fnmatchcase

with open("pom.xml", encoding="utf-8") as pom:
    RULE_CLASSES = re.findall(r"<include>(com/campusdesk/[^<]+)</include>", pom.read())


def is_rule_code(row):
    name = f"{row['PACKAGE']}.{row['CLASS']}".replace(".", "/")
    return any(fnmatchcase(name, pattern) for pattern in RULE_CLASSES)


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
