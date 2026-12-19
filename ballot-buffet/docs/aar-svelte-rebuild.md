# AAR: Svelte rebuild of Ballot Buffet

December 19, 2026. Branch `claude/serene-bardeen-mrhxbn`.

## What changed

The React app is gone. Ballot Buffet is now a SvelteKit single-page app with the static adapter,
built on the shared design system in `src/lib/ds/` (version 2, copied unchanged from the repo
root). The counting engine was reviewed and fixed in the same branch; see "Engine fixes" below.

### Count (`/`)

- A sticky line that names the winners, and says whether Portland's current count elects the same
  people on these ballots.
- Three pickers: the system to start from, the ballots to count, and the seats to fill.
- The count, round by round: one bar per candidate still in the count, a line at the threshold, and
  Previous, Next and a slider to step through the rounds. The note for the round reads above the
  bars. The full rounds table and the support table are one tap away.
- Rules as sentences. Each rule reads as a line with its choice or number inline. A number can be
  dragged, nudged with the arrow keys, or typed. Each rule says whether the charter or the city code
  sets it.
- A candidate panel and a plain list of measures, in place of the old tile grid.
- The More menu holds Edit the ballots as text, the generated district settings, About, and links
  to Cap Buffet and Lottery Lab.

### Compare systems (`/compare`)

Every system counted on the current ballots, in one table. A real district waits for a request,
because twelve counts take several seconds.

### Kept

- Shared links: `#b=` links from the old app open the same count.
- Ballot data moved from `public/data/` to `static/data/`. The served URLs are unchanged.

### Removed

- The three-column frame layout, the readout tiles, the camp bar chart and the spark bars.
- The dark theme and the theme button. The design system has no dark tokens yet.
- JetBrains Mono, GC North Sans and Zustand.

## Checked

- `svelte-check`: no errors. `vitest`: 23 tests pass. `vite build`: succeeds.
- In a headless browser at 1440px and 390px: all four Portland districts load, District 4 elects
  the certified winners, stepping rounds, changing a rule, changing seats, each counting method,
  a shared link, editing ballots as text (with a bad line), the district settings, and the compare
  page. No page errors and no sideways scroll.

## Not done

- No service worker, so it does not work offline as Cap Buffet does.
- The threshold line cannot be dragged. Set a share in the Threshold rule instead.
- The rule sentences are new wording built from the old labels. They need an editor's pass.

## Engine fixes

An independent review ran the engine against the certified Portland results and a set of edge cases.
Fixed:

- The last candidates are seated before any extra votes move, as City Code 2.08.030 C.2.a says.
  Before, a winner's extra votes moved first and padded the last candidate's total (District 1,
  Dunphy: 10,076.44 shown, 9,749.63 certified at the certified threshold).
- Meek and Warren no longer share the last winners' extra votes after the final seat. That step sent
  them all to "ran out" (District 1: 23.3% shown, 15.1% without it).
- Each round's "no choices left" and "discarded" figures are now taken at the start of the round,
  like the tallies, so every column adds up to the total.
- A hand-set threshold of 25% or less was labeled current law. It now needs an ordinance.
- The ballot text parser rejected too little: "10 xavier > bob" became a candidate named "avier".
  It now needs a colon or a spaced x after the count, treats # as a comment only at the start of a
  line, and gives an error for "=" and for a camp named on a ballot line.
- The most-supported group search could freeze for a minute on a real district with a low support
  share. The limit now counts ballots as well as groups.
- The rank-decay description said a ballot loses value "each time it moves". Extra-vote moves are
  not reduced, so it now says "each time its candidate is removed".

- Write-ins on the Portland ballots. The converter merged every write-in column into one
  candidate. The county counts only the "Uncertified Write In" column; a mark on a numbered
  write-in line counts as a mark but is not a choice. With that rule, all four districts match the
  certified valid-ballot totals, thresholds and first-round write-in totals (District 1: 42,871
  ballots, threshold 10,718, 277 write-ins). The four data files were regenerated from the county's
  cast vote records, downloaded from the links on multco.us.

Not fixed, and listed in the README: the certified
report's final extra-vote round, the single-seat majority rule, and "votes that ran out" for
systems with a separate count.
