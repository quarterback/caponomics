<!-- Settings for the generated district: how voters and candidates are drawn. -->
<script lang="ts">
  import type { GenParams } from '../../engine/types'

  let { gen, onchange }: { gen: GenParams; onchange: (p: Partial<GenParams>) => void } = $props()
</script>

{#snippet slider(id: string, label: string, value: number, min: number, max: number, step: number, show: string, set: (v: number) => void, help = '')}
  <div class="field">
    <label class="label" for={id}>{label}</label>
    <div class="row">
      <input {id} type="range" {min} {max} {step} {value} oninput={(e) => set(Number(e.currentTarget.value))} />
      <span class="num val">{show}</span>
    </div>
    {#if help}<p class="help">{help}</p>{/if}
  </div>
{/snippet}

<div class="form">
  {@render slider('g-coh', 'How closely voters follow a slate', gen.cohesion, 0, 1, 0.05, `${Math.round(gen.cohesion * 100)}%`, (v) => onchange({ cohesion: v }), 'At 0%, voters rank candidates one by one. At 100%, voters rank the candidates from their own camp first.')}
  {@render slider('g-cand', 'Candidates', gen.candidates, 4, 30, 1, String(gen.candidates), (v) => onchange({ candidates: v }))}
  {@render slider('g-bul', 'Voters who rank only one candidate', gen.bullet, 0, 0.6, 0.02, `${Math.round(gen.bullet * 100)}%`, (v) => onchange({ bullet: v }))}
  {@render slider('g-max', 'Choices a ballot allows', gen.maxRanks, 2, 10, 1, String(gen.maxRanks), (v) => onchange({ maxRanks: v }), 'Portland’s ballot allows six.')}

  <fieldset class="field">
    <legend class="label">Camp sizes</legend>
    <div class="camps">
      {#each gen.camps as c, i (i)}
        <input
          class="input num"
          type="number"
          min="1"
          max="100"
          aria-label="Size of camp {i + 1}"
          value={Math.round(c * 100)}
          onchange={(e) => {
            const camps = [...gen.camps]
            camps[i] = Math.max(1, Number(e.currentTarget.value)) / 100
            onchange({ camps })
          }} />
      {/each}
    </div>
    <div class="row">
      {#if gen.camps.length < 4}<button type="button" class="btn" onclick={() => onchange({ camps: [...gen.camps, 0.15] })}>Add a camp</button>{/if}
      {#if gen.camps.length > 2}<button type="button" class="btn" onclick={() => onchange({ camps: gen.camps.slice(0, -1) })}>Remove a camp</button>{/if}
    </div>
    <p class="help">Enter the relative size of each camp of voters. Use two to four camps.</p>
  </fieldset>

  <div class="field">
    <button type="button" class="btn btn--outline" onclick={() => onchange({ seed: Math.floor(Math.random() * 1e6) })}>Draw new voters</button>
    <p class="help">Seed {gen.seed}. The same seed draws the same voters.</p>
  </div>
</div>

<style>
  .form { display: grid; gap: 20px; }
  .field { margin: 0; padding: 0; border: 0; min-width: 0; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
  input[type='range'] { flex: 1; min-width: 0; height: var(--target); accent-color: var(--accent); }
  .val { min-width: 3.5em; text-align: right; font-weight: 600; }
  .camps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px; }
</style>
