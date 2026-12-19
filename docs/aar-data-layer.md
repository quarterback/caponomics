# AAR: caponomics data layer rebuild

December 19, 2026

## What was wrong

Every league fact in Cap Buffet was a TypeScript literal compiled into the JS bundle. No sources, no as-of dates, no refresh path. Concretely, the shipped data was wrong in ten ways, the worst being: NFL cap from 2024 ($255.4M vs. the real $301.2M), an NHL cap figure that matches no season in history, an "NBA 2026" preset that was actually 2025-26, a WNBA league with 13 teams instead of 15 and pre-CBA payrolls, an MLB draft-pick penalty triggering $20M late, and an "MLB 2026 Proposal" preset built on invented numbers while the real owners' proposal (cap $258.2M, floor $180.2M, tabled Nov 3, 2026) sat in the news.

## What got built

A data layer that matches the house pattern from ballot-buffet, or-tennis-data, pesis, and pbbg-content-schema:

- Facts as JSON files under `public/data/`, fetched at runtime
- Sources and as-of dates inside every file, indexed in `docs/sources.md`
- A refresh script and GitHub Action with tests gating the data commit
- A JSON schema and a validator that fails CI on stale "verified" data
- Status discipline: `verified`, `carry-forward`, or `needs-data` with null payrolls. Nothing fabricated.

MLB, NBA, and NHL carry verified current figures (Spotrac, HoopsHype, PuckPedia). NFL rules are verified but team payrolls are flagged carry-forward. WNBA, MLS, NWSL, and PWHL team payrolls are null pending real sources, because guessing them was the old model's sin.

## What surprised me

The timing. The MLB CBA expired December 1, the owners locked out the players December 2, and the actual cap-versus-tax fight (owners at $258.2M cap / $180.2M floor, union at a $300M tax threshold) is exactly the simulation Cap Buffet exists to run. The tool's imaginary preset and the real negotiation can now sit side by side in the preset rail. That is the best possible advertisement for the product, and it fell out of fixing the data.

## What's left

- Engine: `reconcileFillSalary` (see integration notes), `minimumSalary` byService mode, LTIR as an exception module
- Adapters: NBA and NHL refresh adapters are stubs pending a human review of the team-name mapping. All three sources (Spotrac, HoopsHype, PuckPedia) block plain scripted fetches, so `fetch()` needs curl_cffi or Playwright before the scheduled workflow is armed
- Sources: Euro soccer wage bills need a real source decision
- WNBA/MLS per-team payrolls once the MLSPA guide and WNBA numbers publish

## Lesson

The stale numbers were never a research problem. They were a shape problem. Data baked into a bundle goes stale by construction; data as files with sources and a cron stays honest by construction.
