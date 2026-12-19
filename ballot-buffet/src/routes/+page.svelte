<script lang="ts">
  import { onMount } from 'svelte'
  import { PROFILES } from '../engine/profiles'
  import { REAL_SETS } from '../engine/real'
  import { SYSTEM_GROUPS } from '../engine/systems'
  import { ballot } from '../lib/state/ballot.svelte'
  import { list } from '../lib/format'
  import { displayOrder } from '../lib/ballot/order'
  import { BRAND, TABS } from '../lib/site'
  import Header from '../lib/ds/Header.svelte'
  import Sheet from '../lib/ds/Sheet.svelte'
  import type { MenuItem } from '../lib/ds/types'
  import RoundChart from '../lib/ballot/RoundChart.svelte'
  import Rules from '../lib/ballot/Rules.svelte'
  import CandidatePanel from '../lib/ballot/CandidatePanel.svelte'
  import Measures from '../lib/ballot/Measures.svelte'
  import RoundTable from '../lib/ballot/RoundTable.svelte'
  import SupportTable from '../lib/ballot/SupportTable.svelte'
  import DistrictSettings from '../lib/ballot/DistrictSettings.svelte'
  import About from '../lib/ballot/About.svelte'

  let copied = $state(false)
  let aboutOpen = $state(false)
  let textOpen = $state(false)
  let districtOpen = $state(false)
  let roundsOpen = $state(false)
  let supportOpen = $state(false)
  let text = $state('')
  let textErrors = $state<string[]>([])

  onMount(() => ballot.init(location.hash))

  const system = $derived(ballot.system)
  const profile = $derived(ballot.profile)
  const result = $derived(ballot.result)
  const order = $derived(displayOrder(profile.candidates, result))
  const round = $derived(Math.min(ballot.round ?? result.rounds.length - 1, result.rounds.length - 1))
  const winnerIds = $derived(new Set(result.winners.map((w) => w.id)))
  const baseIds = $derived(new Set(ballot.baseline.winners.map((w) => w.id)))
  const same = $derived(result.winners.length === ballot.baseline.winners.length && result.winners.every((w) => baseIds.has(w.id)))
  const selected = $derived(profile.candidates.find((c) => c.id === ballot.selectedId) ?? order[0])
  const inList = $derived(PROFILES.some((p) => p.id === profile.id) || REAL_SETS.some((r) => r.id === profile.id))
  const big = $derived(profile.ballots.length > 400)

  const status = $derived.by(() => {
    const from = ballot.forked ? `Changed from ${ballot.base.name}.` : system.blurb
    return `${from} ${ballot.fit.label} in Portland.`
  })

  async function share() {
    const hash = ballot.shareHash()
    history.replaceState(null, '', `#${hash}`)
    try {
      await navigator.clipboard.writeText(`${location.origin}/#${hash}`)
    } catch {
      /* the address bar already holds the link */
    }
    copied = true
    setTimeout(() => (copied = false), 1600)
  }

  function openText() {
    text = ballot.ballotText()
    textErrors = []
    textOpen = true
  }
  function applyText() {
    textErrors = ballot.applyText(text)
    if (!textErrors.length) textOpen = false
  }
  function openDistrict() {
    if (!profile.gen) ballot.setGen({})
    districtOpen = true
  }

  const menu = $derived<MenuItem[]>([
    { label: 'Edit the ballots as text', onselect: openText },
    { label: profile.gen ? 'Change the generated district' : 'Use a generated district', onselect: openDistrict },
    { separator: true },
    { label: 'About Ballot Buffet', onselect: () => (aboutOpen = true) },
    { label: 'Cap Buffet', href: 'https://capbuffet.com/' },
    { label: 'Lottery Lab', href: 'https://lottery.capbuffet.com/' },
  ])
</script>

<svelte:head><title>Ballot Buffet: build a ranked-choice count</title></svelte:head>

<Header brand={BRAND} tabs={TABS} active="count" onshare={share} {copied} items={menu} />

<div class="score" aria-live="polite">
  <p class="big">{list(result.winners.map((w) => ballot.name(w.id)))} {result.winners.length === 1 ? 'wins' : 'win'}</p>
  <p class="detail">
    {#if ballot.isPortland}Portland’s 2024 count, {ballot.seats} {ballot.seats === 1 ? 'seat' : 'seats'}.
    {:else if same}The same winners as Portland’s current count on these ballots.
    {:else}Portland’s current count elects {list(ballot.baseline.winners.map((w) => ballot.name(w.id)))} on these ballots.{/if}
  </p>
</div>

<main class="wrap">
  <section class="ctx" aria-labelledby="ctx-h">
    <h1 id="ctx-h">{system.name}</h1>
    <div class="pickers">
      <div>
        <label class="label" for="pick-sys">Start from</label>
        <select id="pick-sys" class="select" value={system.id} onchange={(e) => { const s = SYSTEM_GROUPS.flatMap((g) => g.systems).find((x) => x.id === e.currentTarget.value); if (s) ballot.loadSystem(s) }}>
          {#each SYSTEM_GROUPS as g (g.label)}
            <optgroup label={g.label}>
              {#each g.systems as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
            </optgroup>
          {/each}
        </select>
      </div>
      <div>
        <label class="label" for="pick-ballots">Count these ballots</label>
        <select id="pick-ballots" class="select" value={profile.id} disabled={ballot.loading !== null} onchange={(e) => ballot.chooseBallots(e.currentTarget.value)}>
          {#if !inList}<option value={profile.id}>{profile.name}</option>{/if}
          <optgroup label="Portland 2024, real ballots">
            {#each REAL_SETS as r (r.id)}<option value={r.id}>{r.name}</option>{/each}
          </optgroup>
          <optgroup label="Test sets">
            {#each PROFILES as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
          </optgroup>
        </select>
      </div>
      <div>
        <p class="label" id="seats-l">Seats to fill</p>
        <div class="stepper" role="group" aria-labelledby="seats-l">
          <button type="button" class="btn" aria-label="Fewer seats" disabled={ballot.seats <= 1} onclick={() => ballot.setSeats(ballot.seats - 1)}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
          </button>
          <span class="num seats" aria-live="polite">{ballot.seats}</span>
          <button type="button" class="btn" aria-label="More seats" disabled={ballot.seats >= 9} onclick={() => ballot.setSeats(ballot.seats + 1)}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
          </button>
        </div>
      </div>
    </div>
    <p class="status">
      {#if ballot.loading}Loading the ballots…{:else}{status} {profile.blurb}{/if}
    </p>
    {#if ballot.loadError}<p class="err">{ballot.loadError}</p>{/if}
    {#if ballot.forked}<button type="button" class="btn" onclick={() => ballot.reset()}>Reset to {ballot.base.name}</button>{/if}
  </section>

  <section class="stage" aria-labelledby="stage-h">
    <h2 id="stage-h">The count, round by round</h2>
    <p class="hint">Step through the rounds to watch votes move. Select a candidate to see how their count went.</p>
    <RoundChart {result} {order} {round} selected={selected?.id ?? null} showThreshold={system.method !== 'mcpc'} onround={(i) => (ballot.round = i)} onselect={(id) => (ballot.selectedId = id)} />
    <div class="more">
      <button type="button" class="btn btn--link" aria-expanded={roundsOpen} onclick={() => (roundsOpen = !roundsOpen)}>{roundsOpen ? 'Hide the rounds table' : 'See every round as a table'}</button>
      <button type="button" class="btn btn--link" aria-expanded={supportOpen} onclick={() => (supportOpen = !supportOpen)}>{supportOpen ? 'Hide the support table' : 'See each candidate’s support'}</button>
    </div>
    {#if roundsOpen}<RoundTable {result} {order} />{/if}
    {#if supportOpen}<SupportTable support={ballot.metrics.support} winners={winnerIds} name={(id) => ballot.name(id)} />{/if}
  </section>

  <div class="cols">
    <section class="rules" aria-labelledby="rules-h">
      <h2 id="rules-h">Rules</h2>
      <p class="hint">Change a choice, or drag a number, to change the count.</p>
      <Rules />
    </section>

    <aside class="side">
      {#if selected}
        <CandidatePanel cand={selected} {result} support={ballot.metrics.support.find((s) => s.id === selected.id)} />
      {/if}
      <Measures />
    </aside>
  </div>
</main>

<Sheet bind:open={textOpen} title="Edit the ballots as text">
  {#if big}<p class="help top">This set has {profile.ballots.length.toLocaleString('en-US')} different rankings. The smaller sets are easier to edit by hand.</p>{/if}
  <label class="label" for="bt">Ballots</label>
  <textarea id="bt" class="input ta" spellcheck="false" bind:value={text} rows="12"></textarea>
  <p class="help">Write one line for each group of identical ballots, like <code>26: A &gt; B &gt; C</code>. To put a candidate in a camp, add a line like <code>A [Camp name]</code>.</p>
  {#each textErrors as e (e)}<p class="err">{e}</p>{/each}
  <button type="button" class="btn btn--primary go" onclick={applyText}>Count these ballots</button>
</Sheet>

<Sheet bind:open={districtOpen} title="Generated district" side>
  {#if profile.gen}<DistrictSettings gen={profile.gen} onchange={(p) => ballot.setGen(p)} />{/if}
</Sheet>

<Sheet bind:open={aboutOpen} title="About Ballot Buffet">
  <About />
</Sheet>

<style>
  .wrap { max-width: 1280px; margin: 0 auto; padding: 24px clamp(16px, 3vw, 32px) 64px; }
  .score { position: sticky; top: 0; z-index: 10; padding: 14px clamp(16px, 3vw, 32px); background: var(--score-bg); color: var(--score-ink); }
  .big { margin: 0; font-size: var(--t-lg); line-height: 1.25; font-weight: 600; }
  .detail { margin: 4px 0 0; font-size: var(--t-sm); opacity: 0.92; }
  .ctx h1 { margin: 0 0 12px; font-size: var(--t-xl); line-height: 1.2; }
  .pickers { display: grid; grid-template-columns: repeat(2, minmax(0, 320px)) auto; gap: 12px 16px; justify-content: start; }
  .stepper { display: flex; align-items: center; gap: 4px; }
  .stepper .btn { width: var(--target); padding: 0; }
  .stepper .btn:disabled { color: var(--control); cursor: default; }
  .seats { min-width: 2.5em; text-align: center; font-weight: 600; }
  .status { margin: 10px 0 8px; font-size: var(--t-sm); color: var(--muted); max-width: 70em; }
  .err { color: var(--cap); font-size: var(--t-sm); margin: 8px 0; }
  .stage { margin-top: 32px; }
  h2 { margin: 0; font-size: var(--t-lg); line-height: 1.25; }
  .hint { margin: 4px 0 12px; font-size: var(--t-sm); color: var(--muted); }
  .more { display: flex; flex-wrap: wrap; gap: 0 24px; margin: 8px 0; }
  .cols { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 40px; margin-top: 40px; align-items: start; }
  .side { display: grid; gap: 32px; }
  .ta { min-height: 220px; padding: 10px 12px; font-family: ui-monospace, monospace; font-size: var(--t-sm); }
  .top { margin: 0 0 12px; }
  .go { margin-top: 12px; }
  code { font-family: ui-monospace, monospace; font-size: 0.95em; }
  @media (max-width: 860px) {
    .cols { grid-template-columns: minmax(0, 1fr); }
    .pickers { grid-template-columns: minmax(0, 1fr); }
  }
</style>
