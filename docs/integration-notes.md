# Integration notes: wiring the JSON data layer into caponomics

For the agent doing the interface build. The goal: no league fact lives in a compiled TypeScript module anymore. Data ships as JSON, the engine consumes it.

## What changed

- `static/data/leagues/*.json`: 18 league files. Teams, payrolls, roster rules, sources, `asOf` dates.
- `static/data/systems/*.json`: 8 cap system presets as data (module kinds and params match `src/engine/modules/` one to one).
- `schemas/league.schema.json`: contract for league files. CI validates.
- `scripts/refresh_data.py` + `.github/workflows/refresh-data.yml`: scheduled refresh, tests gate the commit.
- `docs/sources.md`: every figure's source, status, and the corrections list.

## Consuming leagues

Replace the imports from `src/data/rosters/*.ts` with a runtime fetch plus the existing `buildLeague()`:

```ts
const doc = await fetch(`/data/leagues/${leagueId}.json`).then(r => r.json())
const league = buildLeague({
  id: doc.id, name: doc.name, sport: doc.sport,
  currency: doc.currency, year: Number(doc.season.slice(0, 4)),
  teams: doc.teams.map(t => ({
    id: t.id, name: t.name, stars: t.stars ?? [], fillTo: t.fillTo ?? 26,
    fillSalary: reconcileFillSalary(t, doc.rosterRules),
  })),
})
```

One engine adjustment needed: `buildLeague()` fills rosters at a flat `fillSalary`, so stars plus filler rarely sums to the sourced payroll. Add `reconcileFillSalary(team, rules)`: `(team.payroll - sum(star salaries)) / (fillTo - stars.length)`, floored at the league minimum salary. The sourced payroll stays authoritative; filler absorbs the difference. When `payroll` is null (`needs-data`), fall back to the flat fill and show the league as estimated in the UI.

## Consuming systems

Presets in `src/presets/*.ts` become thin loaders over `static/data/systems/*.json`. Module kinds and param shapes already match the engine's catalog, so a preset file is a fetch plus the existing `Td()`/`b()` instantiation path. Keep `blank.ts` (Invent Your Own) as is.

New presets worth surfacing in the rail:

- **MLB Owners' Proposal (Nov 2026)**: the real one. Cap $258.2M, floor $180.2M, from 2028.
- **MLB Luxury Tax (2022-26 CBA, final year)**: mark it `status: expired` in the UI. The CBA expired Dec 1, 2026; there is a lockout. That context is the whole reason to open the tool right now.

## Notes and edge cases

- NHL payrolls above $104M are LTIR situations. The engine should render an exception, not a violation. There is a passThrough note in the system file; an `overCapException` module instance would be better.
- NBA minimum salary scales by service. The `minimumSalary` module has a flat mode today; add a `byService` mode (the param is already named in the system file).
- NWSL's High Impact Player rule maps to `overCapException` with `amount: 1000000`.
- MLS is not a cap league in the NHL sense. The preset models the $6.425M budget as the cap formula plus `designatedPlayer` and two `allocationPool` modules (GAM, TAM). It will not behave like the other leagues in the simulator; that is correct, not a bug.
- The workflow expects `requirements-dev.txt` (pytest, jsonschema) and a `npm test` script that runs the engine tests. Both exist in some form already; wire them in.

## What I deliberately did not do

- No engine changes. The engine is fine; the data was the problem.
- No per-player data beyond the handful of named stars. Full rosters are a later project and a different source (Spotrac per-team pages, one fetch each).
- Euro soccer stays unsourced estimates, flagged. Wage bills there need a real source decision (Capology vs. club accounts), which is Ron's call.
