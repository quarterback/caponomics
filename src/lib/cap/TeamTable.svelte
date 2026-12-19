<!--
  Every team in one dense, sortable table. Each row starts with the team's tile,
  states pair a colored mark with a word, payroll carries a bar against the floor
  and the cap, and each computed figure opens a card that shows its working.
-->
<script lang="ts">
  import type { Currency } from '../../engine/format'
  import type { TeamRow } from '../../engine/summary'
  import type { ModuleInstance } from '../../engine/types'
  import { moneyShort, moneyWords } from '../format'
  import { ruleText, ruleTitle } from './sentences'
  import TeamTile from '../ds/TeamTile.svelte'
  import FormulaCard from '../ds/FormulaCard.svelte'
  import { flip } from 'svelte/animate'

  /** Rows slide to their new place when a rule change re-sorts them; nothing moves with reduced motion on. */
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const move = { duration: still ? 0 : 200 }

  let {
    rows,
    currency,
    capValue,
    floorValue,
    taxLine,
    maxPay,
    rules,
    identity,
    selected,
    onselect,
  }: {
    rows: TeamRow[]
    currency: Currency
    capValue: number | null
    floorValue: number | null
    taxLine: number | null
    maxPay: number
    rules: ModuleInstance[]
    identity: (team: string) => { color: string | null; logo: string | null }
    selected: string
    onselect: (id: string) => void
  } = $props()

  const showCap = $derived(capValue !== null)
  const showFloor = $derived(floorValue !== null)
  const showTax = $derived(taxLine !== null || rows.some((r) => r.tax > 0))
  const rule = (kind: string) => rules.find((m) => m.enabled && m.kind === kind)
  const capRule = $derived(rule('hardCap') ?? rule('capFormula'))
  const floorRule = $derived(rule('salaryFloor'))
  const taxRule = $derived(rule('luxuryTax'))
  const m = (v: number) => moneyShort(v, currency)

  type Key = 'teamName' | 'state' | 'payroll' | 'vsCap' | 'tax' | 'floorGap'
  let sort = $state<{ key: Key; dir: 'ascending' | 'descending' }>({ key: 'payroll', dir: 'descending' })
  let announce = $state('')
  const NAMES: Record<Key, string> = { teamName: 'team', state: 'status', payroll: 'payroll', vsCap: 'room under the cap', tax: 'tax owed', floorGap: 'floor gap' }

  function stateOf(r: TeamRow): { word: string; tone: 'cap' | 'floor' | 'ok' | 'bad'; rank: number } {
    if (r.legal) return { word: 'Inside the rules', tone: 'ok', rank: 0 }
    const kinds = new Set(r.report.reasons.filter((x) => x.severity === 'error').map((x) => x.module))
    if (kinds.size === 1 && kinds.has('hardCap')) return { word: 'Over the cap', tone: 'cap', rank: 3 }
    if (kinds.size === 1 && kinds.has('salaryFloor')) return { word: 'Under the floor', tone: 'floor', rank: 2 }
    return { word: 'Breaks the rules', tone: 'bad', rank: 1 }
  }

  const view = $derived(rows.map((r) => ({ r: { ...r, vsCap: capValue !== null ? r.payroll - capValue : r.vsCap }, s: stateOf(r), id: identity(r.teamId) })))
  const sorted = $derived(
    [...view].sort((a, b) => {
      const pick = (x: (typeof view)[number]) => (sort.key === 'state' ? x.s.rank : sort.key === 'teamName' ? x.r.teamName : (x.r[sort.key] ?? 0))
      const va = pick(a)
      const vb = pick(b)
      const c = typeof va === 'string' ? va.localeCompare(String(vb)) : Number(va) - Number(vb)
      return sort.dir === 'ascending' ? c : -c
    }),
  )

  function by(key: Key) {
    sort = { key, dir: sort.key === key && sort.dir === 'descending' ? 'ascending' : 'descending' }
    announce = `Sorted by ${NAMES[key]}, ${sort.dir === 'descending' ? 'highest first' : 'lowest first'}.`
  }
  const pct = (v: number) => `${Math.min(100, Math.max(0, (v / Math.max(1, maxPay)) * 100))}%`
</script>

{#snippet head(key: Key, label: string, right = false)}
  <th scope="col" aria-sort={sort.key === key ? sort.dir : undefined} class:r={right} class:on={sort.key === key}>
    <button type="button" onclick={() => by(key)}>
      <span>{label}</span>
      <svg class="mark" width="10" height="12" viewBox="0 0 10 12" aria-hidden="true">
        {#if sort.key !== key}
          <path d="M2 4.5L5 1.5l3 3M2 7.5l3 3 3-3" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round" />
        {:else if sort.dir === 'descending'}
          <path d="M1.5 4L5 7.5 8.5 4" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" />
        {:else}
          <path d="M1.5 8L5 4.5 8.5 8" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" />
        {/if}
      </svg>
    </button>
  </th>
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="wrap" role="region" aria-label="All teams" tabindex="0">
  <table>
    <caption>All {rows.length} teams. Select a column heading to sort, or a figure to see how it was worked out.</caption>
    <thead>
      <tr>
        {@render head('teamName', 'Team')}
        {@render head('state', 'Status')}
        {@render head('payroll', 'Payroll', true)}
        <th scope="col" class="barcol"><span class="sr-only">Payroll against the floor and cap</span></th>
        {#if showCap}{@render head('vsCap', 'Room under cap', true)}{/if}
        {#if showTax}{@render head('tax', 'Tax owed', true)}{/if}
        {#if showFloor}{@render head('floorGap', 'Floor', true)}{/if}
      </tr>
    </thead>
    <tbody>
      {#each sorted as { r, s, id } (r.teamId)}
        <tr class:sel={r.teamId === selected} animate:flip={move}>
          <th scope="row">
            <button type="button" class="team" onclick={() => onselect(r.teamId)}>
              <TeamTile code={r.teamId} color={id.color} logo={id.logo} size="sm" /><span>{r.teamName}</span>
            </button>
          </th>
          <td><span class="state t-{s.tone}"><span class="sq" aria-hidden="true"></span>{s.word}</span></td>
          <td class="r num" class:on={sort.key === 'payroll'}>{m(r.payroll)}</td>
          <td class="barcol" aria-hidden="true">
            <span class="bar">
              <span class="fill t-{s.tone}" style:width={pct(r.payroll)}></span>
              {#if floorValue !== null}<span class="tick floor" style:left={pct(floorValue)}></span>{/if}
              {#if capValue !== null}<span class="tick cap" style:left={pct(capValue)}></span>{/if}
            </span>
          </td>
          {#if showCap}
            <td class="r num" class:on={sort.key === 'vsCap'}>
              {#if r.vsCap !== null && capValue !== null}
                {@const vs = r.vsCap}
                {@const cv = capValue}
                <FormulaCard title="{vs > 0 ? 'Over the cap' : 'Room under the cap'}, {r.teamName}">
                  <span class:t-cap={vs > 0}>{vs > 0 ? `Over ${m(vs)}` : m(-vs)}</span>
                  {#snippet card()}
                    <span class="line num">Cap {m(cv)} minus payroll {m(r.payroll)} equals {vs > 0 ? `${m(vs)} over` : `${m(-vs)} of room`}.</span>
                    {#if capRule}
                      <span class="line muted">From the
                        <FormulaCard title={ruleTitle(capRule)} variant="term">
                          {ruleTitle(capRule).toLowerCase()}
                          {#snippet card()}<span class="line">{ruleText(capRule, (v) => moneyWords(v, currency))}</span>{/snippet}
                        </FormulaCard> rule.</span>
                    {/if}
                  {/snippet}
                </FormulaCard>
              {/if}
            </td>
          {/if}
          {#if showTax}
            <td class="r num" class:on={sort.key === 'tax'}>
              {#if r.tax > 0}
                <FormulaCard title="Tax owed, {r.teamName}">
                  {m(r.tax)}
                  {#snippet card()}
                    <span class="line num">{taxLine !== null ? `Payroll ${m(r.payroll)} is ${m(r.payroll - taxLine)} over the ${m(taxLine)} tax line.` : `Payroll ${m(r.payroll)}.`} The tax on that is {m(r.tax)}.</span>
                    {#if taxRule}
                      <span class="line muted">From the
                        <FormulaCard title={ruleTitle(taxRule)} variant="term">
                          {ruleTitle(taxRule).toLowerCase()}
                          {#snippet card()}<span class="line">{ruleText(taxRule, (v) => moneyWords(v, currency))}</span>{/snippet}
                        </FormulaCard> rule.</span>
                    {/if}
                  {/snippet}
                </FormulaCard>
              {:else}
                None
              {/if}
            </td>
          {/if}
          {#if showFloor}
            <td class="r num" class:on={sort.key === 'floorGap'}>
              {#if r.floorGap > 0 && floorValue !== null}
                <FormulaCard title="Short of the floor, {r.teamName}">
                  <span class="t-floor">Short {m(r.floorGap)}</span>
                  {#snippet card()}
                    <span class="line num">Floor {m(floorValue ?? 0)} minus payroll {m(r.payroll)} equals {m(r.floorGap)}.</span>
                    {#if floorRule}
                      <span class="line muted">From the
                        <FormulaCard title={ruleTitle(floorRule)} variant="term">
                          {ruleTitle(floorRule).toLowerCase()}
                          {#snippet card()}<span class="line">{ruleText(floorRule, (v) => moneyWords(v, currency))}</span>{/snippet}
                        </FormulaCard> rule.</span>
                    {/if}
                  {/snippet}
                </FormulaCard>
              {:else}
                Met
              {/if}
            </td>
          {/if}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
<p class="sr-only" aria-live="polite">{announce}</p>

<style>
  .wrap { overflow: auto; max-height: min(80vh, 1100px); border-top: 2px solid var(--ink); }
  table { width: 100%; min-width: 640px; border-collapse: separate; border-spacing: 0; font-size: 14px; }
  caption { text-align: left; color: var(--muted); font-size: var(--t-xs); padding: 8px 0; caption-side: bottom; }
  th, td { padding: 0 10px; height: var(--row); border-bottom: 1px solid var(--line); text-align: left; white-space: nowrap; }
  thead th { position: sticky; top: 0; z-index: 2; padding: 0; background: var(--bg); border-bottom: 2px solid var(--ink); font-size: var(--t-xs); }
  thead th.on { background: var(--surface); }
  thead th button { width: 100%; min-height: 34px; padding: 0 10px; border: 0; background: none; font: inherit; font-weight: 600; text-align: inherit; cursor: pointer; display: flex; gap: 6px; align-items: center; justify-content: flex-start; }
  thead th.r button { justify-content: flex-end; }
  thead th:not(.on) .mark { color: var(--control); }
  .mark { flex: none; }
  tbody th { position: sticky; left: 0; z-index: 1; background: var(--bg); font-weight: 500; }
  td.on { background: #f6f9fc; }
  .team { display: inline-flex; align-items: center; gap: 10px; border: 0; background: none; padding: 0; font: inherit; color: inherit; text-align: left; cursor: pointer; }
  .team span:last-child { text-decoration: underline; text-decoration-color: var(--line); text-underline-offset: 3px; }
  tr.sel th, tr.sel td { background: var(--surface); }
  .r { text-align: right; }
  .state { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; transition: color 0.2s ease-out; }
  .sq { width: 8px; height: 8px; border-radius: 2px; background: currentColor; }
  .t-cap { color: var(--cap); font-weight: 600; }
  .t-floor { color: var(--floor); font-weight: 600; }
  .t-ok { color: var(--ok); }
  .t-bad { color: var(--cap); }
  .barcol { width: 22%; min-width: 140px; }
  .bar { position: relative; display: block; height: 10px; background: var(--surface); border-radius: 2px; }
  .fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 2px; background: var(--control); transition: width 0.2s ease-out, background-color 0.2s ease-out; }
  .fill.t-cap, .fill.t-bad { background: var(--cap); }
  .fill.t-floor { background: var(--floor); }
  .tick { position: absolute; top: -3px; bottom: -3px; width: 2px; margin-left: -1px; }
  .tick.cap { background: var(--cap); }
  .tick.floor { background: var(--floor); }
  .line { display: block; }
  .muted { color: var(--muted); }
</style>
