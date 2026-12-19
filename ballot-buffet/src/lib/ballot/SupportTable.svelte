<!-- How many voters ranked each candidate first, in their top three, or anywhere. -->
<script lang="ts">
  import type { CandidateSupport } from '../../engine/metrics'
  import { pct } from '../format'

  let { support, winners, name }: { support: CandidateSupport[]; winners: Set<string>; name: (id: string) => string } = $props()
  const rows = $derived([...support].sort((a, b) => b.top3 - a.top3))
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex: a scrolling table region must take focus so keyboard users can scroll it -->
<div class="wrap" role="region" aria-labelledby="st-cap" tabindex="0">
  <table>
    <caption id="st-cap">Share of voters who ranked each candidate. Winners are in bold.</caption>
    <thead>
      <tr><th scope="col">Candidate</th><th scope="col" class="r">First choice</th><th scope="col" class="r">Top three</th><th scope="col" class="r">Anywhere</th></tr>
    </thead>
    <tbody>
      {#each rows as s (s.id)}
        <tr class:won={winners.has(s.id)}>
          <th scope="row">{name(s.id)}</th>
          <td class="r num">{pct(s.first)}</td>
          <td class="r num">{pct(s.top3)}</td>
          <td class="r num">{pct(s.any)}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .wrap { position: relative; overflow-x: auto; margin-top: 16px; }
  table { width: 100%; max-width: 720px; border-collapse: separate; border-spacing: 0; font-size: var(--t-sm); }
  caption { text-align: left; color: var(--muted); padding-bottom: 8px; }
  th, td { padding: 0 12px; height: 40px; border-bottom: 1px solid var(--line); text-align: left; white-space: nowrap; font-weight: 400; }
  thead th { font-weight: 600; }
  tr.won th { font-weight: 700; }
  .r { text-align: right; }
</style>
