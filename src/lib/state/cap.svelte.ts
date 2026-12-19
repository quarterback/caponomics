// Cap system state. The ruleset and league are replaced whole on every change
// ($state.raw), so the engine always receives plain objects.

import { evaluateRuleset } from '../../engine/evaluate'
import { summarizeLeague, type LeagueSummary } from '../../engine/summary'
import { makeInstance, MODULE_MAP } from '../../engine/catalog'
import { convertRulesetMoney } from '../../engine/currency'
import { decodeRulesetFromHash, deserializeRuleset, encodeRulesetToHash } from '../../engine/serialize'
import type { Currency } from '../../engine/format'
import type { ComplianceReport, ModuleInstance, Ruleset } from '../../engine/types'
import { LEGACY_ROSTER_IDS, LEAGUE_META, loadLeague, type LoadedLeague } from '../data/leagues'
import { DEFAULT_SYSTEM_ID, SYSTEM_META, loadSystem, type LoadedSystem } from '../data/systems'

interface Removed {
  instance: ModuleInstance
  index: number
}

class CapState {
  ruleset = $state.raw<Ruleset | null>(null)
  loaded = $state.raw<LoadedLeague | null>(null)
  system = $state.raw<LoadedSystem | null>(null)
  forked = $state(false)
  selectedTeamId = $state('')
  loading = $state(true)
  error = $state<string | null>(null)
  removed = $state.raw<Removed | null>(null)

  /** The engine runs the system against the league's payroll season, so a
   *  system that takes effect later is still tested on today's payrolls. */
  report = $derived.by<ComplianceReport | null>(() => {
    if (!this.ruleset || !this.loaded) return null
    return evaluateRuleset(this.loaded.league, { ...this.ruleset, seasonYears: this.loaded.league.seasonYears })
  })

  summary = $derived.by<LeagueSummary | null>(() => (this.report ? summarizeLeague(this.report) : null))

  get currency(): Currency {
    return (this.ruleset?.currency ?? 'USD') as Currency
  }

  get leagueId(): string {
    return this.loaded?.meta.id ?? 'mlb'
  }

  /** Read #r= (ruleset), &l= (league) and &s= (preset) from a URL hash. */
  async init(hash: string) {
    this.loading = true
    this.error = null
    try {
      const r = /(?:^|[#&])r=([^&]+)/.exec(hash)?.[1]
      const l = /(?:^|[#&])l=([^&]+)/.exec(hash)?.[1]
      const s = /(?:^|[#&])s=([^&]+)/.exec(hash)?.[1]
      const leagueId = l ? (LEAGUE_META[l] ? l : LEGACY_ROSTER_IDS[l] ?? 'mlb') : null
      if (r) {
        const shared = decodeRulesetFromHash(r)
        if (shared) {
          const [loaded, system] = await Promise.all([
            loadLeague(leagueId ?? 'mlb'),
            loadSystem(s && SYSTEM_META[s] ? s : DEFAULT_SYSTEM_ID),
          ])
          this.loaded = loaded
          this.system = system
          this.ruleset = shared
          this.forked = true
          this.selectFirstIllegal()
          return
        }
      }
      await this.chooseSystem(s && SYSTEM_META[s] ? s : DEFAULT_SYSTEM_ID, leagueId)
    } catch (e) {
      this.error = e instanceof Error ? e.message : String(e)
    } finally {
      this.loading = false
    }
  }

  async chooseSystem(id: string, leagueOverride: string | null = null) {
    const system = await loadSystem(id)
    const leagueId = leagueOverride ?? system.meta.league ?? this.loaded?.meta.id ?? 'mlb'
    const loaded = this.loaded?.meta.id === leagueId ? this.loaded : await loadLeague(leagueId)
    this.system = system
    this.loaded = loaded
    this.ruleset = system.ruleset
    this.forked = false
    this.removed = null
    this.selectFirstIllegal()
  }

  async chooseLeague(id: string) {
    this.loaded = await loadLeague(id)
    this.selectFirstIllegal()
  }

  selectFirstIllegal() {
    const rows = this.summary?.teams ?? []
    const pick = rows.filter((t) => !t.legal).sort((a, b) => b.payroll - a.payroll)[0] ?? rows[0]
    this.selectedTeamId = pick?.teamId ?? ''
  }

  private mutate(fn: (r: Ruleset) => void, fork = true) {
    if (!this.ruleset) return
    const r = structuredClone(this.ruleset)
    fn(r)
    this.ruleset = r
    if (fork) this.forked = true
  }

  addModule(kind: string) {
    this.mutate((r) => {
      const inst = makeInstance(kind, String(Date.now() % 100000))
      if (!inst) return
      const def = MODULE_MAP[kind]!
      if (def.phase === 'environment') {
        const lastEnv = r.modules.map((m) => MODULE_MAP[m.kind]?.phase).lastIndexOf('environment')
        r.modules.splice(lastEnv + 1, 0, inst)
      } else {
        r.modules.push(inst)
      }
    })
  }

  removeModule(id: string) {
    const index = this.ruleset?.modules.findIndex((m) => m.id === id) ?? -1
    if (index < 0 || !this.ruleset) return
    this.removed = { instance: structuredClone(this.ruleset.modules[index]!), index }
    this.mutate((r) => {
      r.modules.splice(index, 1)
    })
  }

  undoRemove() {
    const removed = this.removed
    if (!removed) return
    this.mutate((r) => {
      r.modules.splice(Math.min(removed.index, r.modules.length), 0, removed.instance)
    })
    this.removed = null
  }

  toggleModule(id: string) {
    this.mutate((r) => {
      const m = r.modules.find((x) => x.id === id)
      if (m) m.enabled = !m.enabled
    })
  }

  moveModule(id: string, dir: -1 | 1) {
    this.mutate((r) => {
      const i = r.modules.findIndex((m) => m.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= r.modules.length) return
      ;[r.modules[i], r.modules[j]] = [r.modules[j]!, r.modules[i]!]
    })
  }

  updateParam(id: string, key: string, value: unknown) {
    this.mutate((r) => {
      const m = r.modules.find((x) => x.id === id)
      if (m) m.params = { ...m.params, [key]: value }
    })
  }

  setCurrency(currency: Currency) {
    this.mutate((r) => {
      const from = (r.currency ?? 'USD') as Currency
      if (from !== currency) convertRulesetMoney(r, from, currency)
      r.currency = currency
    }, false)
  }

  loadRulesetObject(input: unknown) {
    this.ruleset = deserializeRuleset(input)
    this.forked = true
    this.removed = null
  }

  async loadRemix(remix: { system: string; league: string; tweak?: (r: Ruleset) => void }) {
    await this.chooseSystem(remix.system, remix.league)
    if (remix.tweak && this.ruleset) {
      const r = structuredClone(this.ruleset)
      remix.tweak(r)
      this.ruleset = r
      this.forked = true
    }
    this.selectFirstIllegal()
  }

  /** Reset to the loaded preset. */
  reset() {
    if (!this.system) return
    this.ruleset = structuredClone(this.system.ruleset)
    this.forked = false
    this.removed = null
  }

  shareHash(): string {
    if (!this.ruleset) return ''
    const parts = [`r=${encodeRulesetToHash(this.ruleset)}`, `l=${this.leagueId}`]
    if (this.system) parts.push(`s=${this.system.meta.id}`)
    return parts.join('&')
  }
}

export const cap = new CapState()
