import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { runCount } from '../count'
import { computeMetrics } from '../metrics'
import { REAL_SETS, profileFromReal, type RealFile } from '../real'
import { SYSTEMS } from '../systems'

const load = (n: number) => {
  const set = REAL_SETS[n - 1]!
  // Resolved from this file, so the test passes whichever folder it is run from.
  const path = resolve(dirname(fileURLToPath(import.meta.url)), '../../../static', set.file)
  return profileFromReal(set, JSON.parse(readFileSync(path, 'utf8')) as RealFile)
}
const portland = SYSTEMS.find((s) => s.id === 'portland')!
const system = (id: string) => SYSTEMS.find((s) => s.id === id)!

// Winners certified by Multnomah County on December 2, 2024.
const CERTIFIED: Record<number, string[]> = {
  1: ['Avalos', 'Dunphy', 'Smith'],
  2: ['Kanal', 'Pirtle-Guiney', 'Ryan'],
  3: ['Lane', 'Morillo', 'Novick'],
  4: ['Clark', 'Green', 'Zimmerman'],
}

const CERTIFIED_TOTALS: Record<number, [number, number]> = {
  1: [42871, 10718],
  2: [77157, 19290],
  3: [84515, 21129],
  4: [76717, 19180],
}

describe('Portland 2024 cast vote records', () => {
  for (const n of [1, 2, 3, 4]) {
    it(`District ${n}: the Portland count elects the certified winners`, () => {
      const p = load(n)
      const r = runCount(p, portland, 3)
      expect(r.winners.map((w) => w.id).sort()).toEqual(CERTIFIED[n])
      // Valid ballots and threshold from the county's certified count.
      expect(r.total).toBe(CERTIFIED_TOTALS[n]![0])
      expect(r.quota).toBe(CERTIFIED_TOTALS[n]![1])
      // Vote value is conserved to within rounding.
      const last = r.rounds[r.rounds.length - 1]!
      const held = Object.values(last.tallies).reduce((s, v) => s + v, 0)
      expect(Math.abs(held + last.exhausted + last.lost - r.total)).toBeLessThan(5)
    })
  }

  it('District 1 matches certified first-round and final figures', () => {
    const r = runCount(load(1), portland, 3)
    expect(r.rounds[0]!.tallies['Avalos']).toBe(8297)
    expect(r.rounds[0]!.tallies['Write-in']).toBe(277)
    // Dunphy is seated below the threshold with 9,749.63 votes.
    expect(r.winners.find((w) => w.id === 'Dunphy')!.tally).toBeCloseTo(9749.63, 1)
  })
  it('District 1: bottom-two runoff seats Routh where Portland seats Dunphy', () => {
    const p = load(1)
    expect(runCount(p, system('btr-wigm'), 3).winners.map((w) => w.id).sort()).toEqual(['Avalos', 'Routh', 'Smith'])
  })
  it('District 3: every system elects the same three', () => {
    const p = load(3)
    for (const s of SYSTEMS) expect(runCount(p, s, 3).winners.map((w) => w.id).sort(), s.id).toEqual(CERTIFIED[3])
  })
  it('the last winners’ extra votes are not counted as run out', () => {
    const p = load(2)
    const r = runCount(p, portland, 3)
    const m = computeMetrics(p, r)
    expect(m.inactive).toBeLessThan(0.249)
  })
})
