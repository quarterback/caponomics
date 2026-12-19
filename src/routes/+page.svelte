<script lang="ts">
  import { onMount } from 'svelte'
  import { goto } from '$app/navigation'
  import { CURRENCY_LIST, type Currency } from '../engine/format'
  import { serializeRuleset } from '../engine/serialize'
  import { cap } from '../lib/state/cap.svelte'
  import { LEAGUES, LEAGUE_GROUPS } from '../lib/data/leagues'
  import { SYSTEMS, STATUS_LABEL } from '../lib/data/systems'
  import { REMIXES } from '../lib/data/remixes'
  import { computeLines, chartRange, type ChartLine } from '../lib/cap/lines'
  import { ruleTitle } from '../lib/cap/sentences'
  import { apDate, count, countStart, moneyWords } from '../lib/format'
  import Header from '../lib/ds/Header.svelte'
  import { BRAND, TABS } from '../lib/site'
  import Sheet from '../lib/ds/Sheet.svelte'
  import Toast from '../lib/ds/Toast.svelte'
  import RuleItem from '../lib/cap/RuleItem.svelte'
  import AddRule from '../lib/cap/AddRule.svelte'
  import Stage from '../lib/cap/Stage.svelte'
  import TeamPanel from '../lib/cap/TeamPanel.svelte'
  import TeamTable from '../lib/cap/TeamTable.svelte'
  import type { StageTeam } from '../lib/cap/types'
  import type { MenuItem } from '../lib/ds/types'
  import TeamTile from '../lib/ds/TeamTile.svelte'
  import { loadIdentity, type Identity } from '../lib/ds/identity'

  let copied = $state(false)
  let addOpen = $state(false)
  let importOpen = $state(false)
  let importText = $state('')
  let importError = $state('')
  let remixOpen = $state(false)
  let currencyOpen = $state(false)
  let aboutOpen = $state(false)
  let tableOpen = $state(false)
  let systemsOpen = $state(false)
  let identity = $state<Identity | null>(null)

  onMount(() => {
    const h = location.hash
    // Old links shared expansion models (#x=) and cup formats (#c=) from this page.
    if (/(?:^|[#&])x=/.test(h)) return void goto('/expansion' + h, { replaceState: true })
    if (/(?:^|[#&])c=/.test(h)) return void goto('/cup' + h, { replaceState: true })
    cap.init(h)
    loadIdentity().then((i) => (identity = i))
  })

  const leagueId = $derived(cap.loaded?.meta.id ?? '')
  const teamLook = (team: string) => ({ color: identity?.color(leagueId, team) ?? null, logo: identity?.logo(leagueId, team) ?? null })

  const ruleset = $derived(cap.ruleset)
  const summary = $derived(cap.summary)
  const loaded = $derived(cap.loaded)
  const currency = $derived(cap.currency)
  const capValue = $derived(summary?.teams.find((t) => t.capValue !== null)?.capValue ?? null)
  const lines = $derived(ruleset ? computeLines(ruleset, capValue) : [])
  const range = $derived(summary ? chartRange([...summary.teams.map((t) => t.payroll), ...lines.map((l) => l.value)]) : { min: 0, max: 1, ticks: [] })
  const rulesById = $derived(Object.fromEntries((ruleset?.modules ?? []).map((m) => [m.kind, ruleTitle(m)])))

  const stageTeams = $derived<StageTeam[]>(
    (summary?.teams ?? []).map((t) => {
      const errs = t.report.reasons.filter((r) => r.severity === 'error')
      const worst = errs.length ? (errs.every((r) => r.module === 'salaryFloor') ? 'floor' : 'cap') : null
      return {
        id: t.teamId,
        name: t.teamName,
        payroll: t.payroll,
        legal: t.legal,
        worst,
        status: t.legal ? 'inside the rules' : `breaks ${errs.map((r) => rulesById[r.module] ?? r.module).join(' and ')}`.toLowerCase(),
        ...teamLook(t.teamId),
      }
    }),
  )

  /** Scoreboard detail: how many teams break each rule. */
  const PHRASE: Record<string, string> = {
    hardCap: 'over the hard cap',
    salaryFloor: 'under the floor',
    maxContract: 'pay a player above the max',
    rosterLimits: 'outside roster limits',
    minimumSalary: 'pay below the minimum',
    positionCap: 'over a position limit',
  }

  const ceilingLine = $derived(lines.filter((l) => l.kind === 'ceiling').sort((a, b) => a.value - b.value)[0] ?? null)
  const floorLine = $derived(lines.filter((l) => l.kind === 'floor').sort((a, b) => b.value - a.value)[0] ?? null)
  const taxLineValue = $derived(lines.filter((l) => l.kind === 'tax').sort((a, b) => a.value - b.value)[0]?.value ?? null)

  /** Verdict strips: the teams breaking each rule, shown as their tiles. */
  const groups = $derived.by(() => {
    if (!summary) return []
    const byKind = new Map<string, string[]>()
    for (const t of summary.teams)
      for (const k of new Set(t.report.reasons.filter((r) => r.severity === 'error').map((r) => r.module))) byKind.set(k, [...(byKind.get(k) ?? []), t.teamId])
    const order = (k: string) => (k === 'hardCap' ? 0 : k === 'salaryFloor' ? 1 : 2)
    return [...byKind]
      .sort((a, b) => order(a[0]) - order(b[0]))
      .map(([k, ids]) => {
        const n = ids.length
        const label =
          k === 'hardCap' && ceilingLine
            ? `${n} over the ${moneyWords(ceilingLine.value, currency)} cap`
            : k === 'salaryFloor' && floorLine
              ? `${n} under the ${moneyWords(floorLine.value, currency)} floor`
              : `${n} ${PHRASE[k] ?? `break the ${(rulesById[k] ?? k).toLowerCase()} rule`}`
        const teams = ids.map((id) => summary.teams.find((t) => t.teamId === id)!).sort((a, b) => b.payroll - a.payroll)
        return { kind: k, label, teams }
      })
  })
  const taxText = $derived(summary && summary.inTaxCount ? `${summary.inTaxCount} pay ${moneyWords(summary.totalTax, currency)} in tax.` : '')

  /** Starting points shown as chips: the systems for this league, then a way to see them all. */
  const chipSystems = $derived(SYSTEMS.filter((s) => s.league === leagueId || s.id === cap.system?.meta.id || s.league === null))

  const selectedRow = $derived(summary?.teams.find((t) => t.teamId === cap.selectedTeamId) ?? summary?.teams[0])
  const players = $derived(
    Object.values(loaded?.league.players ?? {})
      .filter((p) => !p.name.startsWith('Reserve'))
      .map((p) => ({ value: p.id, label: p.name })),
  )
  const target = $derived(Math.max(1, Math.round((summary?.teamCount ?? 30) / 6)))
  const done = $derived(!!summary && summary.illegalCount <= target)

  const systemStatus = $derived.by(() => {
    const s = cap.system
    if (!s) return ''
    if (cap.forked) return `Changed from ${s.meta.label}.`
    const eff = s.effectiveYears.length && loaded && !s.effectiveYears.includes(loaded.league.seasonYears[0]!) ? ` Would take effect in ${s.effectiveYears[0]}; tested here on ${loaded.doc.season} payrolls.` : ''
    return `${STATUS_LABEL[s.meta.status]}.${eff}`
  })
  const dataLine = $derived.by(() => {
    if (!loaded) return ''
    const src = loaded.doc.sources[0]
    const when = apDate(loaded.doc.asOf)
    if (loaded.dataStatus === 'estimated')
      return `Payrolls for ${loaded.meta.label} aren’t sourced yet. Every team is shown at the league minimum salary times a full roster, so the chart shows how the rules work on placeholder payrolls.`
    const firm = loaded.dataStatus === 'verified' ? '' : ' Some figures are carried forward from an earlier season.'
    return `${loaded.meta.label} payrolls${src ? ` from ${src.label.replace(/\s*\(.*\)$/, '')}` : ''}${when ? `, as of ${when}` : ''}.${firm}`
  })

  function onLine(line: ChartLine, value: number) {
    if (line.paramKey) cap.updateParam(line.instanceId, line.paramKey, Math.round(value))
  }

  async function share() {
    const url = `${location.origin}/#${cap.shareHash()}`
    history.replaceState(null, '', `#${cap.shareHash()}`)
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      /* the address bar already holds the link */
    }
    copied = true
    setTimeout(() => (copied = false), 1600)
  }

  function save() {
    if (!ruleset) return
    const blob = new Blob([serializeRuleset(ruleset)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${ruleset.id || 'cap-system'}.caponomics.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  function doImport() {
    try {
      cap.loadRulesetObject(JSON.parse(importText))
      importOpen = false
      importText = ''
      importError = ''
    } catch {
      importError = 'That text isn’t a saved cap system. Check that you copied all of it.'
    }
  }

  const menu = $derived<MenuItem[]>([
    { label: 'Save as a file', onselect: save },
    { label: 'Open a saved file', onselect: () => (importOpen = true) },
    { label: 'Try a remix', onselect: () => (remixOpen = true) },
    { label: 'Change currency', onselect: () => (currencyOpen = true) },
    { separator: true },
    { label: 'About Cap Buffet', onselect: () => (aboutOpen = true) },
    { label: 'Lottery Lab', href: 'https://lottery.capbuffet.com/' },
    { label: 'Ballot Buffet', href: 'https://ballot.capbuffet.com/' },
  ])
</script>

<svelte:head><title>Cap Buffet: build a salary cap system</title></svelte:head>

<Header brand={BRAND} tabs={TABS} active="cap" onshare={share} {copied} items={menu} />

{#if cap.error}
  <main class="wrap">
    <p class="err">Cap Buffet couldn’t load its data: {cap.error}. Reload the page to try again.</p>
    <button type="button" class="btn" onclick={() => location.reload()}>Reload</button>
  </main>
{:else if cap.loading || !ruleset || !summary || !loaded}
  <main class="wrap"><p class="loading">Loading the league…</p></main>
{:else}
  <div class="score verdict" class:done aria-live="polite">
    <p class="big"><span class="verdict-num">{summary.illegalCount}</span> <span>of {summary.teamCount} teams break the rules</span></p>
  </div>
  {#if groups.length || taxText}
    <div class="strips verdict" class:done>
      {#each groups as g (g.kind)}
        <div class="group">
          <p class="glabel">{g.label}</p>
          <ul class="strip">
            {#each g.teams as t (t.teamId)}
              {@const look = teamLook(t.teamId)}
              <li>
                <button type="button" class="stile" aria-label="{t.teamName}, {moneyWords(t.payroll, currency)}" aria-pressed={t.teamId === cap.selectedTeamId} onclick={() => (cap.selectedTeamId = t.teamId)}>
                  <TeamTile code={t.teamId} color={look.color} logo={look.logo} />
                </button>
              </li>
            {/each}
          </ul>
        </div>
      {/each}
      {#if taxText}<p class="glabel tax">{taxText}</p>{/if}
    </div>
  {/if}

  <main class="wrap">
    <section class="ctx" aria-labelledby="ctx-h">
      <h1 id="ctx-h">{ruleset.name}</h1>
      <div class="pickers">
        <div class="sysrow">
          <p class="label" id="sys-l">Cap system</p>
          <div class="chips" role="group" aria-labelledby="sys-l">
            {#each chipSystems as s (s.id)}
              <button type="button" class="chip" aria-pressed={cap.system?.meta.id === s.id} onclick={() => cap.chooseSystem(s.id)}>{s.label}</button>
            {/each}
            <button type="button" class="chip chip--more" onclick={() => (systemsOpen = true)}>All systems</button>
          </div>
        </div>
        <div>
          <label class="label" for="pick-league">League</label>
          <select id="pick-league" class="select" value={loaded.meta.id} onchange={(e) => cap.chooseLeague(e.currentTarget.value)}>
            {#each LEAGUE_GROUPS as g (g)}
              <optgroup label={g}>
                {#each LEAGUES.filter((l) => l.group === g) as l (l.id)}<option value={l.id}>{l.label}</option>{/each}
              </optgroup>
            {/each}
          </select>
        </div>
      </div>
      <p class="status">{systemStatus} {dataLine}</p>
    </section>

    <section class="stage" aria-labelledby="stage-h">
      <h2 id="stage-h">Every team, by payroll</h2>
      <p class="hint">Select a team to see where it stands. Drag a line, or drag a number in a rule, to change it.</p>
      <Stage teams={stageTeams} {lines} {range} {currency} selected={cap.selectedTeamId} onselect={(id) => (cap.selectedTeamId = id)} online={onLine} />
      <button type="button" class="btn btn--link" aria-expanded={tableOpen} onclick={() => (tableOpen = !tableOpen)}>{tableOpen ? 'Hide the table' : `See all ${summary.teamCount} teams as a table`}</button>
      {#if tableOpen}
        <TeamTable
          rows={summary.teams}
          {currency}
          capValue={ceilingLine?.value ?? capValue}
          floorValue={ruleset.modules.some((m) => m.enabled && m.kind === 'salaryFloor') ? (floorLine?.value ?? null) : null}
          taxLine={taxLineValue}
          maxPay={range.max}
          rules={ruleset.modules}
          identity={teamLook}
          selected={cap.selectedTeamId}
          onselect={(id) => (cap.selectedTeamId = id)} />
      {/if}
    </section>

    <div class="cols">
      <section class="rules" aria-labelledby="rules-h">
        <h2 id="rules-h">Rules</h2>
        <p class="hint">{countStart(ruleset.modules.length)} {ruleset.modules.length === 1 ? 'rule' : 'rules'}, {count(ruleset.modules.filter((m) => m.enabled).length)} on.</p>
        <ul class="list">
          {#each ruleset.modules as rule, i (rule.id)}
            <RuleItem
              {rule}
              index={i}
              total={ruleset.modules.length}
              {currency}
              {players}
              onparam={(k, v) => cap.updateParam(rule.id, k, v)}
              ontoggle={() => cap.toggleModule(rule.id)}
              onmove={(d) => cap.moveModule(rule.id, d)}
              onremove={() => cap.removeModule(rule.id)} />
          {/each}
        </ul>
        <button type="button" class="btn btn--outline add" onclick={() => (addOpen = true)}>Add a rule</button>
      </section>

      <aside class="side">
        {#if selectedRow}
          <TeamPanel row={selectedRow} {lines} max={range.max} {currency} players={loaded.league.players} estimated={loaded.estimatedTeams.includes(selectedRow.teamId)} {rulesById} {...teamLook(selectedRow.teamId)} />
        {/if}
        <section class="chal" aria-labelledby="chal-h">
          <h2 id="chal-h">Challenge</h2>
          <p>Get the number of teams breaking the rules down to {count(target)} or fewer.</p>
          <p class="prog" class:ok={done} aria-live="polite">{done ? `Done. ${countStart(summary.illegalCount)} of ${summary.teamCount} teams break the rules.` : `You’re at ${summary.illegalCount}.`}</p>
          {#if cap.forked && cap.system}<button type="button" class="btn" onclick={() => cap.reset()}>Reset to {cap.system.meta.label}</button>{/if}
        </section>
      </aside>
    </div>
  </main>

  <AddRule bind:open={addOpen} onadd={(k) => cap.addModule(k)} />
{/if}

{#if cap.removed}
  <Toast message="Rule removed." action="Undo" onaction={() => cap.undoRemove()} ondismiss={() => (cap.removed = null)} />
{/if}

<Sheet bind:open={importOpen} title="Open a saved file">
  <label class="label" for="imp">Paste the contents of a saved cap system file</label>
  <textarea id="imp" class="input ta" bind:value={importText} rows="8"></textarea>
  {#if importError}<p class="err">{importError}</p>{/if}
  <p class="help">A shared link opens on its own; you don’t need to paste it here.</p>
  <button type="button" class="btn btn--primary" onclick={doImport}>Open this system</button>
</Sheet>

<Sheet bind:open={systemsOpen} title="All systems">
  <ul class="plain">
    {#each SYSTEMS as s (s.id)}
      <li>
        <button type="button" class="pick" aria-pressed={cap.system?.meta.id === s.id} onclick={() => { cap.chooseSystem(s.id); systemsOpen = false }}>
          <strong>{s.label}</strong><span>{STATUS_LABEL[s.status]}</span>
        </button>
      </li>
    {/each}
  </ul>
</Sheet>

<Sheet bind:open={remixOpen} title="Try a remix">
  <ul class="plain">
    {#each REMIXES as r (r.id)}
      <li>
        <button type="button" class="pick" onclick={() => { cap.loadRemix(r); remixOpen = false }}>
          <strong>{r.label}</strong><span>{r.description}</span>
        </button>
      </li>
    {/each}
  </ul>
</Sheet>

<Sheet bind:open={currencyOpen} title="Change currency">
  <label class="label" for="cur">Currency</label>
  <select id="cur" class="select" value={currency} onchange={(e) => cap.setCurrency(e.currentTarget.value as Currency)}>
    {#each CURRENCY_LIST as c (c)}<option value={c}>{c}</option>{/each}
  </select>
  <p class="help">Rule amounts convert at a fixed, illustrative rate.</p>
</Sheet>

<Sheet bind:open={aboutOpen} title="About Cap Buffet">
  <div class="about">
    <p>Cap Buffet builds a salary cap system out of rules and runs it against every team in a league. It shows which teams are over a cap, under a floor or paying tax, and why.</p>
    <p>It reports what a set of rules does and takes no side on whether the rules are good.</p>
    <p>Payrolls come from published sources, named under the league picker with the date they were pulled. Leagues without a sourced payroll yet are marked as estimates.</p>
    <p>Cap hits come straight from the payroll data. Transactions such as trades, signing bonuses and buyouts aren’t modeled yet.</p>
  </div>
</Sheet>

<style>
  .wrap { max-width: 1280px; margin: 0 auto; padding: 24px clamp(16px, 3vw, 32px) 64px; }
  .loading, .err { color: var(--muted); }
  .err { color: var(--cap); }
  .score { position: sticky; top: 0; z-index: 10; padding-block-end: 10px; }
  .score.done, .strips.done { background: var(--ok); }
  .big { margin: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; font-size: var(--t-lg); font-weight: 500; }
  .strips { display: grid; gap: 10px; padding-block: 0 16px; }
  .group { display: grid; gap: 6px; }
  .glabel { margin: 0; font-size: var(--t-sm); font-weight: 600; }
  .strip { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
  .stile { display: inline-flex; padding: 0; border: 0; border-radius: 4px; background: none; cursor: pointer; box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.4); }
  .stile[aria-pressed='true'] { box-shadow: 0 0 0 3px #ffffff; }
  .sysrow { grid-column: 1 / -1; }
  .pick[aria-pressed='true'] { border-color: var(--ink); box-shadow: inset 0 0 0 1px var(--ink); }
  .ctx h1 { margin: 0 0 12px; font-size: var(--t-xl); line-height: 1.2; }
  .pickers { display: grid; grid-template-columns: repeat(2, minmax(0, 320px)); gap: 12px 16px; }
  .status { margin: 10px 0 0; font-size: var(--t-sm); color: var(--muted); max-width: 70em; }
  .stage { margin-top: 32px; }
  h2 { margin: 0; font-size: var(--t-lg); line-height: 1.25; }
  .hint { margin: 4px 0 12px; font-size: var(--t-sm); color: var(--muted); }
  .cols { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 40px; margin-top: 40px; align-items: start; }
  .list { list-style: none; margin: 0; padding: 0; }
  .add { margin-top: 12px; }
  .side { position: sticky; top: 120px; display: grid; gap: 24px; }
  .chal p { margin: 6px 0; }
  .prog { font-weight: 600; color: var(--muted); }
  .prog.ok { color: var(--ok); }
  .ta { min-height: 160px; padding: 10px 12px; font-family: ui-monospace, monospace; font-size: var(--t-sm); }
  .plain { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  .pick { display: grid; gap: 2px; width: 100%; padding: 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); text-align: left; cursor: pointer; }
  .pick span { font-size: var(--t-sm); color: var(--muted); }
  .about p { margin: 0 0 12px; }
  @media (max-width: 860px) {
    .cols { grid-template-columns: minmax(0, 1fr); }
    .side { position: static; order: -1; }
  }
  @media (max-width: 560px) {
    .pickers { grid-template-columns: minmax(0, 1fr); }
    .big { font-size: 1.0625rem; }
  }
</style>
