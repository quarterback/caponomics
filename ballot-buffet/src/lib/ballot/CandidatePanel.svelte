<!-- One candidate: how their count ended and how much support they had. -->
<script lang="ts">
  import type { CandidateSupport } from '../../engine/metrics'
  import type { Candidate, CountResult, Winner } from '../../engine/types'
  import { num, pct } from '../format'

  let { cand, result, support }: { cand: Candidate; result: CountResult; support: CandidateSupport | undefined } = $props()

  const HOW: Record<Winner['how'], string> = {
    quota: 'by reaching the threshold',
    remaining: 'below the threshold, as one of the last candidates left',
    finisher: 'in a separate count',
    committee: 'as part of the most-supported group',
    plurality: 'with one of the highest first-choice totals',
  }
  const seat = $derived(result.winners.findIndex((w) => w.id === cand.id))
  const win = $derived(result.winners[seat])
  const outRound = $derived(result.rounds.find((r) => r.eliminated.includes(cand.id)))
  const first = $derived(result.rounds[0]?.tallies[cand.id])
  const peak = $derived(Math.max(0, ...result.rounds.map((r) => r.tallies[cand.id] ?? 0)))
</script>

<section class="panel" aria-labelledby="cand-h">
  <h2 id="cand-h">{cand.name}</h2>
  {#if cand.camp}<p class="camp">{cand.camp}</p>{/if}
  {#if win}
    <p class="verdict ok">Won seat {seat + 1} {HOW[win.how]}.</p>
    <p class="line">Declared in round {win.round} with <span class="num">{num(win.tally)}</span> votes.</p>
  {:else if outRound}
    <p class="verdict">Removed in round {outRound.n}.</p>
  {:else}
    <p class="verdict">Didn’t win a seat.</p>
  {/if}
  <dl>
    {#if first !== undefined}<div><dt>Votes in round 1</dt><dd class="num">{num(first)}</dd></div>{/if}
    {#if peak > 0 && peak !== first}<div><dt>Most votes held</dt><dd class="num">{num(peak)}</dd></div>{/if}
    {#if support}
      <div><dt>Voters who ranked them first</dt><dd class="num">{pct(support.first)}</dd></div>
      <div><dt>Voters who ranked them in the top three</dt><dd class="num">{pct(support.top3)}</dd></div>
      <div><dt>Voters who ranked them anywhere</dt><dd class="num">{pct(support.any)}</dd></div>
    {/if}
  </dl>
</section>

<style>
  .panel { padding: 20px 22px; border-radius: 8px; background: var(--surface); }
  h2 { margin: 0; font-size: var(--t-lg); line-height: 1.2; }
  .camp { margin: 2px 0 0; font-size: var(--t-sm); color: var(--muted); }
  .verdict { margin: 12px 0 0; font-weight: 600; }
  .verdict.ok { color: var(--ok); }
  .line { margin: 2px 0 0; font-size: var(--t-sm); }
  dl { margin: 12px 0 0; font-size: var(--t-sm); }
  dl div { display: flex; justify-content: space-between; gap: 16px; padding: 8px 0; border-top: 1px solid var(--line); }
  dt { color: var(--muted); }
  dd { margin: 0; font-weight: 600; text-align: right; }
</style>
