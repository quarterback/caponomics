#!/usr/bin/env python3
"""Validate public/data files against their schemas.

Runs in CI before and after every refresh. Fails the build on:
  - schema violations
  - verified figures older than their sport's freshness window
  - needs-data teams with fabricated payrolls (payroll must be null, not guessed)
"""

import datetime as dt
import json
import sys
from pathlib import Path

try:
    import jsonschema
except ImportError:
    jsonschema = None

ROOT = Path(__file__).resolve().parent.parent
SCHEMA = json.loads((ROOT / "schemas" / "league.schema.json").read_text())

# Days a "verified" figure may sit before CI complains. Cap numbers move
# annually; payrolls move weekly in season.
FRESHNESS_DAYS = {"baseball": 60, "basketball": 60, "hockey": 60, "football": 120, "soccer": 180, "cricket": 365}


def check(path: Path) -> list[str]:
    errors = []
    doc = json.loads(path.read_text())
    if jsonschema:
        try:
            jsonschema.validate(doc, SCHEMA)
        except jsonschema.ValidationError as exc:
            errors.append(f"schema: {exc.message}")
    for team in doc.get("teams", []):
        if team["status"] == "needs-data" and team["payroll"] is not None:
            errors.append(f"{team['id']}: needs-data team has a payroll value")
    # Freshness is a property of the file's asOf date, so report it once per
    # file rather than once per verified team.
    if any(team["status"] == "verified" for team in doc.get("teams", [])):
        window = FRESHNESS_DAYS.get(doc["sport"], 90)
        age = (dt.date.today() - dt.date.fromisoformat(doc["asOf"])).days
        if age > window:
            errors.append(f"{doc['id']}: verified data is {age} days old (window {window})")
    return errors


def main() -> int:
    all_errors = []
    for path in sorted((ROOT / "public" / "data" / "leagues").glob("*.json")):
        for err in check(path):
            all_errors.append(f"{path.name}: {err}")
    for err in all_errors:
        print(f"ERROR {err}")
    print(f"{len(all_errors)} errors")
    return 1 if all_errors else 0


if __name__ == "__main__":
    sys.exit(main())
