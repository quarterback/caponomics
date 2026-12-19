<script lang="ts">
  import type { Currency } from '../../engine/format'
  import type { TeamRow } from '../../engine/summary'
  import type { Player } from '../../engine/types'
  import { count, moneyShort, moneyWords } from '../format'
  import type { ChartLine } from './lines'
  import { ruleTitle } from './sentences'
  import TeamTile from '../ds/TeamTile.svelte'

  let {
    row,
    lines,
    max,
    currency,
    players,
    estimated,
    rulesById,
    color = null,
    logo = null,
  }: {
    row: TeamRow
    lines: ChartLine[]
    max: number
    currency: Currency
    players: Record<string, Player>
    estimated: boolean
    rulesById: Record<string, string>
    color?: string | null
    logo?: string | null
  } = $props()

  let sheetOpen = $state(false)
  const errors = $derived(row.report.reasons.filter((r) => r.severity === 'error'))
  // Notes (passThrough rules) describe the system, not the team, so they stay in the rules list.
  const notes = $derived(row.report.reasons.filter((r) => r.severity !== 'error' && r.module !== 'passThrough'))
  const scale = $derived(Math.max(max, row.payroll) || 1)
  const charges = $derived(
    [...row.report.capSheet].filter((c) => c.countsTowardCap).sort((a, b) => b.amount - a.amount),
  )
  const named = $derived(charges.filter((c) => !players[c.playerId ?? '']?.name.startsWith('Reserve')))
  const reserves = $derived(charges.filter((c) => players[c.playerId ?? '']?.name.startsWith('Reserve')))
</script>

<section class="panel" aria-labelledby="team-h">
  <h2 id="team-h" class="th"><TeamTile code={row.teamId} {color} {logo} />{row.teamName}</h2>
  <p class="k">Payroll</p>
  <p class="pay num">{moneyWords(row.payroll, currency)}</p>
  <div class="meter" aria-hidden="true">
    <div class="fill" class:bad={!row.legal} style:width="{Math.min(100, (row.payroll / scale) * 100)}%"></div>
    {#each lines as l (l.id + l.kind)}
      <div class="tick k-{l.kind}" style:left="{Math.min(100, (l.value / scale) * 100)}%"></div>
    {/each}
  </div>
  <ul class="dist">
    {#each lines as l (l.id + l.kind)}
      {@const d = row.payroll - l.value}
      <li><span class="sw k-{l.kind}"></span>{l.label} {moneyShort(l.value, currency)}: <strong class="num">{moneyShort(Math.abs(d), currency)} {d > 0 ? 'over' : d < 0 ? 'under' : 'exactly at it'}</strong></li>
    {/each}
  </ul>

  {#if row.legal}
    <p class="state ok">Inside the rules.</p>
  {:else}
    <p class="state bad">Breaks {errors.length === 1 ? 'one rule' : `${count(errors.length)} rules`}.</p>
  {/if}
  {#if errors.length || notes.length || row.report.penalties.length}
    <ul class="reasons">
      {#each errors as r, i (i)}
        <li class="err"><strong>{rulesById[r.module] ?? r.module}.</strong> {r.message}</li>
      {/each}
      {#each notes as r, i (i)}
        <li><strong>{rulesById[r.module] ?? r.module}.</strong> {r.message}</li>
      {/each}
      {#each row.report.penalties as p, i (i)}
        <li><strong>Penalty.</strong> {p.description}{p.amount ? ` (${moneyWords(p.amount, currency)})` : ''}</li>
      {/each}
    </ul>
  {/if}
  {#if estimated}
    <p class="est">This team’s payroll isn’t sourced yet. It’s shown at the league minimum salary times a full roster.</p>
  {/if}

  <button type="button" class="btn btn--link" aria-expanded={sheetOpen} onclick={() => (sheetOpen = !sheetOpen)}>{sheetOpen ? 'Hide the cap sheet' : 'Show the cap sheet'}</button>
  {#if sheetOpen}
    <table class="sheet">
      <caption class="sr-only">Cap sheet for {row.teamName}</caption>
      <thead><tr><th scope="col">Player</th><th scope="col" class="r">Cap hit</th></tr></thead>
      <tbody>
        {#each named as c, i (i)}
          <tr><th scope="row">{players[c.playerId ?? '']?.name ?? c.note ?? 'Charge'}</th><td class="r num">{moneyShort(c.amount, currency)}</td></tr>
        {/each}
        {#if reserves.length}
          <tr><th scope="row">Rest of the roster ({reserves.length} players)</th><td class="r num">{moneyShort(reserves.reduce((a, c) => a + c.amount, 0), currency)}</td></tr>
        {/if}
      </tbody>
    </table>
  {/if}
</section>

<style>
  .th { display: flex; align-items: center; gap: 10px; }
  .panel { padding: 20px 22px; border-radius: 8px; background: var(--surface); }
  h2 { margin: 0; font-size: var(--t-lg); line-height: 1.2; }
  .k { margin: 14px 0 0; font-size: var(--t-sm); color: var(--muted); }
  .pay { margin: 0 0 12px; font-size: var(--t-xl); font-weight: 600; line-height: 1.2; }
  .meter { position: relative; height: 12px; border-radius: 6px; background: var(--bg); }
  .fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 6px; background: var(--accent); transition: width 0.3s ease; }
  .fill.bad { background: var(--cap); }
  .tick { position: absolute; top: -5px; bottom: -5px; width: 2px; margin-left: -1px; background: var(--accent); }
  .k-ceiling { background: var(--cap); }
  .k-floor { background: var(--floor); }
  .k-tax, .k-apron { background: var(--tax); }
  .dist { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 4px; font-size: var(--t-sm); }
  .sw { display: inline-block; width: 10px; height: 10px; margin-right: 8px; border-radius: 2px; vertical-align: 0; }
  .sw.k-cap { background: var(--accent); }
  .state { margin: 16px 0 6px; font-size: var(--t-md); font-weight: 600; }
  .state.ok { color: var(--ok); }
  .state.bad { color: var(--cap); }
  .reasons { margin: 0; padding-left: 18px; display: grid; gap: 6px; font-size: var(--t-sm); }
  .reasons .err strong { color: var(--cap); }
  .est { margin: 12px 0 0; font-size: var(--t-sm); color: var(--muted); }
  .sheet { width: 100%; margin-top: 8px; border-collapse: separate; border-spacing: 0; font-size: var(--t-sm); }
  .sheet th, .sheet td { padding: 8px 0; border-bottom: 1px solid var(--line); text-align: left; font-weight: 400; }
  .sheet thead th { font-weight: 600; }
  .r { text-align: right !important; }
</style>
