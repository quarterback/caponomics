# AAR: committing the data layer

December 19, 2026. Branch `data-layer`.

Follows `aar-data-layer.md`, which records how the data layer was built. This run moved it into the repo as delivered, with four changes listed below. Nothing in the app reads these files yet. Wiring them in is part of the Svelte rebuild, per `integration-notes.md`.

## What went in

- `public/data/leagues/*.json`: 18 league files
- `public/data/systems/*.json`: 8 cap system presets
- `schemas/league.schema.json`
- `scripts/validate_data.py`, `scripts/refresh_data.py`
- `.github/workflows/refresh-data.yml`
- `docs/sources.md`, `docs/integration-notes.md`, `docs/aar-data-layer.md`
- `requirements-dev.txt` (new)

## Changes made on the way in

1. **The refresh workflow runs by hand only.** The weekly schedule is commented out in the workflow file, with the cron line kept for later. Spotrac, HoopsHype and PuckPedia refuse plain scripted fetches, and the NBA and NHL adapters are stubs, so a scheduled run would fail or commit nothing. Turn the schedule on once the adapters fetch through curl_cffi or Playwright.
2. **The workflow's league input goes through an environment variable.** The input was pasted straight into the shell script, which lets whoever starts a run inject shell commands. It now reaches the script as `$LEAGUE`.
3. **The test job runs the validator.** It ran `pytest`, but the repo has no Python tests, and pytest exits with an error when it finds none. Both jobs now install `requirements-dev.txt` first, so the validator checks the schema in CI (without `jsonschema` it skips that check).
4. **The validator reports a stale file once.** The freshness check ran inside the team loop, so a stale league printed one error per verified team (30 lines for the NBA). It now runs once per file.

## Current validator result

One error: `nba.json` is marked verified with an `asOf` of Oct. 1, 2026, 79 days ago, past the 60 day window for basketball. Its source was retrieved Dec. 19, 2026, so the question is whether `asOf` means the payroll snapshot date or the retrieval date. The validator reads it as the snapshot date. `mlb.json` (`asOf` Nov. 1, 2026) crosses the same 60 day line on Jan. 1, 2027.

## Left for later

- Wiring the JSON into the app, including `reconcileFillSalary` (rebuild)
- Rounding: the engine's money formatter turns $258.2M into "$258M" in rule notes (rebuild)
- NBA and NHL adapters, then the schedule
- The `asOf` definition above
