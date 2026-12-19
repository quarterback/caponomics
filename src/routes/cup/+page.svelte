<script lang="ts">
  import { CUP_CATALOG, CUP_MAP, makeCupInstance } from '../../engine/cup/catalog'
  import { CUP_CATEGORY_LABEL, CUP_CATEGORY_ORDER, cupAccessList, cupNumbers, summarizeCup } from '../../engine/cup/summary'
  import { decodeCupFromHash, deserializeCup, encodeCupToHash, serializeCup } from '../../engine/cup/serialize'
  import type { CupModel } from '../../engine/cup/types'
  import { CUP_PRESETS, CUP_PRESET_LEAGUE, DEFAULT_CUP_PRESET_ID } from '../../presets/cup'
  import { LEGACY_ROSTER_IDS } from '../../lib/data/leagues'
  import RulebookTool from '../../lib/rulebook/RulebookTool.svelte'
  import type { RulebookAdapter } from '../../lib/rulebook/types'

  const adapter: RulebookAdapter<CupModel> = {
    tab: 'cup',
    noun: 'cup format',
    hashKey: 'c',
    presets: CUP_PRESETS,
    defaultId: DEFAULT_CUP_PRESET_ID,
    presetLeague: (id) => LEGACY_ROSTER_IDS[CUP_PRESET_LEAGUE[id] ?? ''] ?? null,
    catalog: CUP_CATALOG,
    categoryOrder: CUP_CATEGORY_ORDER,
    categoryLabel: CUP_CATEGORY_LABEL,
    makeInstance: makeCupInstance,
    // The field rules count the whole league; every other rule counts the cup's field.
    describe: (inst, model, teams) => {
      const def = CUP_MAP[inst.kind]
      if (!def) return []
      const field = def.category === 'field' ? teams : cupNumbers(model, teams).field
      return def.describe(inst.params, { teams: field, currency: model.currency ?? 'USD' })
    },
    summarize: (model, teams) => summarizeCup(model, teams),
    serialize: serializeCup,
    deserialize: deserializeCup,
    encode: encodeCupToHash,
    decode: decodeCupFromHash,
    access: cupAccessList,
  }
</script>

<svelte:head><title>Cup format: Cap Buffet</title></svelte:head>
<RulebookTool {adapter} />
