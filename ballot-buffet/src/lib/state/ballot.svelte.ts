// App state: the counting system, the ballots, the seats, and everything derived from them.
// Shared links keep the old format, #b=<base64 json>.

import { runCount } from '../../engine/count'
import { computeMetrics } from '../../engine/metrics'
import { DEFAULT_GEN, PROFILES, formatBallots, generateProfile, parseBallots } from '../../engine/profiles'
import { REAL_SETS, loadReal, type RealSet } from '../../engine/real'
import { PORTLAND, SYSTEMS, charterFit } from '../../engine/systems'
import type { GenParams, Profile, System } from '../../engine/types'

interface Shared {
  s: System
  n: number
  p: { id: string } | { gen: GenParams } | { text: string } | { real: string }
}

const b64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_')
const unb64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))

class BallotState {
  system = $state<System>(PORTLAND)
  forked = $state(false)
  // Real districts hold tens of thousands of rankings, so the profile is not deeply reactive.
  profile = $state.raw<Profile>(PROFILES[0]!)
  seats = $state(PROFILES[0]!.seats)
  /** Id of a real ballot set being fetched, if any. */
  loading = $state<string | null>(null)
  loadError = $state<string | null>(null)
  selectedId = $state<string | null>(null)
  /** Round shown in the chart. Null means the last round. */
  round = $state<number | null>(null)
  started = false

  result = $derived(runCount(this.profile, this.system, this.seats))
  metrics = $derived(computeMetrics(this.profile, this.result))
  baseline = $derived(runCount(this.profile, PORTLAND, this.seats))
  fit = $derived(charterFit(this.system))
  /** The preset this system started from. */
  base = $derived(SYSTEMS.find((s) => s.id === this.system.id) ?? PORTLAND)
  isPortland = $derived(this.system.id === 'portland' && !this.forked)

  name(id: string): string {
    return this.profile.candidates.find((c) => c.id === id)?.name ?? id
  }

  loadSystem(s: System) {
    this.system = s
    this.forked = false
    this.round = null
  }
  patch(p: Partial<System>) {
    this.system = { ...this.system, ...p }
    this.forked = true
    this.round = null
  }
  reset() {
    this.loadSystem(this.base)
  }
  private setProfile(p: Profile, seats = p.seats) {
    this.profile = p
    this.seats = seats
    this.selectedId = null
    this.round = null
  }
  loadProfile(p: Profile) {
    this.loadError = null
    this.setProfile(p)
  }
  async loadRealSet(rs: RealSet, seats?: number) {
    this.loading = rs.id
    this.loadError = null
    try {
      const p = await loadReal(rs)
      this.setProfile(p, seats ?? p.seats)
    } catch {
      this.loadError = `The ballots for ${rs.name} didn’t load. Check your connection and try again.`
    }
    this.loading = null
  }
  /** Choose a ballot set by id, from either list. */
  chooseBallots(id: string) {
    const rs = REAL_SETS.find((r) => r.id === id)
    if (rs) return void this.loadRealSet(rs)
    const p = PROFILES.find((x) => x.id === id)
    if (p) this.loadProfile(p)
  }
  setSeats(n: number) {
    this.seats = Math.max(1, Math.min(9, n))
    this.round = null
  }
  setGen(p: Partial<GenParams>) {
    const gen = { ...(this.profile.gen ?? DEFAULT_GEN), ...p }
    const keep = this.selectedId
    this.profile = generateProfile(gen, { seats: this.seats })
    this.selectedId = this.profile.candidates.some((c) => c.id === keep) ? keep : null
    this.round = null
  }
  /** Replace the ballots with typed text. Returns the problems found, if any. */
  applyText(text: string): string[] {
    const { candidates, ballots, errors } = parseBallots(text)
    if (errors.length || !ballots.length) return errors.length ? errors : ['There are no ballots here. Add at least one line.']
    this.setProfile(
      {
        id: 'custom',
        name: 'Your ballots',
        blurb: `${ballots.reduce((s, b) => s + b.n, 0).toLocaleString('en-US')} ballots and ${candidates.length} candidates.`,
        seats: this.seats,
        candidates,
        ballots,
      },
      this.seats,
    )
    return []
  }
  ballotText(): string {
    return formatBallots(this.profile)
  }

  shareHash(): string {
    const { system, seats, profile } = this
    const preset = PROFILES.some((p) => p.id === profile.id)
    const p: Shared['p'] = profile.real ? { real: profile.id } : preset ? { id: profile.id } : profile.gen ? { gen: profile.gen } : { text: formatBallots(profile) }
    return `b=${b64(JSON.stringify({ s: system, n: seats, p } satisfies Shared))}`
  }

  /** Read a shared link once, on the first page that mounts. */
  init(hash: string) {
    if (this.started) return
    this.started = true
    const m = /(?:^|[#&])b=([^&]+)/.exec(hash)
    if (!m) return
    try {
      const sh = JSON.parse(unb64(m[1]!)) as Shared
      if ('real' in sh.p) {
        const id = sh.p.real
        const rs = REAL_SETS.find((x) => x.id === id)
        if (rs) void this.loadRealSet(rs, sh.n)
      } else if ('id' in sh.p) {
        const id = sh.p.id
        this.loadProfile(PROFILES.find((x) => x.id === id) ?? PROFILES[0]!)
      } else if ('gen' in sh.p) this.loadProfile(generateProfile(sh.p.gen))
      else this.applyText(sh.p.text)
      const base = SYSTEMS.find((x) => x.id === sh.s.id) ?? PORTLAND
      this.system = { ...base, ...sh.s }
      this.forked = JSON.stringify(this.system) !== JSON.stringify(base)
      this.seats = Math.max(1, Math.min(9, sh.n))
    } catch {
      /* a malformed link opens the default count */
    }
  }
}

export const ballot = new BallotState()
