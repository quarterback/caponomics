// Expansion-draft model presets — the historical drafts, weighted to recent
// ones, each expressed as a stack of the same mix-and-match rule modules a
// user can build from scratch. That they're *just presets* is the proof the
// constructor is real (same argument as the cap presets).

import { EXPANSION_MAP } from '../../engine/expansion/catalog'
import type { ExpansionModel } from '../../engine/expansion/types'
import type { ModuleInstance } from '../../engine/types'

let counter = 0

/** Build a rule instance, backfilling unspecified params from defaults. */
function x(kind: string, params: Record<string, unknown> = {}): ModuleInstance {
  const def = EXPANSION_MAP[kind]
  const base = def ? (structuredClone(def.defaultParams) as Record<string, unknown>) : {}
  return { id: `${kind}-${++counter}`, kind, enabled: true, params: { ...base, ...params } }
}

function model(id: string, name: string, sport: string, teamsAdded: number, modules: ModuleInstance[], newTeams?: string[]): ExpansionModel {
  return { schemaVersion: 1, id, name, sport, currency: 'USD', teamsAdded, ...(newTeams ? { newTeams } : {}), modules }
}

// ─── NBA 2029 — Seattle and Las Vegas ───────────────────────────────────────
// The two teams the league expects to add for 2029-30, set up with the NBA's
// standing two-team rules from 1995 so people can swap in rules from other
// leagues. The league's reported 2029 proposal leans on draft picks, which this
// tool doesn't model, so it rides along as a note.
const nba2029 = model('exp-nba-2029', 'NBA 2029: Seattle and Las Vegas', 'basketball', 2, [
  x('protectionScheme', { mode: 'flat', flatCount: 8 }),
  x('exposureMinimums', { quotas: [{ pos: 'player', count: 1 }], underContract: false, minGames: 0, minGamesTwoSeasons: 0 }),
  x('selectionQuota', { perTeam: 'atMost', count: 1 }),
  x('lossLimit', { maxLost: 1 }),
  x('multiTeamFormat', { pool: 'shared', firstPickRotates: true }),
  x('expansionCapRamp', { year1Pct: 66, year2Pct: 75 }),
  x('houseRule', {
    title: 'Reported 2029 proposal',
    note: 'In December 2026, ESPN reported a league proposal that would let each existing team protect its whole roster by sending three second-round picks to the new team. It would also place the new teams at Nos. 4 and 5 in the 2029 draft, end the old rule that let new teams waive drafted contracts without a cap charge, and give each new team a second mid-level exception in its first season. Nothing is final.',
  }),
], ['Seattle', 'Las Vegas'])

// ─── NHL 2021 — Seattle Kraken (rules identical to Vegas 2017) ───────────────
// The modern reference model: positional protection choice, activity-tested
// exposure, a cap-percentage window, and the novel pre-draft FA window. The
// Vegas/Seattle divergence was behavioral (side deals), not structural.
const nhlKraken = model('exp-nhl-2021', 'NHL 2021: Seattle Kraken', 'hockey', 1, [
  x('protectionScheme', { mode: 'choice' }),
  x('mustProtect', {}),
  x('youngPlayerExemption', { maxYears: 2, unsignedPicks: true }),
  x('injuryExemption', { gamesMissed: 60 }),
  x('exposureMinimums', {}),
  x('selectionQuota', { perTeam: 'exactly', count: 1 }),
  x('rosterTargets', {
    minSize: 30,
    maxSize: 30,
    positionalMins: [
      { pos: 'F', count: 14 },
      { pos: 'D', count: 9 },
      { pos: 'G', count: 3 },
    ],
    minUnderContract: 20,
  }),
  x('financialWindow', { mode: 'pctWindow', floorPct: 60, ceilingPct: 100 }),
  x('preDraftWindow', { days: 3, countsAsPick: true, maxPerTeam: 1 }),
  x('sideDeals', { allowed: true }),
], ['Seattle'])

// ─── WNBA 2024 — Golden State Valkyries ──────────────────────────────────────
const wnba2024 = model('exp-wnba-2024', 'WNBA 2024: Golden State', 'basketball', 1, [
  x('protectionScheme', { mode: 'flat', flatCount: 6 }),
  x('selectionQuota', { perTeam: 'exactly', count: 1 }),
  x('specialStatusRules', {
    maxSpecial: 1,
    cappedStatus: 'pending unrestricted free agent',
    offLimits: 'players who have been on a Core contract for 2 or more seasons',
  }),
], ['Golden State'])

// ─── WNBA 2026 — Toronto Tempo & Portland Fire ───────────────────────────────
// The two-team template: tighter protection, a per-team loss cap, and two
// alternating rounds from one shared pool.
const wnba2026 = model('exp-wnba-2026', 'WNBA 2026: Toronto and Portland', 'basketball', 2, [
  x('protectionScheme', { mode: 'flat', flatCount: 5 }),
  x('selectionQuota', { perTeam: 'atMost', count: 1 }),
  x('lossLimit', { maxLost: 2 }),
  x('rounds', { count: 2, order: 'alternating' }),
  x('multiTeamFormat', { pool: 'shared', firstPickRotates: true }),
  x('specialStatusRules', { maxSpecial: 1, cappedStatus: 'pending unrestricted free agent' }),
], ['Toronto', 'Portland'])

// ─── NBA — standing rules (last used: Charlotte, 2004) ───────────────────────
const nba2004 = model('exp-nba-2004', 'NBA 2004: Charlotte', 'basketball', 1, [
  x('protectionScheme', { mode: 'flat', flatCount: 8 }),
  x('exposureMinimums', { quotas: [{ pos: 'player', count: 1 }], underContract: false, minGames: 0, minGamesTwoSeasons: 0 }),
  x('selectionQuota', { perTeam: 'atMost', count: 1 }),
  x('rosterTargets', { minSize: 14, maxSize: 29 }),
  x('specialStatusRules', {
    maxSpecial: 0,
    offLimits: 'unrestricted free agents, and no team may protect them',
    conversion: 'a selected pending restricted free agent immediately becomes an unrestricted free agent',
  }),
  x('expansionCapRamp', { year1Pct: 66, year2Pct: 75 }),
], ['Charlotte'])

// ─── NFL 2002 — Houston Texans ───────────────────────────────────────────────
const nfl2002 = model('exp-nfl-2002', 'NFL 2002: Houston', 'football', 1, [
  x('protectionScheme', { mode: 'flat', flatCount: 42 }),
  x('youngPlayerExemption', { maxYears: 2, unsignedPicks: false }),
  x('exposureMinimums', { quotas: [{ pos: 'eligible player', count: 5 }], underContract: false, minGames: 0, minGamesTwoSeasons: 0 }),
  x('expensiveListingCap', { maxCount: 2, raisePct: 75 }),
  x('financialWindow', { mode: 'dollarOrCount', countFloor: 30, dollarFloor: 27_200_000 }),
  x('pullback', { afterFirst: 1, allAfterSecond: true }),
  x('pickRights', { tradable: true, renegotiation: false, noTradeBack: true }),
  x('houseRule', {
    title: 'Pool exclusions',
    note: 'Teams may not expose kickers, punters, pending unrestricted or restricted free agents, or players who went on injured reserve during training camp.',
  }),
], ['Houston'])

// ─── MLS — modern format (San Diego 2024; unchanged since 2016) ──────────────
const mls2024 = model('exp-mls-2024', 'MLS 2024: San Diego', 'soccer', 1, [
  x('protectionScheme', { mode: 'flat', flatCount: 12 }),
  x('autoProtect', { criteria: 'Generation Adidas players and Homegrown players aged 25 or younger', consumesSlot: false }),
  x('selectionQuota', { perTeam: 'atMost', count: 1 }),
  x('rosterTargets', { minSize: 0, maxSize: 5 }),
  x('lossLimit', { maxLost: 1, elimination: true }),
  x('compensation', { amount: 50_000, unit: 'general allocation money' }),
  x('pickRights', { tradable: true, renegotiation: true, noTradeBack: false }),
], ['San Diego'])

// ─── MLB 1997 — Arizona & Tampa Bay ──────────────────────────────────────────
// The multi-round accordion: two teams, three rounds, re-protection between.
const mlb1997 = model('exp-mlb-1997', 'MLB 1997: Arizona and Tampa Bay', 'baseball', 2, [
  x('protectionScheme', { mode: 'flat', flatCount: 15 }),
  x('youngPlayerExemption', { maxYears: 2, unsignedPicks: true }),
  x('selectionQuota', { perTeam: 'atMost', count: 1 }),
  x('rosterTargets', { minSize: 35, maxSize: 35 }),
  x('rounds', { count: 3, reProtect: 3, order: 'alternating' }),
  x('multiTeamFormat', { pool: 'shared', firstPickRotates: true }),
], ['Arizona', 'Tampa Bay'])

// ─── MLB 1992 — Colorado & Florida ───────────────────────────────────────────
// Same accordion template five years earlier — the first time both leagues'
// teams were pooled into one expansion draft.
const mlb1992 = model('exp-mlb-1992', 'MLB 1992: Colorado and Florida', 'baseball', 2, [
  x('protectionScheme', { mode: 'flat', flatCount: 15 }),
  x('selectionQuota', { perTeam: 'atMost', count: 1 }),
  x('rosterTargets', { minSize: 36, maxSize: 36 }),
  x('rounds', { count: 3, reProtect: 3, order: 'alternating' }),
  x('multiTeamFormat', { pool: 'shared', firstPickRotates: true }),
  x('houseRule', {
    title: 'One pooled draft',
    note: 'All 26 existing clubs from both leagues exposed players into one pool. This was the first MLB expansion draft to do so.',
  }),
], ['Colorado', 'Florida'])

// ─── NBA 1995 — Toronto & Vancouver ──────────────────────────────────────────
// The NBA's shared-pool two-team draft: protect 8, each incumbent loses at
// most one, the two new teams alternate picks.
const nba1995 = model('exp-nba-1995', 'NBA 1995: Toronto and Vancouver', 'basketball', 2, [
  x('protectionScheme', { mode: 'flat', flatCount: 8 }),
  x('exposureMinimums', { quotas: [{ pos: 'player', count: 1 }], underContract: false, minGames: 0, minGamesTwoSeasons: 0 }),
  x('selectionQuota', { perTeam: 'atMost', count: 1 }),
  x('lossLimit', { maxLost: 1 }),
  x('multiTeamFormat', { pool: 'shared', firstPickRotates: true }),
  x('expansionCapRamp', { year1Pct: 66, year2Pct: 75 }),
  x('houseRule', {
    title: 'Lottery restriction',
    note: 'The expansion teams could not win the No. 1 overall lottery pick in their early seasons. This rule sat outside the expansion draft.',
  }),
], ['Toronto', 'Vancouver'])

// ─── NBA 1988–89 — Charlotte, Miami, Orlando, Minnesota ─────────────────────
// The staggered wave: four teams over two consecutive years, run as two
// separate two-team drafts with lists re-protected in between — the
// sequential alternative to a shared pool.
const nba1988 = model('exp-nba-1988', 'NBA 1988-89: the four-team wave', 'basketball', 4, [
  x('protectionScheme', { mode: 'flat', flatCount: 8 }),
  x('exposureMinimums', { quotas: [{ pos: 'player', count: 1 }], underContract: false, minGames: 0, minGamesTwoSeasons: 0 }),
  x('selectionQuota', { perTeam: 'atMost', count: 1 }),
  x('multiTeamFormat', { pool: 'sequential', firstPickRotates: false }),
  x('houseRule', {
    title: 'Staggered entry',
    note: 'The league ran two separate two-team drafts a year apart: Charlotte and Miami in 1988, then Orlando and Minnesota in 1989. Existing teams made new protection lists between the drafts.',
  }),
], ['Charlotte', 'Miami', 'Orlando', 'Minnesota'])

// ─── caponomics originals — proof of mix-and-match ───────────────────────────
// The Hydra Protocol: an invented maximal-chaos model. Two teams, thin
// protection, a snake draft with escalating re-protection, and compensation
// that makes losing players survivable.
const hydra = model('exp-hydra', 'Hydra Protocol (an original)', 'any', 2, [
  x('protectionScheme', { mode: 'flat', flatCount: 4 }),
  x('exposureMinimums', { quotas: [{ pos: 'starter', count: 2 }], underContract: true, minGames: 0, minGamesTwoSeasons: 0 }),
  x('selectionQuota', { perTeam: 'atMost', count: 1 }),
  x('lossLimit', { maxLost: 3 }),
  x('rounds', { count: 3, reProtect: 2, order: 'snake' }),
  x('multiTeamFormat', { pool: 'shared', firstPickRotates: true }),
  x('financialWindow', { mode: 'pctWindow', floorPct: 80, ceilingPct: 120 }),
  x('compensation', { amount: 500_000, unit: 'cap credits' }),
  x('houseRule', {
    title: 'Escalating compensation',
    note: 'Compensation doubles each additional time the same team loses a player.',
  }),
])

// The Mercy Draft: an invented gentle model — heavy protection, one pick per
// team, big compensation, and a pre-draft window so nobody is blindsided.
const mercy = model('exp-mercy', 'Mercy Draft (an original)', 'any', 1, [
  x('protectionScheme', { mode: 'flat', flatCount: 20 }),
  x('selectionQuota', { perTeam: 'atMost', count: 1 }),
  x('lossLimit', { maxLost: 1, elimination: true }),
  x('preDraftWindow', { days: 7, countsAsPick: true, maxPerTeam: 1 }),
  x('compensation', { amount: 2_000_000, unit: 'cap relief' }),
  x('sideDeals', { allowed: false }),
])

const blank = model('exp-blank', 'Start from scratch', 'any', 1, [])

export const EXPANSION_PRESETS: ExpansionModel[] = [
  nba2029,
  nhlKraken,
  wnba2026,
  wnba2024,
  mls2024,
  nba2004,
  nfl2002,
  mlb1997,
  nba1995,
  mlb1992,
  nba1988,
  hydra,
  mercy,
  blank,
]

export const EXPANSION_PRESET_MAP: Record<string, ExpansionModel> = Object.fromEntries(
  EXPANSION_PRESETS.map((p) => [p.id, p]),
)

export const DEFAULT_EXPANSION_PRESET_ID = 'exp-nba-2029'
