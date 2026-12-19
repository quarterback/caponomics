import { describe, expect, it } from 'vitest'
import { runCount } from '../count'
import { computeMetrics } from '../metrics'
import { PROFILES, generateProfile, DEFAULT_GEN, parseBallots, formatBallots } from '../profiles'
import { SYSTEMS, charterFit } from '../systems'
import type { Profile, System } from '../types'

const P = (id: string): Profile => PROFILES.find((p) => p.id === id)!
const S = (id: string): System => SYSTEMS.find((s) => s.id === id)!
const winners = (p: string, s: string, seats = P(p).seats) =>
  runCount(P(p), S(s), seats)
    .winners.map((w) => w.id)
    .sort()

describe('Portland WIGM', () => {
  it('uses the Droop threshold and elects D on full-value transfers', () => {
    const r = runCount(P('rank-decay'), S('portland'), 3)
    expect(r.quota).toBe(26)
    expect(r.winners.map((w) => w.id).sort()).toEqual(['Abara', 'Belmonte', 'Dravik'])
    expect(r.winners.every((w) => w.how === 'quota')).toBe(true)
  })
  it('splits 60/40 two seats to one', () => {
    expect(winners('sixty-forty', 'portland')).toEqual(['Abara', 'Belmonte', 'Dravik'])
  })
  it('conserves vote value', () => {
    const r = runCount(P('free-radicals'), S('portland'), 3)
    const last = r.rounds[r.rounds.length - 1]!
    const held = Object.entries(last.tallies).reduce((s, [, v]) => s + v, 0)
    // tallies at the start of the last round + what had already left the count
    expect(held + last.exhausted + last.lost).toBeGreaterThan(r.total - 1)
    expect(r.winners).toHaveLength(3)
  })
  it('lets a truncating majority lose two of three seats, below threshold', () => {
    const r = runCount(P('truncated-majority'), S('portland'), 3)
    expect(r.winners.map((w) => w.id).sort()).toEqual(['Abara', 'Fontaine', 'Galloway'])
    expect(r.winners.filter((w) => w.how === 'remaining').length).toBeGreaterThan(0)
  })
})

describe('variants', () => {
  it('rank decay flips the last seat to C and destroys 4.2 votes', () => {
    const r = runCount(P('rank-decay'), S('rank-decay'), 3)
    expect(r.winners.map((w) => w.id).sort()).toEqual(['Abara', 'Belmonte', 'Castellan'])
    expect(r.lost).toBeCloseTo(4.2, 6)
  })
  it('BTR protects the head-to-head winner in a center squeeze', () => {
    expect(winners('center-squeeze', 'portland')).toEqual(['Lindqvist'])
    expect(winners('center-squeeze', 'btr-wigm')).toEqual(['Castellan'])
  })
  it('Meek and Warren agree with WIGM on the simple cases', () => {
    for (const s of ['meek', 'warren']) {
      expect(winners('sixty-forty', s)).toEqual(['Abara', 'Belmonte', 'Dravik'])
      expect(winners('rank-decay', s)).toEqual(['Abara', 'Belmonte', 'Dravik'])
    }
  })
  it('sequential RCV hands a cohesive majority every seat', () => {
    expect(winners('sixty-forty', 'sequential')).toEqual(['Abara', 'Belmonte', 'Castellan'])
  })
  it('MCPC moves from 2–1 to a sweep as the mandate rises to a majority', () => {
    expect(winners('sixty-forty', 'mcpc')).toEqual(['Abara', 'Belmonte', 'Dravik'])
    const half = { ...S('mcpc'), mandate: 0.5 }
    expect(runCount(P('sixty-forty'), half, 3).winners.map((w) => w.id).sort()).toEqual(['Abara', 'Belmonte', 'Castellan'])
  })
  it('MCPC relaxes an infeasible mandate and says so', () => {
    const r = runCount(P('rank-decay'), { ...S('mcpc'), mandate: 0.5 }, 3)
    expect(r.winners).toHaveLength(3)
    expect(r.notes.join(' ')).toMatch(/lowered/)
  })
  it('every preset fills every seat on every profile', () => {
    for (const p of PROFILES) for (const s of SYSTEMS) expect(runCount(p, s, p.seats).winners, `${s.id} on ${p.id}`).toHaveLength(p.seats)
  })
})

describe('supporting pieces', () => {
  it('generator is seed-deterministic', () => {
    const a = generateProfile(DEFAULT_GEN)
    const b = generateProfile(DEFAULT_GEN)
    expect(a.ballots).toEqual(b.ballots)
    expect(a.ballots.reduce((s, x) => s + x.n, 0)).toBe(DEFAULT_GEN.voters)
  })
  it('names candidates from the pool, uniquely, and keeps them when a slider moves', () => {
    const a = generateProfile({ ...DEFAULT_GEN, candidates: 30 })
    expect(new Set(a.candidates.map((c) => c.id)).size).toBe(30)
    expect(a.candidates.every((c) => c.name.endsWith(c.id) && c.name.length > c.id.length)).toBe(true)
    const b = generateProfile({ ...DEFAULT_GEN, candidates: 30, cohesion: 0.9 })
    expect(b.candidates.map((c) => c.name)).toEqual(a.candidates.map((c) => c.name))
    const c = generateProfile({ ...DEFAULT_GEN, candidates: 30, seed: 7 })
    expect(c.candidates.map((x) => x.name)).not.toEqual(a.candidates.map((x) => x.name))
  })
  it('ballot text round-trips', () => {
    const p = P('sixty-forty')
    const back = parseBallots(formatBallots(p))
    expect(back.ballots).toEqual(p.ballots)
    expect(back.candidates.map((c) => [c.id, c.camp])).toEqual(p.candidates.map((c) => [c.id, c.camp]))
  })
  it('flags pairwise upsets and camp seat shares', () => {
    const m = computeMetrics(P('rank-decay'), runCount(P('rank-decay'), S('rank-decay'), 3))
    expect(m.upsets.some((u) => u.loser === 'Dravik' && u.winner === 'Castellan')).toBe(true)
    const t = computeMetrics(P('truncated-majority'), runCount(P('truncated-majority'), S('portland'), 3))
    expect(t.camps[0]).toMatchObject({ camp: 'Majority', seats: 1 })
  })
  it('reads charter fit', () => {
    expect(charterFit(S('portland')).level).toBe('current')
    expect(charterFit(S('last-parcel')).level).toBe('ordinance')
    expect(charterFit(S('btr-wigm')).level).toBe('charter')
    expect(charterFit(S('hare-mandate')).level).toBe('charter')
  })
})

// Cases from the December 2026 engine review.
describe('engine review fixes', () => {
  const fromText = (text: string, seats: number): Profile => {
    const { candidates, ballots, errors } = parseBallots(text)
    expect(errors).toEqual([])
    return { id: 't', name: 't', blurb: '', seats, candidates, ballots }
  }

  it('seats the last candidates before any extra votes move', () => {
    const p = fromText('30: A\n25: B > C\n23: C\n12: D > B\n10: D', 3)
    const r = runCount(p, S('portland'), 3)
    const c = r.winners.find((w) => w.id === 'C')!
    expect(c.how).toBe('remaining')
    expect(c.tally).toBeCloseTo(23, 6)
  })

  it('balances every round: tallies plus votes out equals the total', () => {
    const r = runCount(P('free-radicals'), S('portland'), 3)
    for (const round of r.rounds) {
      const held = Object.values(round.tallies).reduce((s, v) => s + v, 0)
      expect(Math.abs(held + round.exhausted + round.lost - r.total)).toBeLessThan(0.01)
    }
  })

  it('Meek does not run out the last winners’ extra votes', () => {
    const p = fromText('60: A > B > C\n30: B > C\n9: C\n1: D', 3)
    const r = runCount(p, S('meek'), 3)
    expect(r.winners.map((w) => w.id).sort()).toEqual(['A', 'B', 'C'])
    expect(r.exhausted).toBeLessThan(1)
  })

  it('a hand-set threshold is not called current law', () => {
    expect(charterFit({ ...S('portland'), quota: 'custom', quotaShare: 0.2 }).level).toBe('ordinance')
  })

  it('rejects malformed ballot lines', () => {
    for (const bad of ['10 xavier > bob', '3xander > B', '12x: A > B', '5: A = B > C', '5: A [Camp Q]']) {
      expect(parseBallots(bad).errors.length, bad).toBe(1)
    }
    expect(parseBallots('5: A #1 > B').ballots[0]!.ranks).toEqual(['A #1', 'B'])
    expect(parseBallots('5 x A > B').ballots[0]).toEqual({ n: 5, ranks: ['A', 'B'] })
    expect(parseBallots('A [Camp Q]\n5: A').candidates[0]).toEqual({ id: 'A', name: 'A', camp: 'Camp Q' })
  })
})
