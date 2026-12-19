# AAR: Svelte rebuild of Ballot Buffet

December 19, 2026. Branch `claude/serene-bardeen-mrhxbn`.

## What changed

The React app is gone. Ballot Buffet is now a SvelteKit single-page app with the static adapter,
built on the shared design system in `src/lib/ds/` (version 2, copied unchanged from the repo
root). The counting engine in `src/engine/` was not changed in this pass apart from the data path.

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
