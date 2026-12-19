// The lines drawn across the team chart: cap, hard cap, floor, tax threshold
// and aprons. A line can be dragged when its rule uses a fixed dollar figure;
// lines set as a percent of the cap move when the cap moves.

import type { Ruleset } from '../../engine/types'

export type LineKind = 'cap' | 'ceiling' | 'floor' | 'tax' | 'apron'

export interface ChartLine {
  id: string
  kind: LineKind
  label: string
  value: number
  instanceId: string
  /** Param to write when the line is dragged; null when the line is derived. */
  paramKey: string | null
}

const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d)

export function computeLines(ruleset: Ruleset, capValue: number | null): ChartLine[] {
  const lines: ChartLine[] = []
  const cap = capValue ?? null
  for (const m of ruleset.modules) {
    if (!m.enabled) continue
    const p = m.params
    switch (m.kind) {
      case 'capFormula':
        if (cap !== null)
          lines.push({ id: m.id, kind: 'cap', label: 'Cap', value: cap, instanceId: m.id, paramKey: p.mode === 'fixed' ? 'fixedCap' : null })
        break
      case 'hardCap': {
        const src = p.source
        const value = src === 'fixed' ? num(p.ceiling) : cap === null ? null : src === 'multipleOfCap' ? (cap * num(p.capMultiplePct, 100)) / 100 : cap
        if (value === null) break
        // A hard cap that just reuses the cap value would draw a second line on top of the first.
        if (src === 'useCapValue') {
          const existing = lines.find((l) => l.kind === 'cap')
          if (existing) {
            existing.kind = 'ceiling'
            existing.label = 'Hard cap'
            break
          }
        }
        lines.push({ id: m.id, kind: 'ceiling', label: 'Hard cap', value, instanceId: m.id, paramKey: src === 'fixed' ? 'ceiling' : null })
        break
      }
      case 'salaryFloor': {
        const value = p.mode === 'fixed' ? num(p.value) : cap === null ? null : (cap * num(p.percent, 90)) / 100
        if (value === null) break
        lines.push({ id: m.id, kind: 'floor', label: 'Floor', value, instanceId: m.id, paramKey: p.mode === 'fixed' ? 'value' : null })
        break
      }
      case 'luxuryTax': {
        const value = p.thresholdMode === 'fixed' ? num(p.threshold) : cap === null ? null : (cap * num(p.thresholdPercent, 120)) / 100
        if (value === null) break
        lines.push({ id: m.id, kind: 'tax', label: 'Tax line', value, instanceId: m.id, paramKey: p.thresholdMode === 'fixed' ? 'threshold' : null })
        break
      }
      case 'apron': {
        const value = p.thresholdMode === 'fixed' ? num(p.threshold) : cap === null ? null : (cap * num(p.thresholdPercent, 115)) / 100
        if (value === null) break
        const level = num(p.level, 1)
        lines.push({ id: m.id, kind: 'apron', label: level === 1 ? 'First apron' : level === 2 ? 'Second apron' : `Apron ${level}`, value, instanceId: m.id, paramKey: p.thresholdMode === 'fixed' ? 'threshold' : null })
        break
      }
    }
  }
  return lines.sort((a, b) => a.value - b.value)
}

/** Round chart bounds to tidy steps around payrolls and lines. */
export function chartRange(values: number[]): { min: number; max: number; ticks: number[] } {
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const span = Math.max(hi - lo, hi * 0.2, 1)
  const raw = span / 8
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw) ?? 10 * mag
  const min = Math.max(0, Math.floor((lo - span * 0.08) / step) * step)
  const max = Math.ceil((hi + span * 0.08) / step) * step
  const ticks: number[] = []
  for (let v = min; v <= max + step / 2; v += step) ticks.push(v)
  return { min, max, ticks }
}
