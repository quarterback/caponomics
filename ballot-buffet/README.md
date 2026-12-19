# Ballot Buffet

A ranked-choice counting lab, forked from Cap Buffet. Build a single-transferable-vote count from
interchangeable rules, load any set of ballots, and see who wins. Portland's 2024 count is one of
twelve presets.

Live at **https://ballot.capbuffet.com/** (Vercel project with root directory `ballot-buffet/`).

> A calculator, not a prescription. It reports what a counting rule does to a set of ballots.

## Run it

```bash
npm install
npm run dev        # dev server
npm run build      # static build in dist/
npm test           # engine unit tests (Vitest)
npm run check      # type check
```

A client-side SvelteKit app with the static adapter, on the same design system as Cap Buffet
(`src/lib/ds/`, copied unchanged from the repo root). This folder is self-contained, so it can be
lifted into its own repository or deployed by pointing Vercel or Netlify at `ballot-buffet/`.

## What you can change

| Rule slot | Options |
| --- | --- |
| Machine | round-by-round STV · Meek / Warren keep values · consent committee (MCPC) · first choices only |
| Threshold | Droop · exact Droop · Hare · any custom share |
| Surplus transfers | all ballots (WIGM) · last parcel · none; all at once or largest first; 4-decimal or exact arithmetic |
| Elimination | fewest votes · bottom-two runoff (BTR) · lowest Borda (STV-B) |
| Transfer value | rank decay: share of a ballot kept when it moves after an elimination |
| Completion | elect whoever remains · send open seats to a fresh full-value count |
| Held-out seats | 0…all seats filled by a districtwide Condorcet or instant-runoff count (2+1 hybrid, sequential RCV) |
| MCPC | consent depth (top-N) and the mandate μ every winner must hold |

Seats are set on the contest, so any rule can be run as a 3-seat district or a single-member one.

## Presets

Portland 2024, Meek method, Warren method, Last-parcel Gregory, Bottom-two runoff, Borda elimination,
Hare threshold with a separate count, Two-plus-one hybrid, Rank-decay transfers,
Most-supported group (MCPC), A separate count for each seat, First-choice plurality.

## Ballot sets

### Real ballots: Portland, November 2024
All four council districts, converted from Multnomah County's published cast vote records. Each
district loads when you choose it. The Portland preset elects the certified winners in all four.

| District | Valid ballots | Candidates | Distinct rankings |
| --- | --- | --- | --- |
| 1 | 42,871 | 16 and write-ins | 18,894 |
| 2 | 77,157 | 22 and write-ins | 41,108 |
| 3 | 84,515 | 30 and write-ins | 40,703 |
| 4 | 76,717 | 30 and write-ins | 38,257 |

To add another contest, download its cast vote record from the county and run:

```bash
python3 scripts/convert_cvr.py <cvr.csv> static/data/<name>.json "<display name>"
```

Then add an entry to `REAL_SETS` in `src/engine/real.ts`. The script header explains how ballots
with skipped ranks, overvotes and repeated candidates are read.

### Test sets

- **Free radicals / Disciplined slates** — a seeded synthetic district (3,000 voters, 18 candidates,
  three camps) at low and high slate cohesion. Cohesion, field size, bullet-voting rate, ranking limit
  and camp sizes are all sliders.
- **Seven small candidates, one backup** — the 100-voter case where rank decay flips a 26–22 majority.
- **60 / 40 blocs** — proportional 2–1 versus a majoritarian sweep.
- **Majority that won't rank** — 56% wins one seat of three.
- **Center squeeze** — one seat; the head-to-head winner has the fewest first choices.

Candidates get a random first name and surname from `src/engine/names.ts`, a pool of about 1,950
surnames and 900 first names taken from the viperball repo's name pools. Any match with a real
person is a coincidence. The same seed gives the same names, and moving a slider keeps them. A
coloured square beside a name shows the candidate's camp.

Or paste your own: one line per group, `26: A > B > C`.

## Readouts

- Winners, and how each was seated.
- Least-supported winner: the share of voters who ranked that winner in their top three.
- Voters who ranked a winner, and voters whose first choice won.
- Votes that ran out: vote value that ended with no candidate.
- Winners seated below the threshold.
- Losers preferred to a winner in a head-to-head comparison.
- Seats against first-choice share, by camp.
- The round-by-round table, and every preset run on the same ballots.

## Charter or code

Each rule is tagged by where it lives in Portland law, and each system gets a reading: current law,
changeable by ordinance, or needs a charter amendment. Charter §3-102 fixes STV, a threshold tied to
the number of seats, surplus transfers to next-ranked candidates and elimination of the lowest-polling
candidates; City Code 2.08.030 holds the arithmetic. This is a plain reading of the text, not legal
advice.

## Known limits

- The generated district is synthetic. The real sets are a re-tally: voters ranked as they did
  under the current rules, and would not necessarily rank the same way under different ones.
- The real counts elect the certified winners in all four districts. Valid-ballot totals,
  thresholds and first-round write-in totals match the certified count in all four (a test pins
  them), and District 1's final tallies match to the cent. Later rounds in Districts 2 to 4 were
  checked against a transcription of the county's tables, not the county's own files.
- The county's files are linked from its "Turnout and statistics, November 2024 general election"
  page on multco.us. They are 100 to 160 MB each and are not kept in this repo.
- The count stops when the last seat is filled. The certified report also moves the last winners'
  extra votes, so it shows one more round in Districts 2, 3 and 4.
- With one seat, the Portland preset still uses the multi-seat rules, not the single-seat majority
  rule in the code. The winner is the same.
- "Votes that ran out" covers the main count only. Separate counts for held-out seats are not
  included, so that figure is not comparable across those systems.
- Ties are broken deterministically (fewest first choices, then ballot order); Portland draws lots.
- Meek/Warren use floating-point iteration to a tolerance, not a certified reference implementation.
- BTR and Borda elimination use the ballots still in play at their current value.
- MCPC tests every group of winners when the work is small enough (up to 60,000 groups, and 50
  million group-ballot checks), then builds the group one seat at a time.
- Only ties for last place in a lowest-vote count add a note. Other ties are broken the same fixed
  way without one.
- CPO-STV, Schulze STV, Wright and whole-ballot sampling methods are not implemented.

## Layout

- `src/engine/count.ts` — the counting engine (`runCount(profile, system, seats)`).
- `src/engine/systems.ts` — presets and the charter-fit reading.
- `src/engine/profiles.ts` — ballot sets, generator, text format.
- `src/engine/metrics.ts` — the yardsticks.
- `src/ui/` — React shell; `base.css` is Cap Buffet's stylesheet, `app.css` the additions.
