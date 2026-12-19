#!/usr/bin/env python3
"""Refresh caponomics league data files from their declared sources.

Reads each static/data/leagues/*.json, re-pulls the figures its sources
list, and rewrites the file with new values and a bumped asOf. The GitHub
Action runs this on a schedule and commits the diff; the test suite gates
the commit, so a broken adapter never publishes.

Usage:
    python scripts/refresh_data.py                # refresh everything due
    python scripts/refresh_data.py --league mlb   # one league
    python scripts/refresh_data.py --dry-run      # print diffs, write nothing

Adapter status:
    mlb   parses Spotrac's payroll table, but Spotrac 403s plain urllib.
          Fetch with curl_cffi (tls impersonation) or Playwright before
          trusting the scheduled run. Same for nba (HoopsHype, 402) and
          nhl (PuckPedia, 403). Data shipped in the JSON files was pulled
          2026-12-19 and is current; this is a fetch-hardening issue, not
          a data issue.
    nba   parser stubbed pending human review of the team-name mapping.
    nhl   parser stubbed pending human review of the team-name mapping.
    other leagues: stubs that report needs-data. Add an adapter when you
    pick a source you trust; do not scrape a source you have not checked.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "static" / "data" / "leagues"

HEADERS = {"User-Agent": "caponomics-data-refresh/1.0 (github.com/quarterback/caponomics)"}


def fetch(url: str) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read().decode("utf-8", errors="replace")


class TableParser(HTMLParser):
    """Minimal table scraper: collects rows of cell text."""

    def __init__(self) -> None:
        super().__init__()
        self.rows: list[list[str]] = []
        self._row: list[str] | None = None
        self._cell: list[str] | None = None

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self._row = []
        elif tag in ("td", "th") and self._row is not None:
            self._cell = []

    def handle_data(self, data):
        if self._cell is not None:
            self._cell.append(data)

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self._cell is not None:
            self._row.append("".join(self._cell).strip())
            self._cell = None
        elif tag == "tr" and self._row:
            self.rows.append(self._row)
            self._row = None


def parse_money(text: str) -> int | None:
    m = re.search(r"\$([\d,]+)", text)
    return int(m.group(1).replace(",", "")) if m else None


def refresh_mlb(doc: dict) -> int:
    """Spotrac team payroll page: one row per team, payroll in dollars."""
    html = fetch(f"https://www.spotrac.com/mlb/payroll/{doc['season']}")
    parser = TableParser()
    parser.feed(html)
    updated = 0
    by_abbr = {t["id"]: t for t in doc["teams"]}
    for row in parser.rows:
        if len(row) < 3:
            continue
        abbr = row[1] if row[0].isdigit() else row[0]
        payroll = next((parse_money(c) for c in row if parse_money(c)), None)
        if abbr in by_abbr and payroll:
            by_abbr[abbr]["payroll"] = payroll
            by_abbr[abbr]["status"] = "verified"
            updated += 1
    return updated


def refresh_nba(doc: dict) -> int:
    """HoopsHype team payroll page: cap hit column is the payroll figure."""
    html = fetch("https://hoopshype.com/salaries/teams/")
    parser = TableParser()
    parser.feed(html)
    # TODO: map HoopsHype team-name cells to our team ids before writing values.
    # Until the mapping is reviewed by a human, report zero updates rather than
    # risk attaching the wrong payroll to the wrong team.
    return 0


def refresh_nhl(doc: dict) -> int:
    """PuckPedia teams page: projected cap hit column."""
    html = fetch("https://puckpedia.com/teams")
    parser = TableParser()
    parser.feed(html)
    # TODO: same mapping review as NBA. PuckPedia renders full team names.
    return 0


ADAPTERS = {"mlb": refresh_mlb, "nba": refresh_nba, "nhl": refresh_nhl}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--league", help="refresh one league id")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    files = sorted(DATA_DIR.glob("*.json"))
    if args.league:
        files = [DATA_DIR / f"{args.league}.json"]

    failures = 0
    for path in files:
        doc = json.loads(path.read_text())
        league_id = doc["id"]
        adapter = ADAPTERS.get(league_id)
        if adapter is None:
            missing = sum(1 for t in doc["teams"] if t["payroll"] is None)
            print(f"{league_id}: no adapter yet ({missing} teams need data)")
            continue
        try:
            updated = adapter(doc)
        except Exception as exc:  # noqa: BLE001 - report and continue with other leagues
            print(f"{league_id}: adapter failed: {exc}")
            failures += 1
            continue
        today = dt.date.today().isoformat()
        doc["asOf"] = today
        for src in doc["sources"]:
            src["retrieved"] = today
        print(f"{league_id}: {updated} teams updated")
        if not args.dry_run and updated:
            path.write_text(json.dumps(doc, indent=2) + "\n")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
