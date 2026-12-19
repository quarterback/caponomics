// Remixes: one league's system run against another league's payrolls, or a
// real system with one rule borrowed from elsewhere.

import { makeInstance } from '../../engine/catalog'
import type { Ruleset } from '../../engine/types'

export interface Remix {
  id: string
  label: string
  description: string
  system: string
  league: string
  tweak?: (r: Ruleset) => void
}

export const REMIXES: Remix[] = [
  {
    id: 'nba-under-nhl',
    label: 'NBA payrolls under the NHL hard cap',
    description: 'Every NBA team against the NHL’s hard cap. Almost all of them break it.',
    system: 'nhl-2026-27',
    league: 'nba',
    tweak: (r) => {
      r.name = 'NHL cap on NBA payrolls'
    },
  },
  {
    id: 'mlb-second-apron',
    label: 'The MLB owners’ proposal with a second apron',
    description: 'Adds an NBA-style second apron at $270 million. Teams above it lose a future draft pick and some trade tools.',
    system: 'mlb-owners-proposal-2026',
    league: 'mlb',
    tweak: (r) => {
      r.name = 'MLB owners’ proposal plus a second apron'
      const apron = makeInstance('apron', 'remix')
      if (!apron) return
      apron.params = {
        ...apron.params,
        level: 2,
        thresholdMode: 'fixed',
        threshold: 270_000_000,
        restrictions: ['frozenDraftPick', 'noAggregation', 'noBuyoutStretch'],
      }
      r.modules.push(apron)
    },
  },
]
