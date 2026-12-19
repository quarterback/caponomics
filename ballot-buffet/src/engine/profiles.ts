// Ballot profiles — the "rosters" of this tool. Hand-built teaching cases plus
// a seeded generator for Portland-shaped districts.

import { FIRST_NAMES, SURNAMES } from './names'
import type { Ballot, Candidate, GenParams, Profile } from './types'

// ───────────────────────── text format ─────────────────────────
//
//   26: A
//   3: X1 > D
//   # comment
//   Dana [Camp A]           ← optional candidate line assigning a camp
//
// Candidates are inferred from the ballots in order of first appearance.

export function parseBallots(text: string): { candidates: Candidate[]; ballots: Ballot[]; errors: string[] } {
  const candidates: Candidate[] = []
  const byId = new Map<string, Candidate>()
  const ballots: Ballot[] = []
  const errors: string[] = []
  const add = (name: string, camp?: string) => {
    let c = byId.get(name)
    if (!c) {
      c = { id: name, name }
      byId.set(name, c)
      candidates.push(c)
    }
    if (camp) c.camp = camp
  }
  text.split('\n').forEach((raw, i) => {
    // A line that starts with # is a comment. A # later in a line is part of a name.
    const line = raw.trim()
    if (!line || line.startsWith('#')) return
    // A count, then a colon or a spaced x, then the choices.
    const m = /^(\d+(?:\.\d+)?)\s*(?::|\s[x×]\s)\s*(.+)$/.exec(line)
    if (!m) {
      const camp = /^(\D[^:>]*?)\s*\[(.+)\]$/.exec(line)
      if (camp) return add(camp[1]!.trim(), camp[2]!.trim())
      return void errors.push(`Line ${i + 1} isn’t a ballot. Write it like “26: A > B > C”.`)
    }
    if (m[2]!.includes('=')) return void errors.push(`Line ${i + 1} ties two choices with “=”. Put “>” between choices.`)
    if (/[\[\]]/.test(m[2]!)) return void errors.push(`Line ${i + 1} names a camp on a ballot. Put the camp on its own line, like “A [Camp name]”.`)
    const ranks = m[2]!
      .split(/>|,/)
      .map((s) => s.trim())
      .filter(Boolean)
    if (!ranks.length) return void errors.push(`Line ${i + 1} has no choices.`)
    ranks.forEach((r) => add(r))
    ballots.push({ n: Number(m[1]), ranks })
  })
  return { candidates, ballots, errors }
}

export function formatBallots(p: Profile): string {
  const camps = p.candidates.filter((c) => c.camp).map((c) => `${c.id} [${c.camp}]`)
  const lines = p.ballots.map((b) => `${b.n}: ${b.ranks.join(' > ')}`)
  return [...camps, ...(camps.length ? [''] : []), ...lines].join('\n')
}

/** A stable first name for a surname, so hand-built sets show full names. */
function firstNameFor(surname: string): string {
  let h = 2166136261
  for (let i = 0; i < surname.length; i++) h = Math.imul(h ^ surname.charCodeAt(i), 16777619)
  return FIRST_NAMES[(h >>> 0) % FIRST_NAMES.length]!
}

const fromText = (id: string, name: string, blurb: string, seats: number, text: string): Profile => {
  const { candidates, ballots } = parseBallots(text)
  return { id, name, blurb, seats, candidates: candidates.map((c) => ({ ...c, name: `${firstNameFor(c.id)} ${c.id}` })), ballots }
}

// ───────────────────────── generator ─────────────────────────

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const DEFAULT_GEN: GenParams = {
  seed: 2024,
  voters: 3000,
  candidates: 18,
  camps: [0.42, 0.33, 0.25],
  cohesion: 0.15,
  bullet: 0.12,
  maxRanks: 6,
}

/** Synthetic district. Voters and candidates sit in camps; `cohesion` sets how
 *  much a voter's ranking follows camp lines versus each candidate's personal
 *  pull. Low cohesion = free radicals; high = slates. */
export function generateProfile(g: GenParams, meta?: Partial<Profile>): Profile {
  const rnd = mulberry32(g.seed)
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd())
  const shareSum = g.camps.reduce((s, x) => s + x, 0) || 1
  const shares = g.camps.map((x) => x / shareSum)
  const letters = 'ABCDEFGH'
  const pickCamp = () => {
    let r = rnd()
    for (let i = 0; i < shares.length; i++) if ((r -= shares[i]!) <= 0) return i
    return shares.length - 1
  }
  // Candidates: dealt to camps in proportion to camp size (at least one each).
  const perCamp = shares.map((s) => Math.max(1, Math.round(s * g.candidates)))
  while (perCamp.reduce((s, x) => s + x, 0) > g.candidates) perCamp[perCamp.indexOf(Math.max(...perCamp))]!--
  while (perCamp.reduce((s, x) => s + x, 0) < g.candidates) perCamp[perCamp.indexOf(Math.max(...perCamp))]!++
  // Names come from their own random stream, so changing a slider keeps the same people.
  const nameRnd = mulberry32(g.seed ^ 0x5bd1e995)
  const surnames: string[] = []
  while (surnames.length < g.candidates) {
    const pick = SURNAMES[Math.floor(nameRnd() * SURNAMES.length)]!
    if (!surnames.includes(pick)) surnames.push(pick)
  }
  const firsts = surnames.map(() => FIRST_NAMES[Math.floor(nameRnd() * FIRST_NAMES.length)]!)
  const cands: (Candidate & { campIdx: number; pull: number })[] = []
  perCamp.forEach((k, ci) => {
    for (let j = 0; j < k; j++) {
      // The surname is the id (short enough for a table cell); the full name is shown where there is room.
      const id = surnames[cands.length]!
      cands.push({ id, name: `${firsts[cands.length]} ${id}`, camp: `Camp ${letters[ci]}`, campIdx: ci, pull: gauss() * 0.8 })
    }
  })
  const groups = new Map<string, number>()
  for (let v = 0; v < g.voters; v++) {
    const camp = pickCamp()
    const depth = rnd() < g.bullet ? 1 : 2 + Math.floor(rnd() * Math.max(1, g.maxRanks - 1))
    const scored = cands.map((c) => ({
      id: c.id,
      u: (c.campIdx === camp ? 4 * g.cohesion : 0) + c.pull + gauss() * (1.2 - 0.6 * g.cohesion),
    }))
    scored.sort((a, b) => b.u - a.u)
    const key = scored
      .slice(0, Math.min(depth, g.maxRanks))
      .map((s) => s.id)
      .join('>')
    groups.set(key, (groups.get(key) ?? 0) + 1)
  }
  const ballots: Ballot[] = [...groups.entries()].map(([k, n]) => ({ n, ranks: k.split('>') })).sort((a, b) => b.n - a.n)
  return {
    id: 'generated',
    name: 'Generated district',
    blurb: `${g.voters.toLocaleString()} voters and ${g.candidates} candidates.`,
    seats: 3,
    candidates: cands.map(({ id, name, camp }) => ({ id, name, camp })),
    ballots,
    gen: g,
    ...meta,
  }
}

// ───────────────────────── presets ─────────────────────────

export const PROFILES: Profile[] = [
  generateProfile(DEFAULT_GEN, {
    id: 'free-radicals',
    name: 'Free radicals',
    blurb: 'Three camps and 18 candidates. Voters rarely follow a slate.',
  }),
  generateProfile(
    { ...DEFAULT_GEN, cohesion: 0.9, bullet: 0.05 },
    { id: 'slates', name: 'Disciplined slates', blurb: 'The same district. Voters rank their own camp first.' },
  ),
  fromText(
    'rank-decay',
    'Seven small candidates, one backup',
    'Voters for seven small candidates all rank Dravik second. Dravik leads Castellan 26 to 22 for the last seat.',
    3,
    `26: Abara
26: Belmonte
22: Castellan
5: Dravik
3: Eldridge > Dravik
3: Fontaine > Dravik
3: Galloway > Dravik
3: Hartwell > Dravik
3: Ibarra > Dravik
3: Jovanic > Dravik
3: Kessler > Dravik`,
  ),
  fromText(
    'sixty-forty',
    '60-40 blocs',
    'Sixty voters rank one slate. Forty rank another.',
    3,
    `Abara [Majority]
Belmonte [Majority]
Castellan [Majority]
Dravik [Minority]
Eldridge [Minority]
Fontaine [Minority]

60: Abara > Belmonte > Castellan
40: Dravik > Eldridge > Fontaine`,
  ),
  fromText(
    'truncated-majority',
    'Majority that won’t rank',
    'A 56% majority backs five similar candidates but ranks only one or two. The other 44% back two candidates and rank both.',
    3,
    `Abara [Majority]
Belmonte [Majority]
Castellan [Majority]
Dravik [Majority]
Eldridge [Majority]
Fontaine [Minority]
Galloway [Minority]

13: Abara > Belmonte
12: Belmonte
11: Castellan > Dravik
10: Dravik
10: Eldridge
24: Fontaine > Galloway
20: Galloway > Fontaine`,
  ),
  fromText(
    'center-squeeze',
    'Center squeeze',
    'One seat. Most voters prefer Castellan to each rival, but Castellan has the fewest first choices.',
    1,
    `35: Lindqvist > Castellan > Rasmussen
40: Rasmussen > Castellan > Lindqvist
25: Castellan > Lindqvist > Rasmussen`,
  ),
]
