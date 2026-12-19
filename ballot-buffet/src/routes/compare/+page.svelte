<script lang="ts">
  import { onMount } from 'svelte'
  import { goto } from '$app/navigation'
  import { runCount } from '../../engine/count'
  import { computeMetrics, type Metrics } from '../../engine/metrics'
  import { SYSTEMS, charterFit, type Fit } from '../../engine/systems'
  import type { CountResult, Profile, System } from '../../engine/types'
  import { ballot } from '../../lib/state/ballot.svelte'
  import { pct, seatsWord } from '../../lib/format'
  import { BRAND, TABS } from '../../lib/site'
  import Header from '../../lib/ds/Header.svelte'
  import Sheet from '../../lib/ds/Sheet.svelte'
  import type { MenuItem } from '../../lib/ds/types'
  import About from '../../lib/ballot/About.svelte'

  type Row = { s: System; r: CountResult; m: Metrics; fit: Fit }

  let aboutOpen = $state(false)
  // Twelve counts of a real district take several seconds, so they wait for a request.
  let asked = $state<{ profile: Profile; seats: number } | null>(null)
  let counting = $state(false)
  let realRows = $state.raw<Row[]>([])

  onMount(() => ballot.init(location.hash))

  const profile = $derived(ballot.profile)
  const seats = $derived(ballot.seats)
  const countAll = (p: Profile, n: number): Row[] =>
    SYSTEMS.map((s) => {
      const r = runCount(p, s, n)
      return { s, r, m: computeMetrics(p, r), fit: charterFit(s) }
    })
  const ready = $derived(!profile.real || (asked?.profile === profile && asked.seats === seats && !counting))
  const rows = $derived(profile.real ? (ready ? realRows : []) : countAll(profile, seats))
  const base = $derived(new Set(ballot.baseline.winners.map((w) => w.id)))
  const currentId = $derived(ballot.forked ? '' : ballot.system.id)

  function countReal() {
    counting = true
    asked = { profile, seats }
    // Let "Counting" paint before the work starts.
    setTimeout(() => {
      realRows = countAll(profile, seats)
      counting = false
    }, 30)
  }
  function use(s: System) {
    ballot.loadSystem(s)
    void goto('/')
  }

  const menu: MenuItem[] = [
    { label: 'About Ballot Buffet', onselect: () => (aboutOpen = true) },
    { label: 'Cap Buffet', href: 'https://capbuffet.com/' },
    { label: 'Lottery Lab', href: 'https://lottery.capbuffet.com/' },
  ]
</script>

<svelte:head><title>Compare systems: Ballot Buffet</title></svelte:head>

<Header brand={BRAND} tabs={TABS} active="compare" items={menu} />

<main class="wrap">
  <h1>Compare systems</h1>
  <p class="lede">Every system, counted on {profile.name} for {seatsWord(seats)}. Change the ballots or the seats on the Count page.</p>

  {#if !ready}
    <p>Counting these ballots under all {SYSTEMS.length} systems takes several seconds.</p>
    <button type="button" class="btn btn--primary" disabled={counting} onclick={countReal}>{counting ? 'Counting' : 'Count all systems'}</button>
  {:else}
    <p class="cap" id="cmp-cap">Winners in bold aren’t elected under Portland’s current count. A dagger marks a winner seated below the threshold.</p>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex: a scrolling table region must take focus so keyboard users can scroll it -->
    <div class="tw" role="region" aria-labelledby="cmp-cap" tabindex="0">
      <table>
        <thead>
          <tr>
            <th scope="col">System</th>
            <th scope="col">Winners</th>
            <th scope="col" class="r">Least-supported winner</th>
            <th scope="col" class="r">Voters who ranked a winner</th>
            <th scope="col" class="r">Votes that ran out</th>
            <th scope="col">Portland law</th>
            <th scope="col"><span class="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody>
          {#each rows as { s, r, m, fit } (s.id)}
            <tr class:cur={s.id === currentId}>
              <th scope="row">{s.name}{#if s.id === currentId}<span class="here"> Open now</span>{/if}</th>
              <td class="win">
                {#each r.winners as w, i (w.id)}{i ? ', ' : ''}<span class:new={!base.has(w.id)}>{w.id}{#if w.how === 'remaining'}<span aria-hidden="true">†</span><span class="sr-only"> (below the threshold)</span>{/if}</span>{/each}
              </td>
              <td class="r num">{pct(m.minMandate)}</td>
              <td class="r num">{pct(m.represented)}</td>
              <td class="r num">{pct(m.inactive)}</td>
              <td>{fit.label}</td>
              <td><button type="button" class="btn" onclick={() => use(s)}>Open<span class="sr-only"> {s.name}</span></button></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</main>

<Sheet bind:open={aboutOpen} title="About Ballot Buffet">
  <About />
</Sheet>

<style>
  .wrap { max-width: 1280px; margin: 0 auto; padding: 24px clamp(16px, 3vw, 32px) 64px; }
  h1 { margin: 0 0 8px; font-size: var(--t-xl); line-height: 1.2; }
  .lede { margin: 0 0 20px; color: var(--muted); max-width: 60em; }
  .tw { position: relative; overflow-x: auto; }
  .cap { margin: 0 0 8px; font-size: var(--t-sm); color: var(--muted); }
  table { width: 100%; min-width: 880px; border-collapse: separate; border-spacing: 0; font-size: var(--t-sm); }
  th, td { padding: 8px 12px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: middle; font-weight: 400; }
  thead th { font-weight: 600; white-space: nowrap; }
  tbody th { font-weight: 600; }
  .here { display: block; font-size: var(--t-xs); font-weight: 400; color: var(--muted); }
  tr.cur th, tr.cur td { background: var(--surface); }
  .win .new { font-weight: 700; }
  .r { text-align: right; white-space: nowrap; }
</style>
