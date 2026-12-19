import type { CapModuleDef } from '../module'
import { num } from '../params'

/** MLS/NWSL-style spendable pool (allocation money) that raises a team's
 *  effective cap. Runs after capFormula in the environment phase, adding to the
 *  cap value. */
export const allocationPool: CapModuleDef = {
  kind: 'allocationPool',
  label: 'Allocation pool',
  category: 'cap',
  phase: 'environment',
  blurb: 'Allocation money raises each team’s cap by a set amount. MLS and the NWSL use it.',
  paramSchema: [
    { key: 'label', label: 'Label', type: 'text', default: 'Allocation money', placeholder: 'For example, GAM or TAM' },
    { key: 'amount', label: 'Pool amount', type: 'money', default: 2_000_000, min: 0 },
  ],
  defaultParams: { label: 'Allocation money', amount: 2_000_000 },
  computeEnvironment(p, ctx) {
    const add = num(p, 'amount', 0)
    if (ctx.env.capValue === null) return {}
    return { capValue: ctx.env.capValue + add }
  },
}
