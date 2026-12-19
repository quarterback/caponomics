<script lang="ts">
  import type { Currency } from '../../engine/format'
  import type { TeamRow } from '../../engine/summary'
  import { moneyShort } from '../format'

  let {
    rows,
    currency,
    showCap,
    showTax,
    showFloor,
    selected,
    onselect,
  }: {
    rows: TeamRow[]
    currency: Currency
    showCap: boolean
    showTax: boolean
    showFloor: boolean
    selected: string
    onselect: (id: string) => void
  } = $props()

  type Key = 'teamName' | 'legal' | 'payroll' | 'vsCap' | 'tax' | 'floorGap'
  let sort = $state<{ key: Key; dir: 'ascending' | 'descending' }>({ key: 'payroll', dir: 'descending' })
  let announce = $state('')

  const NAMES: Record<Key, string> = { teamName: 'team', legal: 'status', payroll: 'payroll', vsCap: 'room under the cap', tax: 'tax owed', floorGap: 'floor gap' }

  const sorted = $derived(
    [...rows].sort((a, b) => {
      const va = a[sort.key] ?? 0
      const vb = b[sort.key] ?? 0
      const c = typeof va === 'string' ? va.localeCompare(String(vb)) : Number(va) - Number(vb)
      return sort.dir === 'ascending' ? c : -c
    }),
  )

  function by(key: Key) {
    sort = { key, dir: sort.key === key && sort.dir === 'descending' ? 'ascending' : 'descending' }
    announce = `Sorted by ${NAMES[key]}, ${sort.dir === 'descending' ? 'highest first' : 'lowest first'}.`
  }
</script>

{#snippet head(key: Key, label: string, right = false)}
  <th scope="col" aria-sort={sort.key === key ? sort.dir : undefined} class:r={right}>
    <button type="button" onclick={() => by(key)}>{label}{#if sort.key === key}<svg class="arrow" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d={sort.dir === 'descending' ? 'M2.5 4.5L6 8l3.5-3.5' : 'M2.5 7.5L6 4l3.5 3.5'} stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg>{/if}</button>
  </th>
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_tabindex: a scrolling table region must take focus so keyboard users can scroll it -->
<div class="wrap" role="region" aria-labelledby="tt-cap" tabindex="0">
  <table>
    <caption id="tt-cap">All {rows.length} teams. Select a column heading to sort.</caption>
    <thead>
      <tr>
        {@render head('teamName', 'Team')}
        {@render head('legal', 'Status')}
        {@render head('payroll', 'Payroll', true)}
        {#if showCap}{@render head('vsCap', 'Room under cap', true)}{/if}
        {#if showTax}{@render head('tax', 'Tax owed', true)}{/if}
        {#if showFloor}{@render head('floorGap', 'Floor', true)}{/if}
      </tr>
    </thead>
    <tbody>
      {#each sorted as t (t.teamId)}
        <tr class:sel={t.teamId === selected} class:bad={!t.legal}>
          <th scope="row"><button type="button" class="team" onclick={() => onselect(t.teamId)}>{t.teamName}</button></th>
          <td class:badtxt={!t.legal}>{t.legal ? 'Inside the rules' : 'Breaks the rules'}</td>
          <td class="r num">{moneyShort(t.payroll, currency)}</td>
          {#if showCap}<td class="r num" class:badtxt={(t.vsCap ?? 0) > 0}>{t.vsCap === null ? '' : t.vsCap > 0 ? `Over ${moneyShort(t.vsCap, currency)}` : moneyShort(-t.vsCap, currency)}</td>{/if}
          {#if showTax}<td class="r num">{t.tax > 0 ? moneyShort(t.tax, currency) : 'None'}</td>{/if}
          {#if showFloor}<td class="r num" class:floortxt={t.floorGap > 0}>{t.floorGap > 0 ? `Short ${moneyShort(t.floorGap, currency)}` : 'Met'}</td>{/if}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
<p class="sr-only" aria-live="polite">{announce}</p>

<style>
  .wrap { overflow-x: auto; }
  table { width: 100%; min-width: 560px; border-collapse: separate; border-spacing: 0; font-size: var(--t-sm); }
  caption { text-align: left; color: var(--muted); padding-bottom: 8px; }
  th, td { padding: 0 12px; height: 44px; border-bottom: 1px solid var(--line); text-align: left; white-space: nowrap; }
  thead th { padding: 0; }
  thead th button { width: 100%; min-height: 44px; padding: 0 12px; border: 0; background: none; font-weight: 600; text-align: inherit; cursor: pointer; display: flex; gap: 6px; align-items: center; justify-content: flex-start; }
  thead th.r button { justify-content: flex-end; }
  .arrow { flex: none; }
  tbody th { position: sticky; left: 0; background: var(--bg); font-weight: 500; }
  .team { border: 0; background: none; padding: 0; text-align: left; cursor: pointer; text-decoration: underline; text-decoration-color: var(--line); text-underline-offset: 3px; }
  tr.bad th { box-shadow: inset 4px 0 0 var(--cap); }
  tr.sel th, tr.sel td { background: var(--surface); }
  .r { text-align: right; }
  .badtxt { color: var(--cap); font-weight: 600; }
  .floortxt { color: var(--floor); font-weight: 600; }
</style>
