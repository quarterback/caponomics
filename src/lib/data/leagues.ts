// League data comes from the JSON files in static/data/leagues, fetched at
// runtime. Each file carries its sources, an as-of date and a status for every
// team, so the interface can say where a figure came from and how firm it is.

import { buildLeague, type StarInput } from '../../data/rosters/build'
import type { Currency } from '../../engine/format'
import type { League } from '../../engine/types'

export type TeamDataStatus = 'verified' | 'carry-forward' | 'needs-data'

export interface Source {
  label: string
  url?: string
  retrieved?: string
  note?: string
}

interface TeamDoc {
  id: string
  name: string
  payroll: number | null
  payrollType?: string
  status: TeamDataStatus
  fillTo?: number
  stars?: StarInput[]
}

export interface LeagueDoc {
  schemaVersion: number
  id: string
  name: string
  sport: string
  currency: Currency
  season: string
  asOf: string
  sources: Source[]
  rosterRules?: Record<string, unknown>
  teams: TeamDoc[]
}

export interface LeagueMeta {
  id: string
  label: string
  group: string
}

/** Every league file, in picker order. Labels are written here so the picker
 *  never shows a file's internal name. */
export const LEAGUES: LeagueMeta[] = [
  { id: 'mlb', label: 'MLB', group: 'North America' },
  { id: 'nba', label: 'NBA', group: 'North America' },
  { id: 'nfl', label: 'NFL', group: 'North America' },
  { id: 'nhl', label: 'NHL', group: 'North America' },
  { id: 'wnba', label: 'WNBA', group: 'North America' },
  { id: 'mls', label: 'MLS', group: 'North America' },
  { id: 'nwsl', label: 'NWSL', group: 'North America' },
  { id: 'pwhl', label: 'PWHL', group: 'North America' },
  { id: 'cfl', label: 'CFL', group: 'North America' },
  { id: 'epl', label: 'Premier League', group: 'Europe' },
  { id: 'laliga', label: 'La Liga', group: 'Europe' },
  { id: 'seriea', label: 'Serie A', group: 'Europe' },
  { id: 'bundesliga', label: 'Bundesliga', group: 'Europe' },
  { id: 'ligue1', label: 'Ligue 1', group: 'Europe' },
  { id: 'kbo', label: 'KBO', group: 'Asia' },
  { id: 'npb', label: 'NPB', group: 'Asia' },
  { id: 'ipl', label: 'IPL', group: 'Asia' },
  { id: 'aleague', label: 'A-League', group: 'Rest of world' },
]

export const LEAGUE_GROUPS = ['North America', 'Europe', 'Asia', 'Rest of world']

export const LEAGUE_META: Record<string, LeagueMeta> = Object.fromEntries(LEAGUES.map((l) => [l.id, l]))

/** Old shared links named rosters by these ids. */
export const LEGACY_ROSTER_IDS: Record<string, string> = {
  'mlb-sample': 'mlb',
  'nba-sample': 'nba',
  'nfl-league': 'nfl',
  'nhl-league': 'nhl',
  'wnba-league': 'wnba',
  'mls-league': 'mls',
  'nwsl-league': 'nwsl',
  'pwhl-league': 'pwhl',
  'cfl-league': 'cfl',
  'epl-league': 'epl',
  'laliga-league': 'laliga',
  'seriea-league': 'seriea',
  'bundesliga-league': 'bundesliga',
  'ligue1-league': 'ligue1',
  'kbo-league': 'kbo',
  'npb-league': 'npb',
  'ipl-league': 'ipl',
  'aleague-au': 'aleague',
}

/** Roster size used when a file gives no fillTo. */
const DEFAULT_ROSTER: Record<string, number> = {
  baseball: 26,
  basketball: 15,
  football: 46,
  hockey: 23,
  soccer: 25,
  cricket: 22,
}

export interface LoadedLeague {
  meta: LeagueMeta
  doc: LeagueDoc
  league: League
  /** How firm the payrolls are, for the status line. */
  dataStatus: 'verified' | 'carry-forward' | 'estimated' | 'mixed'
  /** Teams whose payroll is missing and was filled at the league minimum. */
  estimatedTeams: string[]
}

function minimumSalary(doc: LeagueDoc): number {
  const v = doc.rosterRules?.['minimumSalary'] ?? doc.rosterRules?.['seniorMinimum']
  return typeof v === 'number' ? v : 0
}

/** The sourced payroll stays authoritative: named stars keep their salaries and
 *  the rest of the roster absorbs the difference, floored at the league minimum. */
export function reconcileFillSalary(team: TeamDoc, fillTo: number, leagueMin: number): number {
  const stars = team.stars ?? []
  const open = Math.max(1, fillTo - stars.length)
  if (team.payroll === null) return leagueMin || 780_000
  const starTotal = stars.reduce((sum, s) => sum + s.salary, 0)
  return Math.max(leagueMin, Math.round((team.payroll - starTotal) / open))
}

export function buildFromDoc(doc: LeagueDoc): LoadedLeague {
  const meta = LEAGUE_META[doc.id] ?? { id: doc.id, label: doc.id.toUpperCase(), group: 'Rest of world' }
  const leagueMin = minimumSalary(doc)
  const fallbackRoster = DEFAULT_ROSTER[doc.sport] ?? 25
  const estimatedTeams: string[] = []
  const league = buildLeague({
    id: doc.id,
    name: meta.label,
    sport: doc.sport,
    currency: doc.currency,
    year: Number(doc.season.slice(0, 4)),
    teams: doc.teams.map((t) => {
      const fillTo = t.fillTo ?? Math.max(fallbackRoster, (t.stars ?? []).length)
      if (t.payroll === null) estimatedTeams.push(t.id)
      return { id: t.id, name: t.name, stars: t.stars ?? [], fillTo, fillSalary: reconcileFillSalary(t, fillTo, leagueMin) }
    }),
  })
  const statuses = new Set(doc.teams.map((t) => t.status))
  const dataStatus: LoadedLeague['dataStatus'] =
    statuses.has('needs-data') ? 'estimated'
    : statuses.size > 1 ? 'mixed'
    : statuses.has('verified') ? 'verified'
    : 'carry-forward'
  return { meta, doc, league, dataStatus, estimatedTeams }
}

const cache = new Map<string, Promise<LoadedLeague>>()

export function loadLeague(id: string, fetchFn: typeof fetch = fetch): Promise<LoadedLeague> {
  const known = LEAGUE_META[id] ? id : 'mlb'
  let p = cache.get(known)
  if (!p) {
    p = fetchFn(`/data/leagues/${known}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`League file ${known} returned ${r.status}`)
        return r.json() as Promise<LeagueDoc>
      })
      .then(buildFromDoc)
    p.catch(() => cache.delete(known))
    cache.set(known, p)
  }
  return p
}
