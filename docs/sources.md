# Data sources

Every figure in `static/data/` carries its source in the file itself. This doc is the index, with status as of December 19, 2026.

## Verified this cycle

| Data | Value | Source | Retrieved |
| --- | --- | --- | --- |
| MLB 2026 team payrolls (all 30) | see mlb.json | [Spotrac 2026 payroll tracker](https://www.spotrac.com/mlb/payroll/2026) | 2026-12-19 |
| MLB CBT threshold 2026 | $244M | 2022-26 CBA (final year) | 2026-12-19 |
| MLB CBA status | Expired Dec 1, 2026; lockout began Dec 2, 2026 | [ESPN](https://www.espn.com/mlb/) | 2026-12-19 |
| MLB owners' proposal (Nov 3, 2026) | Cap $258.2M, floor $180.2M, from 2028 | [ESPN](https://www.espn.com/mlb/) | 2026-12-19 |
| MLBPA counter | Keep luxury tax, raise threshold to $300M | [ESPN](https://www.espn.com/mlb/) | 2026-12-19 |
| NBA 2026-27 cap / floor | $164,961,000 / $148,465,000 | [HoopsHype](https://hoopshype.com/salaries/teams/) | 2026-12-19 |
| NBA 2026-27 tax / aprons | $200,428,000 / $209,015,000 / $221,686,000 | [HoopsHype](https://hoopshype.com/salaries/teams/) | 2026-12-19 |
| NBA 2026-27 team payrolls (all 30) | see nba.json (cap hit column) | [HoopsHype](https://hoopshype.com/salaries/teams/), updated Oct 1, 2026 | 2026-12-19 |
| NHL 2026-27 upper / lower limit | $104M / $76.9M | [PuckPedia](https://puckpedia.com/teams) | 2026-12-19 |
| NHL 2026-27 team cap hits (all 32) | see nhl.json | [PuckPedia](https://puckpedia.com/teams) | 2026-12-19 |
| NFL 2026 salary cap | $301.2M | [NFL.com](https://www.nfl.com) | 2026-12-19 |
| WNBA 2026 cap (new CBA) | $7M; supermax ~$1.4M; min above $300K | [ESPN](https://www.espn.com/wnba/) | 2026-12-19 |
| WNBA expansion | 15 teams in 2026 (Portland Fire, Toronto Tempo join) | [WNBA](https://www.wnba.com) | 2026-12-19 |
| MLS 2026 budget / max charge | $6,425,000 / $803,125 | [MLSPA CBA via explainer](https://sportsorca.com/soccer/mls/mls-salary-cap-2026-dp-gam-u22/) | 2026-12-19 |
| MLS 2026 GAM / TAM | $3.28M / $2.125M per team | [MLS Communications](https://www.sixonefivesoccer.com/mls-releases-2026-gam-totals-available-to-all-clubs/) | 2026-12-19 |
| MLS 2026 minimums | Senior $113,400; reserve $88,025 | MLSPA CBA | 2026-12-19 |
| NWSL 2026 cap | $3.5M base, ~$3.7M effective with revenue share | [NWSL](https://www.nwslsoccer.com/news/nwsl-releases-competition-rules-updates-for-2026-season), [ESPN](https://www.espn.com/soccer/story/_/id/50270130/nwsl-gm-survey-teams-cheat-rodman-rule-uswnt-world-cup-anonymous-2026) | 2026-12-19 |
| NWSL High Impact Player rule | Up to $1M above cap | [NWSL](https://www.nwslsoccer.com/news/nwsl-introduces-high-impact-player-rule) | 2026-12-19 |
| NWSL expansion | 16 teams in 2026 (Boston Legacy, Denver Summit join) | ESPN GM survey | 2026-12-19 |
| NWSL minimum salary 2026 | $50,500 | ESPN GM survey | 2026-12-19 |

## Carry-forward estimates (flagged in files as `status: carry-forward`)

NFL per-team payrolls, CFL, IPL, KBO, NPB, A-League, and the five European soccer leagues. These came from the previous app bundle, are plausible but unsourced, and are marked for refresh. The NFL team values in particular date to a $255.4M-cap era, two cap years behind.

## Needs data (null payrolls, do not fabricate)

- WNBA per-team payrolls under the new CBA (not yet published)
- MLS per-team wage bills (next MLSPA salary guide)
- PWHL team payrolls and current cap figure
- NWSL per-team cap charges

## Corrections made to the previous bundle

1. **NFL cap was $255.4M (2024 figure).** Now $301.2M for 2026.
2. **NBA preset was labeled 2026 but used 2025-26 figures.** Now the actual 2026-27 numbers.
3. **NHL preset used $92.4M cap / $68M floor**, which matches no real season. Now $104M / $76.9M for 2026-27.
4. **MLB draft-pick penalty threshold was $304M.** The penalty triggers at $40M over the CBT threshold, so $284M in 2026. Corrected.
5. **The "MLB 2026 Proposal" preset was invented** ($300M cap / $100M floor). Replaced by the owners' actual November 2026 proposal ($258.2M cap / $180.2M floor), with the invented version's framing preserved as imagineering context.
6. **WNBA listed 13 teams.** Fifteen in 2026. New CBA numbers replaced pre-CBA payrolls, which were deleted rather than carried.
7. **Clayton Kershaw was on the Dodgers roster.** Retired after the 2025 season. Removed.
8. **Utah was missing / unnamed.** Utah Mammoth, 32 NHL teams, included.
9. **NBA minimum salary was a flat $1.2M.** Noted as scaling by service; flagged for a byService mode in the engine.
10. **NFL floor modeled as per-season.** The real rule is 89% cash over four years (95% league-wide). Kept the per-season module but added a passThrough note, since it is stricter than reality.
