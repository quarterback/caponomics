<script lang="ts">
  import '../lib/ds/tokens.css'
  import '../lib/theme.css'
  import type { Snippet } from 'svelte'

  let { children }: { children: Snippet } = $props()
</script>

<a class="skip" href="#main-start">Skip to content</a>
<div id="main-start"></div>
{@render children()}

<style>
  .skip { position: absolute; left: -9999px; top: 8px; z-index: 100; padding: 8px 12px; background: var(--bg); }
  .skip:focus { left: 8px; }
</style>
