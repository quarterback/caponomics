<!-- Every setting of a rule, generated from the rule's parameter schema. -->
<script lang="ts">
  import type { ParamField } from '../../engine/module'
  import { fmtMoneyExact, parseMoney, type Currency } from '../../engine/format'
  import Switch from '../ds/Switch.svelte'

  let {
    schema,
    params,
    skip = new Set<string>(),
    currency = 'USD' as Currency,
    players = [],
    idPrefix,
    onchange,
  }: {
    schema: ParamField[]
    params: Record<string, unknown>
    skip?: Set<string>
    currency?: Currency
    players?: { value: string; label: string }[]
    idPrefix: string
    onchange: (key: string, value: unknown) => void
  } = $props()

  const visible = $derived(schema.filter((f) => !skip.has(f.key)))

  function moneyText(v: unknown, d: number) {
    return fmtMoneyExact(typeof v === 'number' ? v : d, currency)
  }
</script>

{#snippet control(field: ParamField, value: unknown, set: (v: unknown) => void, id: string)}
  {#if field.type === 'text'}
    <input {id} class="input" value={typeof value === 'string' ? value : field.default} placeholder={field.placeholder} oninput={(e) => set(e.currentTarget.value)} />
  {:else if field.type === 'money'}
    <input
      {id}
      class="input num"
      inputmode="decimal"
      value={moneyText(value, field.default)}
      onchange={(e) => {
        const v = parseMoney(e.currentTarget.value)
        if (v !== null) set(Math.max(field.min ?? 0, v))
        e.currentTarget.value = moneyText(v ?? value, field.default)
      }} />
  {:else if field.type === 'percent' || field.type === 'number'}
    <span class="numwrap">
      <input
        {id}
        class="input num"
        type="number"
        min={field.min}
        max={field.max}
        step={field.type === 'number' ? (field.step ?? 1) : 0.5}
        value={typeof value === 'number' ? value : field.default}
        onchange={(e) => {
          const v = Number.parseFloat(e.currentTarget.value)
          if (Number.isFinite(v)) set(v)
        }} />
      {#if field.type === 'percent'}<span class="suffix">%</span>{/if}
    </span>
  {:else if field.type === 'boolean'}
    <Switch checked={value === true} label={field.label} onchange={(v) => set(v)} />
  {:else if field.type === 'enum'}
    <div class="seg" role="radiogroup" aria-labelledby="{id}-l">
      {#each field.options as o (o.value)}
        {@const on = (typeof value === 'string' ? value : field.default) === o.value}
        <button type="button" role="radio" aria-checked={on} class:on onclick={() => set(o.value)}>{o.label}</button>
      {/each}
    </div>
  {:else if field.type === 'enumMulti'}
    {@const options = field.key === 'designatedPlayerIds' ? players : field.options}
    {@const selected = Array.isArray(value) ? (value as string[]) : field.default}
    <div class="chips">
      {#each options as o (o.value)}
        {@const on = selected.includes(o.value)}
        <label class="chip" class:on>
          <input type="checkbox" checked={on} onchange={() => set(on ? selected.filter((v) => v !== o.value) : [...selected, o.value])} />
          {o.label}
        </label>
      {:else}
        <p class="help">Nothing to choose from in this league.</p>
      {/each}
    </div>
  {:else if field.type === 'bracketList'}
    {@const rows = Array.isArray(value) ? (value as Record<string, unknown>[]) : (field.default as Record<string, unknown>[])}
    <div class="rows">
      {#each rows as row, i (i)}
        <div class="row">
          {#each field.itemSchema as sub (sub.key)}
            <div class="field">
              <label class="label" id="{id}-{i}-{sub.key}-l" for="{id}-{i}-{sub.key}">{sub.label}</label>
              {@render control(sub, row[sub.key], (v) => set(rows.map((r, j) => (j === i ? { ...r, [sub.key]: v } : r))), `${id}-${i}-${sub.key}`)}
            </div>
          {/each}
          <button type="button" class="btn btn--danger" onclick={() => set(rows.filter((_, j) => j !== i))}>Remove row</button>
        </div>
      {/each}
      <button
        type="button"
        class="btn"
        onclick={() => {
          const blank: Record<string, unknown> = {}
          for (const f of field.itemSchema) blank[f.key] = 'default' in f ? structuredClone(f.default) : undefined
          set([...rows, blank])
        }}>Add row</button>
    </div>
  {/if}
{/snippet}

<div class="form">
  {#each visible as field (field.key)}
    {@const id = `${idPrefix}-${field.key}`}
    <div class="field">
      <label class="label" id="{id}-l" for={id}>{field.label}</label>
      {@render control(field, params[field.key], (v) => onchange(field.key, v), id)}
      {#if field.help}<p class="help">{field.help}</p>{/if}
    </div>
  {/each}
</div>

<style>
  .form { display: grid; gap: 16px; }
  .numwrap { display: flex; align-items: center; gap: 8px; max-width: 200px; }
  .suffix { font-weight: 600; }
  .seg { display: flex; flex-wrap: wrap; gap: 6px; }
  .seg button { min-height: var(--target); padding: 0 12px; border: 1px solid var(--control); border-radius: var(--radius); background: var(--bg); font-size: var(--t-sm); cursor: pointer; }
  .seg button.on { background: var(--ink); border-color: var(--ink); color: #fff; font-weight: 600; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { display: inline-flex; align-items: center; gap: 6px; min-height: var(--target); padding: 0 12px; border: 1px solid var(--control); border-radius: var(--radius); font-size: var(--t-sm); cursor: pointer; }
  .chip.on { border-color: var(--accent); background: var(--surface); font-weight: 600; }
  .rows { display: grid; gap: 12px; }
  .row { display: grid; gap: 10px; padding: 12px; border-radius: var(--radius); background: var(--surface); }
</style>
