# After action record: Seattle and Las Vegas in the Expansion draft tool

Date: December 18, 2026. Branch: `svelte-rebuild`.

## Goal

Put the NBA's expected 2029-30 expansion teams, Seattle and Las Vegas, into the Expansion draft tool as a starting point people can remix with rules from other leagues. The league's reported 2029 proposal depends on draft picks, which the tool doesn't model, so it isn't built as rules.

## What changed

- Expansion models can name their new teams (`newTeams`). Names show only when the count matches, so changing the number of new teams hides them and changing it back restores them. Saved files and shared links keep the names.
- New starting point, "NBA 2029: Seattle and Las Vegas," now the default on the Expansion draft screen. It uses the NBA's standing two-team rules from 1995: 8 protected players per team, at least one player exposed, at most one player taken from each team, a shared pool with the first pick rotating, and the 2004 cap ramp of 66% and 75%.
- A house rule note records the reported proposal from ESPN in December 2026: whole-roster protection for three second-round picks, Nos. 4 and 5 in the 2029 draft, no waiving of drafted contracts without a cap charge, and a second mid-level exception in the first season. The note says nothing is final.
- The historical starting points now name their new teams too, from Seattle in 2021 to the 1988-89 wave of Charlotte, Miami, Orlando and Minnesota.
- The sentence under the pickers no longer opens with a number: "The NBA's 30 existing teams add 2 new teams: Seattle and Las Vegas." UI-TEXT.md now says a draggable number always shows as a numeral, so a sentence never starts with one.

## Checks run

- `npm run check:text`: no pattern problems.
- `svelte-check`: 0 errors, 0 warnings. `vitest`: 65 tests pass, including two new ones for named teams. `vite build` succeeds.
- In Chrome: the Expansion draft screen opens on NBA 2029 with Seattle and Las Vegas named and the note shown; moving to 3 teams hides the names and back to 2 restores them; the 1995 starting point names Toronto and Vancouver; the expansion and cup scripts pass with no console errors.

## Not done

- The rule sentences on this screen still use numerals and symbols where UI-TEXT.md calls for words, such as "at least 1 player," "All 2 expansion teams" and "≤ 1" in the stats bar. They come from each rule's `describe()` output and the summary, which still need a pass against the standard.
