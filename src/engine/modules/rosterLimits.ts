import { result, type CapModuleDef } from '../module'
import { num } from '../params'

/** Roster-size bounds. Outside [min, max] → illegal. */
export const rosterLimits: CapModuleDef = {
  kind: 'rosterLimits',
  label: 'Roster limits',
  category: 'roster',
  phase: 'validate',
  blurb: 'Sets the fewest and most players a team can have on its roster.',
  paramSchema: [
    { key: 'min', label: 'Fewest players', type: 'number', default: 0, min: 0 },
    { key: 'max', label: 'Most players', type: 'number', default: 15, min: 0 },
  ],
  defaultParams: { min: 0, max: 15 },
  validate(p, ctx) {
    const min = num(p, 'min', 0)
    const max = num(p, 'max', 9999)
    const count = ctx.totals.playerCount
    const readouts = [{ label: 'Roster size', value: count, format: 'number' as const, module: 'rosterLimits' }]
    if (count > max) {
      return result({ legal: false, readouts, reasons: [{ severity: 'error', module: 'rosterLimits', message: `The roster has ${count} players. The maximum is ${max}.` }] })
    }
    if (count < min) {
      return result({ legal: false, readouts, reasons: [{ severity: 'error', module: 'rosterLimits', message: `The roster has ${count} players. The minimum is ${min}.` }] })
    }
    return result({ readouts })
  },
}
