<!-- What the count did, measured the same way for every system. A plain list, not tiles. -->
<script lang="ts">
  import { ballot } from '../state/ballot.svelte'
  import { num, pct, sentence } from '../format'

  const result = $derived(ballot.result)
  const m = $derived(ballot.metrics)
  const seats = $derived(ballot.seats)
  const fit = $derived(ballot.fit)
  const up = $derived(m.upsets[0])
</script>

<section aria-labelledby="meas-h">
  <h2 id="meas-h">What this count did</h2>
  <dl class="rows">
    <div>
      <dt>Least-supported winner{#if m.weakest}<span class="why">Share of voters who ranked {ballot.name(m.weakest)} in their top three</span>{/if}</dt>
      <dd class="num">{pct(m.minMandate)}</dd>
    </div>
    <div>
      <dt>Voters who ranked a winner<span class="why">Anywhere on their ballot</span></dt>
      <dd class="num">{pct(m.represented)}</dd>
    </div>
    <div>
      <dt>Voters whose first choice won</dt>
      <dd class="num">{pct(m.firstChoiceWon)}</dd>
    </div>
    <div>
      <dt>Votes that ran out<span class="why">{result.lost / result.total > 0.002 ? `Includes ${num(result.lost)} votes discarded by rule` : 'Ballots with no choices left'}</span></dt>
      <dd class="num">{pct(m.inactive)}</dd>
    </div>
    <div>
      <dt>Seated below the threshold{#if m.belowQuota.length}<span class="why">{m.belowQuota.map((id) => ballot.name(id)).join(', ')}</span>{/if}</dt>
      <dd class="num">{m.belowQuota.length}</dd>
    </div>
    <div>
      <dt>Losers preferred to a winner{#if up}<span class="why">{ballot.name(up.loser)} beats {ballot.name(up.winner)} {num(up.forLoser)} to {num(up.forWinner)} head to head</span>{/if}</dt>
      <dd class="num">{m.upsets.length}</dd>
    </div>
  </dl>

  {#if m.camps.length}
    <table class="camps">
      <caption>Seats and first choices, by camp</caption>
      <thead><tr><th scope="col">Camp</th><th scope="col" class="r">First choices</th><th scope="col" class="r">Seats</th></tr></thead>
      <tbody>
        {#each m.camps as c (c.camp)}
          <tr><th scope="row">{c.camp}</th><td class="r num">{pct(c.voteShare, 0)}</td><td class="r num">{c.seats} of {seats}</td></tr>
        {/each}
      </tbody>
    </table>
  {/if}

  {#each result.notes as n (n)}<p class="note">{sentence(n)}</p>{/each}

  <h3>Portland law</h3>
  <p class="fit">{fit.label}.</p>
  <ul class="reasons">
    {#each fit.reasons as r (r)}<li>{r}</li>{/each}
  </ul>
</section>

<style>
  h2 { margin: 0; font-size: var(--t-lg); line-height: 1.25; }
  h3 { margin: 24px 0 0; font-size: var(--t-md); font-weight: 600; }
  .rows { margin: 8px 0 0; font-size: var(--t-sm); }
  .rows div { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 16px; padding: 10px 0; border-top: 1px solid var(--line); }
  dd { margin: 0; font-weight: 600; text-align: right; }
  .why { display: block; margin-top: 2px; color: var(--muted); font-size: var(--t-xs); }
  .camps { width: 100%; margin-top: 16px; border-collapse: collapse; font-size: var(--t-sm); }
  .camps caption { text-align: left; font-weight: 600; padding-bottom: 4px; }
  .camps th, .camps td { padding: 8px 0; border-top: 1px solid var(--line); text-align: left; font-weight: 400; }
  .camps thead th { color: var(--muted); border-top: 0; }
  .r { text-align: right !important; }
  .note { margin: 12px 0 0; font-size: var(--t-sm); }
  .fit { margin: 4px 0 0; }
  .reasons { margin: 6px 0 0; padding-left: 18px; display: grid; gap: 6px; font-size: var(--t-sm); }
</style>
