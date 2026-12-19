<!--
  Two cap systems on the same league's payrolls: the system on screen (with any
  edits) against one other system, as one table of measures and a list of the
  teams whose standing changes.
-->
<script lang="ts">
  import { evaluateRuleset } from '../../engine/evaluate'
  import { summarizeLeague, type LeagueSummary } from '../../engine/summary'
  import { convertRulesetMoney } from '../../engine/currency'
  import type { Currency } from '../../engine/format'
  import type { LoadedLeague } from '../data/leagues'
  import { loadSystem, type SystemMeta } from '../data/systems'
  import { countStart, moneyWords } from '../format'

  /** "One team" or "Six teams", for the start of a sentence. */
  const countCap = (n: number) => (n === 1 ? 'One team' : `${countStart(n)} teams`)
  import TeamTile from '../ds/TeamTile.svelte'

  let {
    current,
    currentName,
    loaded,
    currency,
    options,
    look,
  }: {
    current: LeagueSummary
    currentName: string
    loaded: LoadedLeague
    currency: Currency
    /** Systems that can be compared with the one on screen. */
    options: SystemMeta[]
    look: (team: string) => { color: string | null; logo: string | null }
  } = $props()

  let otherId = $state('')
  let other = $state.raw<{ name: string; summary: LeagueSummary } | null>(null)
  let failed = $state('')

  // Clear the comparison when the choice is no longer on offer (a new league).
  $effect(() => {
    if (otherId && !options.some((o) => o.id === otherId)) otherId = ''
  })

  $effect(() => {
    const id = otherId
    const league = loaded
    const cur = currency
    failed = ''
    if (!id) {
      other = null
      return
    }
    let live = true
    loadSystem(id)
      .then((sys) => {
        if (!live) return
        const ruleset = structuredClone(sys.ruleset)
        const from = (ruleset.currency ?? 'USD') as Currency
        if (from !== cur) {
          convertRulesetMoney(ruleset, from, cur)
          ruleset.currency = cur
        }
        const report = evaluateRuleset(league.league, { ...ruleset, seasonYears: league.league.seasonYears })
        other = { name: sys.meta.label, summary: summarizeLeague(report) }
      })
      .catch((e: Error) => {
        if (live) failed = `That system couldn’t load: ${e.message}`
      })
    return () => {
      live = false
    }
  })

  type Row = { label: string; a: string; b: string }
  /** Teams with at least one error from rules of this kind. */
  const breaking = (sum: LeagueSummary, kind: string) =>
    sum.teams.filter((t) => t.report.reasons.some((r) => r.severity === 'error' && r.module === kind)).length
  const rows = $derived.by((): Row[] => {
    if (!other) return []
    const A = current
    const B = other.summary
    const money = (v: number) => (v > 0 ? moneyWords(v, currency) : 'None')
    return [
      { label: 'Teams that break the rules', a: `${A.illegalCount} of ${A.teamCount}`, b: `${B.illegalCount} of ${B.teamCount}` },
      { label: 'Over the hard cap', a: String(breaking(A, 'hardCap')), b: String(breaking(B, 'hardCap')) },
      { label: 'Under the floor', a: String(breaking(A, 'salaryFloor')), b: String(breaking(B, 'salaryFloor')) },
      { label: 'Teams paying tax', a: String(A.inTaxCount), b: String(B.inTaxCount) },
      { label: 'Tax paid', a: money(A.totalTax), b: money(B.totalTax) },
      { label: 'All money owed, tax included', a: money(A.totalPenaltyMoney), b: money(B.totalPenaltyMoney) },
    ]
  })

  /** Teams that are legal under one system and break the other. */
  const changes = $derived.by(() => {
    if (!other) return { onlyA: [], onlyB: [] }
    const legalB = new Map(other.summary.teams.map((t) => [t.teamId, t.legal]))
    const onlyA = current.teams.filter((t) => !t.legal && legalB.get(t.teamId) === true)
    const onlyB = current.teams.filter((t) => t.legal && legalB.get(t.teamId) === false)
    return { onlyA, onlyB }
  })
</script>

<section class="cmp" aria-labelledby="cmp-h">
  <h2 id="cmp-h">Compare with another system</h2>
  <p class="hint">Runs both systems on the same {loaded.meta.label} payrolls.</p>
  <div class="chips" role="group" aria-label="Compare with">
    <button type="button" class="chip" aria-pressed={otherId === ''} onclick={() => (otherId = '')}>No comparison</button>
    {#each options as o (o.id)}
      <button type="button" class="chip" aria-pressed={otherId === o.id} onclick={() => (otherId = o.id)}>{o.label}</button>
    {/each}
  </div>
  {#if failed}<p class="err">{failed}</p>{/if}

  {#if other}
    <div class="scroll" role="region" aria-label="How the two systems compare" tabindex="-1">
      <table>
        <caption class="sr-only">How the two systems compare</caption>
        <thead>
          <tr><th scope="col">Measure</th><th scope="col" class="r">{currentName}</th><th scope="col" class="r">{other.name}</th></tr>
        </thead>
        <tbody>
          {#each rows as row (row.label)}
            <tr><th scope="row">{row.label}</th><td class="r num">{row.a}</td><td class="r num">{row.b}</td></tr>
          {/each}
        </tbody>
      </table>
    </div>

    {#if changes.onlyA.length || changes.onlyB.length}
      {#if changes.onlyA.length}
        <p class="line">{countCap(changes.onlyA.length)} break the rules here but not under {other.name}:</p>
        <ul class="teams">
          {#each changes.onlyA as t (t.teamId)}<li><TeamTile code={t.teamId} {...look(t.teamId)} size="sm" /><span>{t.teamName}</span></li>{/each}
        </ul>
      {/if}
      {#if changes.onlyB.length}
        <p class="line">{countCap(changes.onlyB.length)} break the rules under {other.name} but not here:</p>
        <ul class="teams">
          {#each changes.onlyB as t (t.teamId)}<li><TeamTile code={t.teamId} {...look(t.teamId)} size="sm" /><span>{t.teamName}</span></li>{/each}
        </ul>
      {/if}
    {:else}
      <p class="line">The same teams break the rules under both systems.</p>
    {/if}
  {/if}
</section>


<style>
  .cmp { margin-top: 32px; display: grid; gap: 10px; }
  h2 { margin: 0; }
  .hint { margin: 0; font-size: var(--t-sm); color: var(--muted); }
  .err { margin: 0; color: var(--cap); font-size: var(--t-sm); }
  .scroll { overflow-x: auto; }
  table { width: 100%; max-width: 760px; border-collapse: collapse; font-size: var(--t-sm); }
  th, td { height: var(--row); padding: 4px 8px; border-bottom: 1px solid var(--line); text-align: left; font-weight: 400; }
  thead th { border-bottom: 2px solid var(--ink); font-weight: 500; vertical-align: bottom; }
  tbody th { font-weight: 500; }
  .r { text-align: right; }
  .line { margin: 8px 0 0; font-size: var(--t-sm); }
  .teams { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px 14px; }
  .teams li { display: inline-flex; align-items: center; gap: 6px; font-size: var(--t-sm); }
</style>
