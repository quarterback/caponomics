<!-- Every candidate's votes in every round. -->
<script lang="ts">
  import type { Candidate, CountResult } from '../../engine/types'
  import { num } from '../format'

  let { result, order }: { result: CountResult; order: Candidate[] } = $props()
  const rounds = $derived(result.rounds)
  const won = $derived(new Set(result.winners.map((w) => w.id)))
  const showLost = $derived(result.lost / result.total > 0.002)
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex: a scrolling table region must take focus so keyboard users can scroll it -->
<div class="wrap" role="region" aria-labelledby="rt-cap" tabindex="0">
  <table>
    <caption id="rt-cap">Votes for each candidate in each round. Winners are in bold.</caption>
    <thead>
      <tr>
        <th scope="col">Candidate</th>
        {#each rounds as r (r.n)}<th scope="col" class="r">Round {r.n}</th>{/each}
      </tr>
    </thead>
    <tbody>
      {#each order as c (c.id)}
        <tr class:won={won.has(c.id)}>
          <th scope="row">{c.name}</th>
          {#each rounds as r (r.n)}
            {@const v = r.tallies[c.id]}
            {@const out = r.eliminated.includes(c.id)}
            {@const el = r.elected.includes(c.id)}
            {@const gone = v === undefined || (r.status[c.id] === 'eliminated' && !out)}
            <td class="r num" class:el class:out>{gone ? '' : num(v ?? 0)}{#if el}<span class="sr-only"> elected</span>{:else if out}<span class="sr-only"> removed</span>{/if}</td>
          {/each}
        </tr>
      {/each}
      <tr class="foot">
        <th scope="row">No choices left</th>
        {#each rounds as r (r.n)}<td class="r num">{r.exhausted > 0.005 ? num(r.exhausted) : ''}</td>{/each}
      </tr>
      {#if showLost}
        <tr class="foot">
          <th scope="row">Discarded by rule</th>
          {#each rounds as r (r.n)}<td class="r num">{r.lost > 0.005 ? num(r.lost) : ''}</td>{/each}
        </tr>
      {/if}
    </tbody>
  </table>
</div>
<p class="key">Underlined: elected in that round. Struck through: removed in that round.</p>

<style>
  .wrap { position: relative; overflow-x: auto; margin-top: 16px; }
  table { border-collapse: separate; border-spacing: 0; font-size: var(--t-sm); }
  caption { text-align: left; color: var(--muted); padding-bottom: 8px; caption-side: top; }
  th, td { padding: 0 12px; height: 40px; border-bottom: 1px solid var(--line); text-align: left; white-space: nowrap; font-weight: 400; }
  thead th { font-weight: 600; }
  tbody th { position: sticky; left: 0; background: var(--bg); font-weight: 500; }
  tr.won th { font-weight: 700; }
  .r { text-align: right; }
  .el { font-weight: 700; color: var(--ok); text-decoration: underline; text-underline-offset: 3px; }
  .out { color: var(--muted); text-decoration: line-through; }
  .foot th, .foot td { color: var(--muted); }
  .key { margin: 8px 0 0; font-size: var(--t-xs); color: var(--muted); }
</style>
