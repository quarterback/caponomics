<!--
  Every team on one payroll axis. Teams inside the rules sit in the top band;
  teams breaking a rule drop to the bottom band. Rule lines can be dragged when
  the rule uses a fixed figure.
-->
<script lang="ts">
  import type { Currency } from '../../engine/format'
  import { moneyShort, moneyWords } from '../format'
  import type { ChartLine } from './lines'
  import type { StageTeam } from './types'
  import TeamTile from '../ds/TeamTile.svelte'

  type Range = { min: number; max: number; ticks: number[] }

  let {
    teams,
    lines,
    range,
    currency,
    selected,
    onselect,
    online,
  }: {
    teams: StageTeam[]
    lines: ChartLine[]
    range: Range
    currency: Currency
    selected: string
    onselect: (id: string) => void
    online: (line: ChartLine, value: number) => void
  } = $props()

  let width = $state(800)
  let frozen = $state<Range | null>(null)
  let drag: { line: ChartLine; left: number; w: number } | null = null

  const r = $derived(frozen ?? range)
  const x = (v: number) => ((v - r.min) / Math.max(1, r.max - r.min)) * width
  const small = $derived(width < 560)
  // Team tiles: code on team color. Width allows a three-letter code.
  const tokW = $derived(small ? 42 : 50)
  const tokH = $derived(small ? 22 : 30)
  const rowH = $derived(tokH + 10)

  const layout = $derived.by(() => {
    // Handle labels: stack into rows so neighbours never overlap.
    const ends: number[] = []
    const handles = lines.map((l) => {
      const text = `${l.label} ${moneyShort(l.value, currency)}`
      const w = text.length * 7.4 + 22
      const cx = x(l.value)
      const left = Math.min(Math.max(0, cx - w / 2), Math.max(0, width - w))
      let row = ends.findIndex((end) => end < left - 6)
      if (row < 0) {
        row = ends.length
        ends.push(left + w)
      } else ends[row] = left + w
      return { line: l, text, left, w, row, cx }
    })
    const top = Math.max(1, ends.length) * 46 + 10

    const place = (list: StageTeam[]) => {
      const last: number[] = []
      const pos = new Map<string, { px: number; lane: number }>()
      for (const t of [...list].sort((a, b) => a.payroll - b.payroll)) {
        const px = Math.min(Math.max(tokW / 2, x(t.payroll)), width - tokW / 2)
        let lane = last.findIndex((l) => px - l >= tokW + 4)
        if (lane < 0) {
          lane = last.length
          last.push(px)
        } else last[lane] = px
        pos.set(t.id, { px, lane })
      }
      return { pos, lanes: Math.max(1, last.length) }
    }
    const inside = place(teams.filter((t) => t.legal))
    const breaking = place(teams.filter((t) => !t.legal))
    const bandA = top + 26
    const bandB = bandA + inside.lanes * rowH + 40
    const axis = bandB + breaking.lanes * rowH + 10
    const tokens = teams.map((t) => {
      const p = (t.legal ? inside : breaking).pos.get(t.id)!
      return { t, left: p.px, top: (t.legal ? bandA : bandB) + p.lane * rowH }
    })
    return { handles, top, bandA, bandB, axis, height: axis + 30, tokens, anyBreaking: teams.some((t) => !t.legal) }
  })

  const ceiling = $derived(lines.filter((l) => l.kind === 'ceiling').sort((a, b) => a.value - b.value)[0])
  const floor = $derived(lines.filter((l) => l.kind === 'floor').sort((a, b) => b.value - a.value)[0])

  function unit(v: number) {
    return 10 ** Math.max(0, Math.floor(Math.log10(Math.max(v, 1000))) - 3)
  }
  function down(e: PointerEvent, line: ChartLine) {
    if (!line.paramKey) return
    e.preventDefault()
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    const track = el.closest('.track') as HTMLElement
    const rect = track.getBoundingClientRect()
    frozen = range
    drag = { line, left: rect.left, w: rect.width }
  }
  function move(e: PointerEvent) {
    if (!drag || !frozen) return
    const v = frozen.min + ((e.clientX - drag.left) / drag.w) * (frozen.max - frozen.min)
    const u = unit(drag.line.value) * 10
    online(drag.line, Math.max(0, Math.round(v / u) * u))
  }
  function up() {
    drag = null
    frozen = null
  }
  function key(e: KeyboardEvent, line: ChartLine) {
    if (!line.paramKey) return
    const step = unit(line.value) * 10 * (e.shiftKey ? 10 : 1)
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault()
      online(line, line.value + step)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault()
      online(line, Math.max(0, line.value - step))
    }
  }
</script>

<div class="track" bind:clientWidth={width} style:height="{layout.height}px">
  {#if floor}
    <div class="zone zone--floor" aria-hidden="true" style:left="0" style:width="{Math.max(0, x(floor.value))}px" style:top="{layout.top}px" style:bottom="28px"></div>
  {/if}
  {#if ceiling}
    <div class="zone zone--cap" aria-hidden="true" style:left="{x(ceiling.value)}px" style:right="0" style:top="{layout.top}px" style:bottom="28px"></div>
  {/if}

  <p class="band" aria-hidden="true" style:top="{layout.bandA - 24}px">Inside the rules</p>
  <p class="band band--bad" aria-hidden="true" style:top="{layout.bandB - 26}px">{layout.anyBreaking ? 'Breaking the rules' : 'No team breaks the rules'}</p>

  {#each layout.handles as h (h.line.id + h.line.kind)}
    <div class="vline k-{h.line.kind}" aria-hidden="true" style:left="{h.cx}px" style:top="{h.row * 46 + 40}px" style:bottom="28px"></div>
  {/each}

  {#each layout.tokens as { t, left, top } (t.id)}
    <button
      type="button"
      class="tok"
      class:bad={!t.legal}
      class:floor={t.worst === 'floor'}
      class:sel={t.id === selected}
      aria-label="{t.name}, {moneyWords(t.payroll, currency)}, {t.status}"
      aria-pressed={t.id === selected}
      style:left="{left}px"
      style:top="{top}px"
      onclick={() => onselect(t.id)}><TeamTile code={t.id} color={t.color} logo={t.logo} size={small ? 'sm' : 'md'} /></button>
  {/each}

  {#each layout.handles as h (h.line.id + h.line.kind)}
    <button
      type="button"
      class="handle k-{h.line.kind}"
      class:fixed={!h.line.paramKey}
      role="slider"
      aria-label={h.line.label}
      aria-valuenow={Math.round(h.line.value)}
      aria-valuetext={moneyWords(h.line.value, currency)}
      aria-disabled={!h.line.paramKey}
      title={h.line.paramKey ? 'Drag to change' : 'Set as a percent of the cap. Change it in the rule.'}
      style:left="{h.left}px"
      style:top="{h.row * 46 + 4}px"
      style:width="{h.w}px"
      onpointerdown={(e) => down(e, h.line)}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={up}
      onkeydown={(e) => key(e, h.line)}>{h.text}</button>
  {/each}

  <div class="axis" aria-hidden="true"></div>
  {#each r.ticks as v, i (v)}
    {#if width >= 560 || i % 2 === 0}
      <span class="tick" aria-hidden="true" style:left="{x(v)}px" style:transform={i === 0 ? 'none' : i === r.ticks.length - 1 ? 'translateX(-100%)' : 'translateX(-50%)'}>{moneyShort(v, currency)}</span>
    {/if}
  {/each}
</div>

<style>
  .track { position: relative; user-select: none; -webkit-user-select: none; }
  .zone { position: absolute; }
  .zone--floor { background: var(--floor-tint); }
  .zone--cap { background: var(--cap-tint); }
  .band { position: absolute; left: 0; margin: 0; font-size: var(--t-xs); font-weight: 600; color: var(--muted); }
  .band--bad { color: var(--cap); }
  .vline { position: absolute; width: 2px; margin-left: -1px; background: var(--accent); }
  .vline.k-ceiling { background: var(--cap); }
  .vline.k-floor { background: var(--floor); }
  .vline.k-tax, .vline.k-apron { background: var(--tax); }
  .tok {
    position: absolute;
    display: flex; align-items: center; justify-content: center;
    margin: 0; padding: 0 0 4px; border: 0; background: none;
    transform: translateX(-50%);
    cursor: pointer; z-index: 2;
    transition: left 0.2s ease-out, top 0.2s ease-out;
  }
  /* A rule-breaking team carries a bar under its tile in the rule's color, so state
     never rests on position or color alone: the band above it names the state. */
  .tok.bad { box-shadow: inset 0 -3px 0 var(--cap); }
  .tok.bad.floor { box-shadow: inset 0 -3px 0 var(--floor); }
  .tok.sel { outline: 3px solid var(--ink); outline-offset: 2px; z-index: 3; }
  @media (prefers-reduced-motion: reduce) { .tok { transition: none; } }
  .handle {
    position: absolute; height: 40px; padding: 0 10px; border: 0; border-radius: var(--radius);
    background: var(--accent); color: #fff; font-size: var(--t-xs); font-weight: 600; white-space: nowrap;
    cursor: ew-resize; touch-action: none; z-index: 4;
  }
  .handle.k-ceiling { background: var(--cap); }
  .handle.k-floor { background: var(--floor); }
  .handle.k-tax, .handle.k-apron { background: var(--tax); }
  .handle.fixed { cursor: default; opacity: 0.85; }
  .axis { position: absolute; left: 0; right: 0; bottom: 26px; height: 1px; background: var(--line); }
  .tick { position: absolute; bottom: 2px; transform: translateX(-50%); font-size: var(--t-xs); color: var(--muted); white-space: nowrap; }
</style>
