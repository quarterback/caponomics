<!-- Site header: wordmark, the three tools, Copy link and a More menu. -->
<script lang="ts">
  import { DropdownMenu } from 'bits-ui'
  import type { MenuItem } from './types'

  let {
    active,
    onshare,
    copied = false,
    items = [],
  }: { active: 'cap' | 'expansion' | 'cup'; onshare: () => void; copied?: boolean; items?: MenuItem[] } = $props()

  const tabs = [
    { id: 'cap', label: 'Cap system', href: '/' },
    { id: 'expansion', label: 'Expansion draft', href: '/expansion' },
    { id: 'cup', label: 'Cup format', href: '/cup' },
  ] as const
</script>

<header class="hdr">
  <a class="wm" href="/" aria-label="Cap Buffet home"><span class="mark" aria-hidden="true"></span>Cap Buffet</a>
  <nav class="tabs" aria-label="Tools">
    {#each tabs as t (t.id)}
      <a href={t.href} aria-current={active === t.id ? 'page' : undefined}>{t.label}</a>
    {/each}
  </nav>
  <div class="acts">
    <button type="button" class="btn btn--primary" onclick={onshare}>{copied ? 'Link copied' : 'Copy link'}</button>
    <DropdownMenu.Root>
      <DropdownMenu.Trigger class="btn">More</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content class="menu" sideOffset={6} align="end">
          {#each items as item, i (i)}
            {#if 'separator' in item}
              <DropdownMenu.Separator class="menu-sep" />
            {:else if item.href}
              <DropdownMenu.Item class="menu-item" onSelect={() => window.open(item.href, '_self')}>{item.label}</DropdownMenu.Item>
            {:else}
              <DropdownMenu.Item class="menu-item" onSelect={item.onselect}>{item.label}</DropdownMenu.Item>
            {/if}
          {/each}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  </div>
</header>

<style>
  .hdr { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 32px; padding: 8px clamp(16px, 3vw, 32px); border-bottom: 1px solid var(--line); background: var(--bg); }
  .wm { display: flex; align-items: center; gap: 10px; min-height: var(--target); color: var(--ink); text-decoration: none; font-size: var(--t-lg); font-weight: 600; }
  .mark { width: 14px; height: 14px; background: var(--mark); }
  .tabs { display: flex; gap: 24px; flex: 1; overflow-x: auto; scrollbar-width: none; }
  .tabs a { flex: none; display: flex; align-items: center; min-height: var(--target); color: var(--ink); text-decoration: none; font-size: var(--t-sm); font-weight: 500; }
  .tabs a[aria-current='page'] { font-weight: 600; box-shadow: inset 0 -3px 0 var(--accent); }
  .acts { display: flex; gap: 8px; }
  @media (max-width: 720px) {
    .hdr { gap: 0 12px; }
    .wm { flex: 1; }
    .tabs { order: 3; flex-basis: 100%; gap: 20px; }
  }
  :global(.menu) { z-index: 45; min-width: 220px; padding: 6px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); box-shadow: 0 12px 32px rgb(11 31 51 / 0.16); }
  :global(.menu-item) { display: flex; align-items: center; min-height: var(--target); padding: 0 12px; border-radius: var(--radius); font-size: var(--t-sm); cursor: pointer; outline: none; }
  :global(.menu-item[data-highlighted]) { background: var(--surface); }
  :global(.menu-sep) { height: 1px; margin: 6px 4px; background: var(--line); }
</style>
