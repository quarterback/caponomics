<!-- A choice inside a sentence: a native select styled to sit in running text. -->
<script lang="ts" generics="T extends string">
  let {
    value,
    options,
    label,
    onchange,
  }: { value: T; options: { value: T; label: string }[]; label: string; onchange: (v: T) => void } = $props()
</script>

<select class="choice" aria-label={label} {value} onchange={(e) => onchange(e.currentTarget.value as T)}>
  {#each options as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
</select>

<style>
  .choice {
    appearance: none;
    max-width: 100%;
    min-height: var(--target);
    margin: 0 2px;
    padding: 0 30px 0 8px;
    border: 0;
    border-bottom: 3px dotted currentColor;
    border-radius: var(--radius);
    background-color: var(--surface);
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E%3Cpath d='M5 8l5 5 5-5' stroke='%23004e89' stroke-width='2' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 6px center;
    color: var(--accent);
    font: inherit;
    font-weight: 600;
    text-overflow: ellipsis;
    cursor: pointer;
    vertical-align: baseline;
  }
</style>
