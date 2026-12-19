# AAR: Svelte rebuild of Cap Buffet

December 19, 2026. Branch `svelte-rebuild`, built on `data-layer`.

## What changed

The React app is gone. Cap Buffet is now a SvelteKit 3 / Svelte 5 single-page app with the static
adapter, wired to the JSON data layer, and installable and usable offline as a progressive web app.
The engine in `src/engine/` is untouched apart from one formatting fix (below), and all 63 engine
tests pass.

### Cap system (`/`)

- A sticky scoreboard: how many teams break the rules, then how many break each rule and how many
  pay tax.
- A league picker and a "Start from" picker. Choosing a system loads its home league; the league
  picker can then test it on any other league.
- A status line under the pickers: the system's status (in force, proposed, expired, illustrative,
  or changed) and the payroll source and as-of date from the league file. Leagues whose payrolls
  are still `needs-data` say so plainly.
- The team chart: every team on one payroll axis, inside-the-rules teams in the top band and teams
  breaking a rule in the bottom band, with a line for each cap, hard cap, floor, tax line and
  apron. Lines for rules set as a fixed figure can be dragged or moved with the arrow keys; lines
  set as a percent of the cap are drawn but locked.
- Rules as sentences. Each rule reads as one line with its key numbers inline; a number can be
  dragged sideways, nudged with the arrow keys, or selected and typed. "More settings" opens the
  full generated form. Removing a rule shows an Undo toast.
- A team panel with the payroll, a meter marked at every line, the distance to each line, every
  reason the team breaks a rule, penalties, and the cap sheet.
- A sortable table of all teams, one tap away.
- A challenge: get the number of teams breaking the rules down to about a sixth of the league.
- The More menu keeps save, open, remixes, currency and the links to Lottery Lab and Ballot Buffet.

### Expansion draft (`/expansion`) and Cup format (`/cup`)

One shared screen (`src/lib/rulebook/`): a stats bar, the starting model and league, the rule list
with on/off switches and generated settings, the rulebook, the cup access list, and comparison
with any preset.

### Data layer wiring

- `src/lib/data/leagues.ts` fetches `static/data/leagues/*.json` and builds each league with
  `reconcileFillSalary`: named stars keep their salaries and the rest of the roster absorbs the
  difference, floored at the league minimum. Teams with a null payroll are filled at the league
  minimum and flagged as estimated.
- `src/lib/data/systems.ts` fetches `static/data/systems/*.json`. Leagues without a sourced system
  (PWHL, CFL, KBO, NPB, IPL, A-League) keep their TypeScript presets, labeled as illustrative. The
  invented `mlb-2026` preset is no longer offered.
- The NWSL file's `overCapException` kind maps to the engine's `exception` module. Without that,
  the deserializer dropped the rule.
- A system is evaluated against the league's payroll season, so the owners' proposal, which takes
  effect in 2028, is tested on 2026 payrolls instead of an empty 2028 season.
- Notes that contain maintainer instructions (sentences naming a `.json` file) are trimmed from the
  rule text readers see. Notes stay out of the team panel; they describe the system, not a team.

### Data folder moved

SvelteKit serves files from `static/`, so the data layer moved from `public/data/` to
`static/data/`. The validator, the refresh script, the refresh workflow and the data docs now point
there. The served URLs are unchanged (`/data/leagues/mlb.json`).

### Engine change

`fmtMoney` now keeps one decimal for millions and adds billions: `$258.2M`, not `$258M`. Cap
figures are negotiated to the hundred thousand, and the engine's own messages read wrong when the
decimal is dropped.

### Copy

Sentence case throughout, no dashes in preset names (`NHL 2021: Seattle Kraken`), AP numerals
(one through nine spelled out, numbers that open a sentence spelled out), money spelled out in
sentences and short in tables. "Blank, invent your own" presets are now "Start from scratch."

### PWA

`src/service-worker/index.ts` precaches the build, the static files and the data, serves from the
cache first, and falls back to the app shell for every route offline. Cache matches ignore `Vary`,
because module scripts are requested with an Origin header and otherwise miss the cache. The layout
offers a reload when a new version is waiting. `vercel.json` sets the framework to Other, adds the
single-page rewrites, and sends `no-cache` for the service worker, manifest and data files.

### Links

Old links keep working: `#r=` opens a cap system on the MLB league, and `#x=` and `#c=` on the root
redirect to the Expansion draft and Cup format pages. New links add `&l=` (league) and `&s=`
(starting system).

## Checked

- `svelte-check`: no errors or warnings. `vitest`: 63 tests pass. `vite build`: succeeds.
- In a headless browser: dragging the cap line, arrow keys on the floor line, typing into a rule
  number, turning a rule off, adding a rule, sorting the table, switching systems and leagues,
  copying a link, the expansion and cup screens, an old-style `#x=` link, and the whole app offline
  after one visit. No page errors.

## Not done in this run

- Styling is the interim navy palette. The tokens in `src/lib/ds/tokens.css` are the only place
  colors live, so a restyle changes that file.
- General Sans has no tabular figures, so numbers in columns don't align digit for digit. The
  replacement typeface needs the `tnum` feature.
- The dark theme from the old app is not rebuilt yet.
- GSAP is not in yet; the chart moves with CSS transitions.
- Lottery Lab still runs the old interface. The design system folder is ready to copy into it.
