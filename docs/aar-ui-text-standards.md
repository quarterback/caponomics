# After action record: UI text standards

Date: December 18, 2026. Branch: `svelte-rebuild`. Design system version 3.

## Goal

Give Cap Buffet and Lottery Lab one written standard for every word on screen, built from the 18F Content Guide, the Federal Plain Language Guidelines and Microsoft's UI text rules, and bring both sites in line with it.

## What changed

- Added `src/lib/ds/UI-TEXT.md`. It sets rules for every string, number style, a standard for each interface element (definition, case and punctuation, noun or verb phrase, length, examples), a word list, and a four-step review. Where the sources disagree, the standard says which rule wins and why. It sits in the shared design system folder, so both repos carry the same copy.
- Added `src/lib/ds/ui-text-check.mjs` and an `npm run check:text` script. It flags dashes used as punctuation, arrow glyphs, exclamation points, ampersands, "please," vague link text, three-period ellipses, "e.g." and words the word list rules out. A file whose text never reaches the screen as written can opt out with a comment that gives the reason.
- The review steps use Red Pen Editor (quarterback/red-pen-editor) for copy longer than one sentence and the removal test from the no-AI-design-slop skill (MengTo/Skills) for headings, labels, badges and notes.

## Cap Buffet fixes

- Rule names in the engine are now sentence case at the source, such as "Luxury tax" and "Must-protect clauses."
- The team table's status column says "Inside the rules" and "Breaks the rules" in place of "Legal" and "Illegal." The hard cap and salary floor rules dropped "illegal" from their descriptions and settings.
- Labels with notes such as "(0 = off)" and "(blank = none)" now carry that note as help text: "Use 0 to turn it off."
- Abbreviated labels were written out: "Min" and "Max" became "Fewest," "Most," "Minimum" or "Maximum"; "DP cap relief" became "Designated player cap relief"; "GAM + TAM" became "GAM and TAM"; "Rounds & order" became "Rounds and order."
- Placeholders that began "e.g." now begin "For example."
- League names in the roster data lost their dashes: "NBA, all 30 teams."
- Field labels became noun phrases: "Cap system," "League," "Currency" and "Starting point." "Nothing" in the comparison list became "No comparison," and the import button names what it opens.
- "Breaks 3 rules" spells out counts under 10.
- The About text dropped a sentence that only restated the next one, and the estimated-payroll notice dropped a contrast frame.
- The designated player test now looks for the new readout label.

## Checks run

- `npm run check:text`: no pattern problems.
- `svelte-check`: 0 errors, 0 warnings. `vitest`: 63 tests pass. `vite build` succeeds.
- In Chrome: the main interaction script passes with no console errors, and at 360 pixels wide no button wraps and nothing scrolls sideways on any of the three screens.

## Not done

- The sentences that rules write about themselves (each rule's `describe()` output) were checked by the pattern script only, not read one by one against the element standards.
