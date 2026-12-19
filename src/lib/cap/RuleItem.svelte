<script lang="ts">
  import { MODULE_MAP } from '../../engine/catalog'
  import type { Currency } from '../../engine/format'
  import type { ModuleInstance } from '../../engine/types'
  import Scrub from '../ds/Scrub.svelte'
  import Switch from '../ds/Switch.svelte'
  import ParamForm from '../forms/ParamForm.svelte'
  import { ruleSentence, ruleTitle, sentenceKeys } from './sentences'
  import { parseMoney } from '../../engine/format'
  import { moneyWords } from '../format'

  let {
    rule,
    index,
    total,
    currency,
    players,
    onparam,
    ontoggle,
    onmove,
    onremove,
  }: {
    rule: ModuleInstance
    index: number
    total: number
    currency: Currency
    players: { value: string; label: string }[]
    onparam: (key: string, value: unknown) => void
    ontoggle: () => void
    onmove: (dir: -1 | 1) => void
    onremove: () => void
  } = $props()

  let open = $state(false)
  const def = $derived(MODULE_MAP[rule.kind])
  const title = $derived(ruleTitle(rule))
  const parts = $derived(ruleSentence(rule))
  const skip = $derived(sentenceKeys(rule))
  const hasMore = $derived((def?.paramSchema ?? []).some((f) => !skip.has(f.key)))
</script>

<li class="rule" class:off={!rule.enabled} class:open>
  <div class="top">
    <Switch checked={rule.enabled} label={`${title} rule`} onchange={ontoggle} />
    <h3>{title}</h3>
  </div>
  <p class="sent">
    {#each parts as part, i (i)}
      {#if part.t === 'text'}{part.text}{:else}<Scrub
          value={part.value}
          kind={part.kind}
          label={`${title}, ${def?.paramSchema.find((f) => f.key === part.key)?.label ?? part.key}`}
          format={part.kind === 'money' ? (v) => moneyWords(v, currency) : undefined}
          parse={part.kind === 'money' ? parseMoney : undefined}
          tone={rule.enabled ? part.tone : 'plain'}
          min={part.min}
          max={part.max}
          onchange={(v) => onparam(part.key, v)} />{/if}
    {/each}
  </p>
  <div class="tools">
    {#if hasMore}
      <button type="button" class="btn btn--link" aria-expanded={open} onclick={() => (open = !open)}>{open ? 'Hide settings' : 'More settings'}</button>
    {/if}
    {#if open || !hasMore}
      <button type="button" class="btn btn--link" disabled={index === 0} onclick={() => onmove(-1)}>Move up</button>
      <button type="button" class="btn btn--link" disabled={index === total - 1} onclick={() => onmove(1)}>Move down</button>
      <button type="button" class="btn btn--link btn--danger" onclick={onremove}>Remove</button>
    {/if}
  </div>
  {#if open && def}
    <div class="more">
      <ParamForm schema={def.paramSchema} params={rule.params} {skip} {currency} {players} idPrefix={rule.id} onchange={onparam} />
    </div>
  {/if}
</li>

<style>
  .rule { padding: 14px 0 12px; border-top: 1px solid var(--line); }
  .rule:first-child { border-top: 0; }
  .top { display: flex; align-items: center; gap: 12px; }
  h3 { margin: 0; font-size: var(--t-md); font-weight: 600; }
  .sent { margin: 4px 0 0; font-size: var(--t-lg); line-height: 1.45; font-weight: 500; }
  .off .sent { color: var(--muted); }
  .tools { display: flex; flex-wrap: wrap; gap: 4px 20px; margin-top: 2px; }
  .tools .btn--link { min-height: 36px; font-size: var(--t-sm); }
  .tools .btn--link:disabled { color: var(--control); cursor: default; }
  .more { margin-top: 12px; padding: 16px; border-radius: 6px; background: var(--surface); }
  @media (max-width: 720px) { .sent { font-size: 1.1875rem; } }
</style>
