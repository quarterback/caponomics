<!--
  The count, one round at a time. Each candidate still in the count gets a bar;
  the threshold is a line across all of them. Step through the rounds to watch
  votes move.
-->
<script lang="ts">
  import type { Candidate, CountResult } from '../../engine/types'
  import { num, pct, sentence, word } from '../format'

  let {
    result,
    order,
    round,
    selected,
    showThreshold,
    onround,
    onselect,
  }: {
    result: CountResult
    /** Candidates in display order: winners first, then by how long they lasted. */
    order: Candidate[]
    /** Index into result.rounds. */
    round: number
    selected: string | null
    showThreshold: boolean
    onround: (i: number) => void
    onselect: (id: string) => void
  } = $props()

  const rounds = $derived(result.rounds)
  // Phase names open with a capital. Keep it only for a person's name.
  const phaseText = (p: string) => (p.startsWith('Meek') || p.startsWith('Warren') ? p : p.charAt(0).toLowerCase() + p.slice(1))
  const r = $derived(rounds[Math.min(round, rounds.length - 1)])
  const quota = $derived(showThreshold ? result.quota : null)
  const scale = $derived(Math.max(quota ?? 0, ...rounds.flatMap((x) => Object.values(x.tallies)), 1) * 1.04)
  const firstOut = $derived.by(() => {
    const m = new Map<string, number>()
    rounds.forEach((x, i) => x.eliminated.forEach((c) => m.has(c) || m.set(c, i)))
    return m
  })
  const rows = $derived(
    !r
      ? []
      : order
          .filter((c) => r.tallies[c.id] !== undefined && (firstOut.get(c.id) ?? Infinity) >= round)
          .map((c) => {
            const out = r.eliminated.includes(c.id)
            const won = r.status[c.id] === 'elected'
            return { c, v: r.tallies[c.id] ?? 0, out, won, wonNow: r.elected.includes(c.id) }
          })
          // Winners stay on top in the order elected; everyone else by votes this round.
          .sort((a, b) => Number(b.won) - Number(a.won) || (a.won ? 0 : b.v - a.v)),
  )
  const gone = $derived(order.length - rows.length)
  const newPhase = $derived(!!r && r.phase !== 'STV count' && (round === 0 || rounds[round - 1]?.phase !== r.phase))
</script>

{#if r}
  <div class="ctl">
    <p class="where" aria-live="polite"><strong>Round {r.n} of {rounds.length}</strong>{#if r.phase !== 'STV count'}<span>, {phaseText(r.phase)}</span>{/if}</p>
    {#if rounds.length > 1}
      <div class="step">
        <button type="button" class="btn" disabled={round <= 0} onclick={() => onround(round - 1)}>Previous</button>
        <button type="button" class="btn" disabled={round >= rounds.length - 1} onclick={() => onround(round + 1)}>Next</button>
      </div>
      <input class="range" type="range" aria-label="Round" min="1" max={rounds.length} step="1" value={round + 1} oninput={(e) => onround(Number(e.currentTarget.value) - 1)} />
    {/if}
  </div>
  <p class="note" aria-live="polite">{#if newPhase}<strong>{r.phase}.</strong> {/if}{sentence(r.note)}</p>

  <div class="chart" style:--q="{quota === null ? 0 : (quota / scale) * 100}%">
    {#if quota !== null}
      <p class="qlabel"><span>Threshold: {num(quota)} votes, {pct(quota / result.total)} of {num(result.total)} ballots</span></p>
    {/if}
    <ul class="bars">
      {#each rows as { c, v, out, won, wonNow } (c.id)}
        <li class:won class:out class:sel={c.id === selected}>
          <button type="button" class="who" aria-pressed={c.id === selected} onclick={() => onselect(c.id)}>
            <span class="nm">{c.name}</span>{#if c.camp}<span class="camp">{c.camp}</span>{/if}
          </button>
          <div class="track" aria-hidden="true">
            <div class="bar" style:width="{(v / scale) * 100}%"></div>
            {#if quota !== null}<div class="q"></div>{/if}
          </div>
          <p class="val"><span class="num">{num(v)}</span>{#if wonNow}<span class="st"> Elected this round</span>{:else if won}<span class="st"> Elected</span>{:else if out}<span class="st"> Removed this round</span>{/if}</p>
        </li>
      {/each}
    </ul>
    {#if gone > 0}<p class="gone">{gone === 1 ? 'One candidate was removed in an earlier round.' : `${word(gone)[0]!.toUpperCase()}${word(gone).slice(1)} candidates were removed in earlier rounds.`}</p>{/if}
    <p class="gone num">
      {#if r.exhausted > 0.005}{num(r.exhausted)} votes have no choices left.{/if}
      {#if r.lost > 0.005 && result.lost / result.total > 0.002} {num(r.lost)} votes were discarded by rule.{/if}
    </p>
  </div>
{/if}

<style>
  .ctl { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
  .where { margin: 0; font-size: var(--t-md); min-width: 9.5em; }
  .where span { color: var(--muted); }
  .step { display: flex; gap: 8px; }
  .step .btn:disabled { color: var(--control); cursor: default; }
  .range { flex: 1; min-width: 160px; height: var(--target); accent-color: var(--accent); }
  .note { margin: 8px 0 16px; max-width: 60em; min-height: 3em; }
  .chart { position: relative; }
  .qlabel { margin: 0 0 6px; font-size: var(--t-xs); font-weight: 600; color: var(--cap); }
  .bars { list-style: none; margin: 0; padding: 0; }
  .bars li { display: grid; grid-template-columns: minmax(120px, 15em) minmax(0, 1fr) 12.5em; align-items: center; column-gap: 12px; border-top: 1px solid var(--line); }
  .bars li.sel { background: var(--surface); }
  .who { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 8px; min-height: var(--target); padding: 4px 0 4px 8px; border: 0; background: none; text-align: left; cursor: pointer; font-size: var(--t-sm); font-weight: 500; }
  .nm { text-decoration: underline; text-decoration-color: var(--line); text-underline-offset: 3px; }
  .camp { font-size: var(--t-xs); color: var(--muted); font-weight: 400; }
  .won .nm { font-weight: 700; }
  .track { position: relative; height: 18px; }
  .bar { position: absolute; left: 0; top: 0; bottom: 0; min-width: 2px; background: var(--series-1); transition: width 0.3s ease; }
  .won .bar { background: var(--ok); }
  .out .bar { background: var(--series-muted); }
  .q { position: absolute; left: var(--q); top: -13px; bottom: -13px; width: 2px; margin-left: -1px; background: var(--cap); }
  .val { margin: 0; padding-right: 8px; font-size: var(--t-sm); text-align: right; }
  .st { display: block; font-size: var(--t-xs); font-weight: 600; color: var(--ok); }
  .out .st { color: var(--muted); }
  .out .nm, .out .val .num { color: var(--muted); }
  .gone { margin: 10px 0 0; font-size: var(--t-sm); color: var(--muted); }
  @media (max-width: 640px) {
    .bars li { grid-template-columns: minmax(0, 1fr) auto; padding-bottom: 8px; }
    .who { grid-column: 1; }
    .val { grid-column: 2; grid-row: 1; }
    .track { grid-column: 1 / -1; margin: 0 8px; height: 12px; }
    .q { top: -4px; bottom: -4px; }
  }
</style>
