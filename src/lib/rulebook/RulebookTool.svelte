<!--
  Expansion draft and Cup format share this screen: pick a starting model and a
  league, shape the rules, and read the result as a rulebook. Neither tool plays
  games or makes picks; the rules are the output.
-->
<script lang="ts" generics="M extends BaseModel">
  import { onMount } from 'svelte'
  import type { BaseModel, RulebookAdapter } from './types'
  import type { MenuItem } from '../ds/types'
  import { LEAGUES, LEAGUE_GROUPS, loadLeague, type LoadedLeague } from '../data/leagues'
  import { andList, count, countStart, sentenceCase } from '../format'
  import Header from '../ds/Header.svelte'
  import { BRAND, TABS } from '../site'
  import Sheet from '../ds/Sheet.svelte'
  import Switch from '../ds/Switch.svelte'
  import Scrub from '../ds/Scrub.svelte'
  import Toast from '../ds/Toast.svelte'
  import ParamForm from '../forms/ParamForm.svelte'
  import RulePicker from '../ds/RulePicker.svelte'

  let { adapter }: { adapter: RulebookAdapter<M> } = $props()

  let model = $state.raw<M | null>(null)
  let preset = $state('')
  let forked = $state(false)
  let league = $state.raw<LoadedLeague | null>(null)
  let compareId = $state('')
  let open = $state<Record<string, boolean>>({})
  let removed = $state.raw<{ inst: M['modules'][number]; index: number } | null>(null)
  let copied = $state(false)
  let addOpen = $state(false)
  let importOpen = $state(false)
  let presetsOpen = $state(false)
  let importText = $state('')
  let importError = $state('')
  let loadError = $state('')

  const newTeams = $derived(((model as { newTeams?: unknown }).newTeams as string[] | undefined) ?? [])
  const teams = $derived(league?.league.teams.length ?? 30)
  const summary = $derived(model ? adapter.summarize(model, teams) : null)
  const other = $derived(compareId ? adapter.presets.find((p) => p.id === compareId) ?? null : null)
  const otherSummary = $derived(other ? adapter.summarize(other, teams) : null)
  const access = $derived(model && adapter.access ? adapter.access(model) : null)
  const defs = $derived(Object.fromEntries(adapter.catalog.map((d) => [d.kind, d])))
  const groups = $derived(
    adapter.categoryOrder.map((c) => ({
      label: adapter.categoryLabel[c] ?? c,
      items: adapter.catalog.filter((d) => d.category === c).map((d) => ({ kind: d.kind, name: sentenceCase(d.label), blurb: d.blurb })),
    })),
  )

  /** Chips show the starting points written for this league, the one in use, and the blank one. */
  const chipPresets = $derived(
    adapter.presets.filter((p) => p.id === preset || (league && adapter.presetLeague(p.id) === league.meta.id) || adapter.presetLeague(p.id) === null),
  )

  async function choosePreset(id: string) {
    const p = adapter.presets.find((x) => x.id === id) ?? adapter.presets.find((x) => x.id === adapter.defaultId)!
    model = structuredClone(p)
    preset = p.id
    forked = false
    removed = null
    const l = adapter.presetLeague(p.id)
    if (l && l !== league?.meta.id) league = await loadLeague(l)
  }

  onMount(async () => {
    try {
      const m = new RegExp(`(?:^|[#&])${adapter.hashKey}=([^&]+)`).exec(location.hash)?.[1]
      const l = /(?:^|[#&])l=([^&]+)/.exec(location.hash)?.[1]
      league = await loadLeague(l ?? 'nba')
      const shared = m ? adapter.decode(m) : null
      if (shared) {
        model = shared
        forked = true
      } else await choosePreset(adapter.defaultId)
    } catch (e) {
      loadError = e instanceof Error ? e.message : String(e)
    }
  })

  function mutate(fn: (m: M) => void) {
    if (!model) return
    const next = structuredClone(model)
    fn(next)
    model = next
    forked = true
  }
  const update = (id: string, key: string, v: unknown) =>
    mutate((m) => {
      const r = m.modules.find((x) => x.id === id)
      if (r) r.params = { ...r.params, [key]: v }
    })
  const toggle = (id: string) =>
    mutate((m) => {
      const r = m.modules.find((x) => x.id === id)
      if (r) r.enabled = !r.enabled
    })
  const moveRule = (id: string, d: -1 | 1) =>
    mutate((m) => {
      const i = m.modules.findIndex((x) => x.id === id)
      const j = i + d
      if (i < 0 || j < 0 || j >= m.modules.length) return
      ;[m.modules[i], m.modules[j]] = [m.modules[j]!, m.modules[i]!]
    })
  function remove(id: string) {
    if (!model) return
    const index = model.modules.findIndex((x) => x.id === id)
    if (index < 0) return
    removed = { inst: structuredClone(model.modules[index]!), index }
    mutate((m) => void m.modules.splice(index, 1))
  }
  function undo() {
    const r = removed
    if (!r) return
    mutate((m) => void m.modules.splice(Math.min(r.index, m.modules.length), 0, r.inst))
    removed = null
  }
  function add(kind: string) {
    mutate((m) => {
      const inst = adapter.makeInstance(kind, String(Date.now() % 100000))
      if (inst) m.modules.push(inst)
    })
  }

  async function share() {
    if (!model || !league) return
    const frag = `${adapter.hashKey}=${adapter.encode(model)}&l=${league.meta.id}`
    history.replaceState(null, '', `#${frag}`)
    try {
      await navigator.clipboard.writeText(`${location.origin}${location.pathname}#${frag}`)
    } catch {
      /* the address bar already holds the link */
    }
    copied = true
    setTimeout(() => (copied = false), 1600)
  }
  function save() {
    if (!model) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([adapter.serialize(model)], { type: 'application/json' }))
    a.download = `${model.id || adapter.tab}.caponomics.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  function doImport() {
    try {
      model = adapter.deserialize(JSON.parse(importText))
      forked = true
      importOpen = false
      importText = ''
      importError = ''
    } catch {
      importError = `That text isn’t a saved ${adapter.noun}. Check that you copied all of it.`
    }
  }

  const menu: MenuItem[] = [
    { label: 'Save as a file', onselect: save },
    { label: 'Open a saved file', onselect: () => (importOpen = true) },
    { separator: true },
    { label: 'Lottery Lab', href: 'https://lottery.capbuffet.com/' },
    { label: 'Ballot Buffet', href: 'https://ballot.capbuffet.com/' },
  ]
</script>

<Header brand={BRAND} tabs={TABS} active={adapter.tab} onshare={share} {copied} items={menu} />

{#if loadError}
  <main class="wrap">
    <p class="err">Cap Buffet couldn’t load its data: {loadError}. Reload the page to try again.</p>
    <button type="button" class="btn" onclick={() => location.reload()}>Reload</button>
  </main>
{:else if !model || !summary || !league}
  <main class="wrap"><p class="muted">Loading…</p></main>
{:else}
  {#if summary.stats.length}
    <div class="score">
      <dl class="score-in">
        {#each summary.stats as s (s.label)}
          <div><dt>{s.label}</dt><dd class="fig">{s.value}</dd></div>
        {/each}
      </dl>
    </div>
  {/if}

  <main class="wrap">
    <section aria-labelledby="ctx-h">
      <h1 id="ctx-h">{model.name}</h1>
      <div class="pickers">
        <div class="sysrow">
          <p class="label" id="rb-preset-l">Starting point</p>
          <div class="chips" role="group" aria-labelledby="rb-preset-l">
            {#if !adapter.presets.some((p) => p.id === preset)}<button type="button" class="chip" aria-pressed="true">A shared {adapter.noun}</button>{/if}
            {#each chipPresets as p (p.id)}
              <button type="button" class="chip" aria-pressed={preset === p.id} onclick={() => choosePreset(p.id)}>{p.name}</button>
            {/each}
            <button type="button" class="chip chip--more" onclick={() => (presetsOpen = true)}>All starting points</button>
          </div>
        </div>
        <div>
          <label class="label" for="rb-league">League</label>
          <select id="rb-league" class="select" value={league.meta.id} onchange={async (e) => (league = await loadLeague(e.currentTarget.value))}>
            {#each LEAGUE_GROUPS as g (g)}
              <optgroup label={g}>{#each LEAGUES.filter((l) => l.group === g) as l (l.id)}<option value={l.id}>{l.label}</option>{/each}</optgroup>
            {/each}
          </select>
        </div>
      </div>
      {#if adapter.tab === 'expansion' && typeof model.teamsAdded === 'number'}
        <p class="lead">
          The {league.meta.label}’s {teams} existing teams add
          <Scrub value={model.teamsAdded} kind="number" label="New teams" min={1} max={8} onchange={(v) => mutate((m) => void (m.teamsAdded = v))} />
          {model.teamsAdded === 1 ? 'new team' : 'new teams'}{#if newTeams.length && newTeams.length === model.teamsAdded}: {andList(newTeams)}{/if}.
        </p>
      {:else}
        <p class="muted small">Totals use the {league.meta.label}’s {teams} teams.{forked ? ' You’ve changed this from the version you loaded.' : ''}</p>
      {/if}
    </section>

    <div class="cols">
      <section aria-labelledby="rules-h">
        <h2 id="rules-h">Rules</h2>
        <p class="muted small">{countStart(model.modules.length)} {model.modules.length === 1 ? 'rule' : 'rules'}, {count(model.modules.filter((m) => m.enabled).length)} on.</p>
        <ul class="list">
          {#each model.modules as rule, i (rule.id)}
            {@const def = defs[rule.kind]}
            {@const lines = rule.enabled ? adapter.describe(rule, model, teams) : []}
            <li class="rule" class:off={!rule.enabled}>
              <div class="top">
                <Switch checked={rule.enabled} label={`${sentenceCase(def?.label ?? rule.kind)} rule`} onchange={() => toggle(rule.id)} />
                <h3>{sentenceCase(def?.label ?? rule.kind)}</h3>
              </div>
              <!-- The rulebook holds the full text; each row keeps to its first line. -->
              <p class="sent">{lines[0] ?? def?.blurb}</p>
              <div class="tools">
                <button type="button" class="btn btn--link" aria-expanded={!!open[rule.id]} onclick={() => (open = { ...open, [rule.id]: !open[rule.id] })}>{open[rule.id] ? 'Hide settings' : 'Settings'}</button>
                {#if open[rule.id]}
                  <button type="button" class="btn btn--link" disabled={i === 0} onclick={() => moveRule(rule.id, -1)}>Move up</button>
                  <button type="button" class="btn btn--link" disabled={i === model.modules.length - 1} onclick={() => moveRule(rule.id, 1)}>Move down</button>
                  <button type="button" class="btn btn--link btn--danger" onclick={() => remove(rule.id)}>Remove</button>
                {/if}
              </div>
              {#if open[rule.id] && def}
                <div class="more"><ParamForm schema={def.paramSchema} params={rule.params} currency={model.currency ?? 'USD'} idPrefix={rule.id} onchange={(k, v) => update(rule.id, k, v)} /></div>
              {/if}
            </li>
          {:else}
            <li class="muted">No rules yet. Add one to start the rulebook.</li>
          {/each}
        </ul>
        <button type="button" class="btn btn--outline" onclick={() => (addOpen = true)}>Add a rule</button>
      </section>

      <section class="book" aria-labelledby="book-h">
        <h2 id="book-h">Rulebook</h2>
        <p class="muted small">Your rules, written out. This describes the {adapter.noun}; it doesn’t simulate it.</p>
        {#each summary.sections as sec (sec.category)}
          <h3>{sec.title}</h3>
          <ul>{#each sec.lines as line, i (i)}<li>{line}</li>{/each}</ul>
        {:else}
          <p class="muted">The rules you add appear here as a rulebook.</p>
        {/each}

        {#if access}
          <h3>Access list</h3>
          <!-- svelte-ignore a11y_no_noninteractive_tabindex: a scrolling table region must take focus so keyboard users can scroll it -->
          <div class="tw" role="region" aria-label="Access list" tabindex="0">
            <table>
              <thead><tr><th scope="col">Rank</th><th scope="col">Association</th><th scope="col" class="r">Coefficient</th><th scope="col" class="r">Top</th><th scope="col" class="r">Second</th><th scope="col" class="r">Third</th></tr></thead>
              <tbody>
                {#each access as a (a.name)}
                  <tr><td class="num">{a.rank}</td><th scope="row">{a.name}</th><td class="r num">{a.coefficient.toFixed(1)}</td><td class="r num">{a.top || ''}</td><td class="r num">{a.second || ''}</td><td class="r num">{a.third || ''}</td></tr>
                {/each}
              </tbody>
            </table>
          </div>
        {/if}

        <div class="cmp">
          <label class="label" for="rb-cmp">Compare with</label>
          <select id="rb-cmp" class="select" bind:value={compareId}>
            <option value="">No comparison</option>
            {#each adapter.presets.filter((p) => p.modules.length) as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
          </select>
        </div>
        {#if other && otherSummary}
          <div class="other">
            <h3 class="oh">{other.name}</h3>
            {#if otherSummary.stats.length}
              <dl class="ostats">{#each otherSummary.stats as s (s.label)}<div><dt>{s.label}</dt><dd class="num">{s.value}</dd></div>{/each}</dl>
            {/if}
            {#each otherSummary.sections as sec (sec.category)}
              <h4>{sec.title}</h4>
              <ul>{#each sec.lines as line, i (i)}<li>{line}</li>{/each}</ul>
            {/each}
          </div>
        {/if}
      </section>
    </div>
  </main>

  <RulePicker bind:open={addOpen} {groups} onadd={add} />
{/if}

{#if removed}
  <Toast message="Rule removed." action="Undo" onaction={undo} ondismiss={() => (removed = null)} />
{/if}

<Sheet bind:open={presetsOpen} title="All starting points">
  <ul class="plain">
    {#each adapter.presets as p (p.id)}
      <li><button type="button" class="pick" aria-pressed={preset === p.id} onclick={() => { choosePreset(p.id); presetsOpen = false }}>{p.name}</button></li>
    {/each}
  </ul>
</Sheet>

<Sheet bind:open={importOpen} title="Open a saved file">
  <label class="label" for="rb-imp">Paste the contents of a saved {adapter.noun} file</label>
  <textarea id="rb-imp" class="input ta" bind:value={importText} rows="8"></textarea>
  {#if importError}<p class="err">{importError}</p>{/if}
  <button type="button" class="btn btn--primary" onclick={doImport}>Open this {adapter.noun}</button>
</Sheet>

<style>
  .wrap { max-width: 1280px; margin: 0 auto; padding: 24px clamp(16px, 3vw, 32px) 64px; }
  .muted { color: var(--muted); }
  .small { font-size: var(--t-sm); }
  .err { color: var(--cap); }
  .score { position: sticky; top: 0; z-index: 10; background: var(--surface); border-bottom: 1px solid var(--line); }
  .score-in { max-width: 1280px; margin: 0 auto; padding: 10px clamp(16px, 3vw, 32px); display: flex; flex-wrap: wrap; gap: 4px 24px; font-size: var(--t-sm); }
  .score-in div { display: flex; gap: 6px; }
  .score-in dt { color: var(--muted); }
  .score-in dt::after { content: ':'; }
  .score-in dd { margin: 0; font-weight: 600; font-variant-numeric: tabular-nums; }
  .sysrow { grid-column: 1 / -1; }
  .plain { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  .pick { display: block; width: 100%; padding: 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); font: inherit; text-align: left; cursor: pointer; }
  .pick[aria-pressed='true'] { border-color: var(--ink); box-shadow: inset 0 0 0 1px var(--ink); font-weight: 600; }
  h1 { margin: 0 0 12px; font-size: var(--t-xl); line-height: 1.2; }
  h2 { margin: 0; font-size: var(--t-lg); }
  .pickers { display: grid; grid-template-columns: repeat(2, minmax(0, 320px)); gap: 12px 16px; }
  .lead { margin: 14px 0 0; font-size: var(--t-ml); }
  .cols { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 40px; margin-top: 36px; align-items: start; }
  .list { list-style: none; margin: 8px 0 12px; padding: 0; }
  .rule { padding: 14px 0 10px; border-top: 1px solid var(--line); }
  .rule:first-child { border-top: 0; }
  .top { display: flex; align-items: center; gap: 12px; }
  h3 { margin: 0; font-size: var(--t-md); font-weight: 600; }
  .sent { margin: 4px 0 0; font-size: 1.0625rem; line-height: 1.5; }
  .off .sent { color: var(--muted); }
  .tools { display: flex; flex-wrap: wrap; gap: 4px 20px; }
  .tools .btn--link { min-height: 36px; font-size: var(--t-sm); }
  .tools .btn--link:disabled { color: var(--control); }
  .more { margin-top: 10px; padding: 16px; border-radius: 6px; background: var(--surface); }
  .book { padding: 20px 22px; border-radius: 8px; background: var(--surface); }
  .book h3 { margin: 18px 0 4px; }
  .book ul { margin: 0; padding-left: 18px; display: grid; gap: 4px; }
  .cmp { margin-top: 24px; max-width: 360px; }
  .other { margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--line); }
  .oh { font-size: var(--t-lg) !important; }
  .other h4 { margin: 14px 0 4px; font-size: var(--t-sm); }
  .ostats { display: flex; flex-wrap: wrap; gap: 8px 24px; margin: 8px 0; }
  .ostats dt { font-size: var(--t-xs); color: var(--muted); }
  .ostats dd { margin: 0; font-weight: 600; }
  .tw { overflow-x: auto; }
  table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: var(--t-sm); }
  th, td { padding: 8px 10px; border-bottom: 1px solid var(--line); text-align: left; font-weight: 400; }
  thead th { font-weight: 600; }
  .r { text-align: right; }
  .ta { min-height: 160px; padding: 10px 12px; font-family: ui-monospace, monospace; font-size: var(--t-sm); }
  @media (max-width: 860px) { .cols { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 560px) {
    .pickers { grid-template-columns: minmax(0, 1fr); }
    .score { position: static; }
  }
</style>
