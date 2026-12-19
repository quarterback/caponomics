<script lang="ts">
  import { MODULE_CATALOG } from '../../engine/catalog'
  import RulePicker from '../ds/RulePicker.svelte'
  import { sentenceCase } from '../format'

  let { open = $bindable(false), onadd }: { open?: boolean; onadd: (kind: string) => void } = $props()

  const GROUPS: [string, string][] = [
    ['revenue', 'Revenue'], ['cap', 'Cap'], ['floor', 'Floor'], ['tax', 'Tax'], ['apron', 'Apron'],
    ['contract', 'Contracts'], ['roster', 'Rosters'], ['penalty', 'Penalties'], ['exception', 'Exceptions'], ['misc', 'Other'],
  ]
  const groups = GROUPS.map(([cat, label]) => ({
    label,
    items: MODULE_CATALOG.filter((d) => d.category === cat).map((d) => ({ kind: d.kind, name: d.kind === 'passThrough' ? 'Note' : sentenceCase(d.label), blurb: d.blurb })),
  }))
</script>

<RulePicker bind:open {groups} {onadd} />
