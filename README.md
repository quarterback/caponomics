# Cap Buffet

**Salary Cap Imagineering**

Build a salary cap, pick a roster and see whether the team can keep it. Try the hockey cap on an NBA roster or give the NFL a second spending threshold like the NBA's second apron. You can set a payroll floor, tax teams for overspending or make exceptions for individual contracts.

In [one test](src/engine/__tests__/workarounds.test.ts), three players earn $50 million, $40 million and $30 million. The team is $20 million over a $100 million cap. Add an amnesty rule that excludes the largest contract and the team has $30 million to spare. The players and salaries stay the same. Only the amount the league counts changes.

> It's a **calculator, not a prescription.** It computes the *consequences* of whatever rules you
> invent and passes no judgment on whether a cap design is good or fair. Financials are arbitrary —
> set the cap to $40 if you want. A minor league, the A-League, the CFL, a fantasy league — any
> scale works.

## Run it

```bash
npm install
npm run dev        # dev server
npm run build      # static build to dist/
npm run preview    # serve the built app
npm test           # engine tests (Vitest)
npm run check      # type check (svelte-check)
```

Needs Node 22.17 or later. Fully client-side: SvelteKit 3 and Svelte 5 with the static adapter,
no backend. All cap math runs in the browser, and the app works offline once loaded (it is a
progressive web app with its own service worker).

## Deploy (Vercel / Netlify)

`vercel.json` sets the framework to Other, `npm run build`, the `dist/` output, the single-page
rewrites, and cache headers that let the service worker and data files update promptly.
`netlify.toml` does the same for Netlify. Either platform rebuilds on every push.

## How it's built

- `src/engine/` is the pure, framework-free engine. `evaluateRuleset(league, ruleset)` returns a
  `ComplianceReport`, run per team and year in three phases (environment, charge, validate).
  - `module.ts`: the `CapModuleDef` interface and the param schema that generates each rule's
    settings form.
  - `catalog.ts`: the `MODULE_CATALOG` / `MODULE_MAP` registry.
  - `modules/`: one file per mechanic (`hardCap`, `luxuryTax`, `apron`, `maxContract`, and so on).
  - `serialize.ts`: rulesets are plain JSON, saved to files or shared in the URL hash.
- `static/data/` is the data layer: league payrolls and sourced cap systems as JSON, each with
  sources and an as-of date, checked by `scripts/validate_data.py` against `schemas/`. See
  `docs/sources.md` and `docs/integration-notes.md`.
- `src/lib/data/` loads those files (`leagues.ts`, `systems.ts`). Leagues without a sourced
  system keep their illustrative TypeScript presets in `src/presets/`.
- `src/lib/ds/` is the design system: tokens (`tokens.css`), the header, sheets, the scrubbable
  number, the switch, the settings form and the undo toast. It is self-contained so the same
  folder can be copied into Lottery Lab.
- `src/lib/cap/` is the Cap system screen: rule sentences, the team chart with draggable lines,
  the team panel and the sortable table.
- `src/lib/rulebook/` is the shared screen for the Expansion draft and Cup format tools.
- `src/routes/` holds the three pages (`/`, `/expansion`, `/cup`) and the root layout.
- `src/service-worker/` precaches the app and data for offline use.

Shared links from the earlier version keep working: `#r=` opens a cap system, and `#x=` and `#c=`
redirect to the Expansion draft and Cup format pages.

There's also a second surface built on the same spine: the **Expansion Draft** tab
(`src/engine/expansion/`), a rules *constructor* for expansion-draft models. Compose protection
schemes, exemptions, exposure minimums, selection limits, rounds, and financial windows from the
same kind of mix-and-match modules; load historical presets (NHL 2021, WNBA 2026 two-team, MLS,
NBA 1988 to 2004, NFL 2002, MLB 1992/1997) or invent your own. It renders the model as a
plain-language rulebook with side-by-side comparison against any preset — and deliberately
runs no "who would get picked" simulation. See `docs/expansion-draft-plan.md`.

A third surface, the **Cup Format** tab (`src/engine/cup/`), builds an in-season cup from rules:
groups, standings, tiebreakers, who advances, knockout rounds, which games count in the standings,
and prizes. It ships the NBA Cup as played plus invented MLB and NHL cups, and writes the format
out as a rulebook. It has no schedules or results, so it does not say who would win. See
`docs/aar-cup-format-tab.md`.

## Sibling: Ballot Buffet

`ballot-buffet/` is a self-contained fork of the same idea for ranked-choice voting: compose a
single-transferable-vote count from interchangeable rules and run any ballots through it. It has its
own `package.json` and README and does not affect the Cap Buffet build.

## Status

MVP: **construct a cap system + check roster compliance**, plus the expansion-draft rules
constructor. A live trade/transaction sandbox, side-by-side system comparison, and the
transaction-derived modules (proration/dead money, buyouts, retention, exceptions) are
designed-for but deferred. See `docs/mvp-plan.md`.
