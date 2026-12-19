// Cap system presets. The real, sourced systems come from the JSON files in
// static/data/systems. Leagues without a sourced file keep their illustrative
// TypeScript presets until someone sources them.

import { m } from '../../presets/_util'
import { pwhl } from '../../presets/pwhl'
import { cfl, aleague, ipl, kbo, npb } from '../../presets/more-leagues'
import { blank } from '../../presets/blank'
import { deserializeRuleset } from '../../engine/serialize'
import type { Ruleset } from '../../engine/types'
import type { Source } from './leagues'

export type SystemStatus = 'current' | 'proposed' | 'expired' | 'illustrative' | 'custom'

export interface SystemMeta {
  id: string
  label: string
  /** The league this system belongs to; choosing the system loads that league. */
  league: string | null
  status: SystemStatus
  /** JSON file name when the system is sourced. */
  file?: string
  /** Built-in ruleset when the system is not sourced. */
  ruleset?: Ruleset
}

export const SYSTEMS: SystemMeta[] = [
  { id: 'mlb-owners-proposal-2026', label: 'MLB owners’ proposal, Nov. 2026', league: 'mlb', status: 'proposed', file: 'mlb-owners-proposal-2026' },
  { id: 'mlb-union-counter-2026', label: 'MLB union counter, Nov. 2026', league: 'mlb', status: 'proposed', file: 'mlb-union-counter-2026' },
  { id: 'mlb-cbt-2026', label: 'MLB luxury tax, 2022 to 2026 deal', league: 'mlb', status: 'expired', file: 'mlb-cbt-2026' },
  { id: 'nba-2026-27', label: 'NBA 2026-27', league: 'nba', status: 'current', file: 'nba-2026-27' },
  { id: 'nfl-2026', label: 'NFL 2026', league: 'nfl', status: 'current', file: 'nfl-2026' },
  { id: 'nhl-2026-27', label: 'NHL 2026-27', league: 'nhl', status: 'current', file: 'nhl-2026-27' },
  { id: 'wnba-2026', label: 'WNBA 2026', league: 'wnba', status: 'current', file: 'wnba-2026' },
  { id: 'mls-2026', label: 'MLS 2026', league: 'mls', status: 'current', file: 'mls-2026' },
  { id: 'nwsl-2026', label: 'NWSL 2026', league: 'nwsl', status: 'current', file: 'nwsl-2026' },
  { id: 'pwhl', label: 'PWHL', league: 'pwhl', status: 'illustrative', ruleset: pwhl },
  { id: 'cfl', label: 'CFL', league: 'cfl', status: 'illustrative', ruleset: cfl },
  { id: 'kbo', label: 'KBO soft cap', league: 'kbo', status: 'illustrative', ruleset: kbo },
  { id: 'npb', label: 'NPB, no cap', league: 'npb', status: 'illustrative', ruleset: npb },
  { id: 'ipl', label: 'IPL auction purse', league: 'ipl', status: 'illustrative', ruleset: ipl },
  { id: 'aleague', label: 'A-League', league: 'aleague', status: 'illustrative', ruleset: aleague },
  { id: 'blank', label: 'Start from scratch', league: null, status: 'custom', ruleset: blank },
]

export const SYSTEM_META: Record<string, SystemMeta> = Object.fromEntries(SYSTEMS.map((s) => [s.id, s]))

export const DEFAULT_SYSTEM_ID = 'mlb-owners-proposal-2026'

export const STATUS_LABEL: Record<SystemStatus, string> = {
  current: 'In force',
  proposed: 'Proposed',
  expired: 'Expired',
  illustrative: 'Illustrative figures',
  custom: 'Your own',
}

/** Kinds the data files use that the engine catalog names differently. */
const KIND_ALIASES: Record<string, string> = {
  overCapException: 'exception',
}

interface SystemDoc {
  id: string
  name: string
  sport?: string
  currency?: string
  seasonYears?: number[]
  asOf?: string
  status?: string
  sources?: Source[]
  notes?: string[]
  modules: { kind: string; params: Record<string, unknown> }[]
}

export interface LoadedSystem {
  meta: SystemMeta
  ruleset: Ruleset
  sources: Source[]
  asOf?: string
  /** The seasons the system takes effect, which can differ from the league's payroll season. */
  effectiveYears: number[]
}

function fromDoc(meta: SystemMeta, doc: SystemDoc): LoadedSystem {
  const modules = doc.modules.map((mod) => m(KIND_ALIASES[mod.kind] ?? mod.kind, mod.params ?? {}))
  const ruleset = deserializeRuleset({
    schemaVersion: 1,
    id: meta.id,
    name: meta.label,
    sport: doc.sport,
    currency: doc.currency ?? 'USD',
    seasonYears: doc.seasonYears ?? [2026],
    modules,
  })
  return { meta, ruleset, sources: doc.sources ?? [], asOf: doc.asOf, effectiveYears: doc.seasonYears ?? [] }
}

const cache = new Map<string, Promise<LoadedSystem>>()

export function loadSystem(id: string, fetchFn: typeof fetch = fetch): Promise<LoadedSystem> {
  const meta = SYSTEM_META[id] ?? SYSTEM_META[DEFAULT_SYSTEM_ID]!
  let p = cache.get(meta.id)
  if (!p) {
    if (meta.file) {
      p = fetchFn(`/data/systems/${meta.file}.json`)
        .then((r) => {
          if (!r.ok) throw new Error(`System file ${meta.file} returned ${r.status}`)
          return r.json() as Promise<SystemDoc>
        })
        .then((doc) => fromDoc(meta, doc))
      p.catch(() => cache.delete(meta.id))
    } else {
      const ruleset = deserializeRuleset(structuredClone({ ...meta.ruleset!, id: meta.id, name: meta.label }))
      p = Promise.resolve({ meta, ruleset, sources: [], effectiveYears: [] })
    }
    cache.set(meta.id, p)
  }
  return p.then((s) => ({ ...s, ruleset: structuredClone(s.ruleset) }))
}
