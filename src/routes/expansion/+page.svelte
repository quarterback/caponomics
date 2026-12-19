<script lang="ts">
  import { EXPANSION_CATALOG, EXPANSION_MAP, makeExpansionInstance } from '../../engine/expansion/catalog'
  import { CATEGORY_LABEL, CATEGORY_ORDER, summarizeModel } from '../../engine/expansion/summary'
  import { decodeModelFromHash, deserializeModel, encodeModelToHash, serializeModel } from '../../engine/expansion/serialize'
  import type { ExpansionModel } from '../../engine/expansion/types'
  import { DEFAULT_EXPANSION_PRESET_ID, EXPANSION_PRESETS } from '../../presets/expansion'
  import { LEAGUE_META } from '../../lib/data/leagues'
  import RulebookTool from '../../lib/rulebook/RulebookTool.svelte'
  import type { RulebookAdapter } from '../../lib/rulebook/types'

  const adapter: RulebookAdapter<ExpansionModel> = {
    tab: 'expansion',
    noun: 'expansion draft',
    hashKey: 'x',
    presets: EXPANSION_PRESETS,
    defaultId: DEFAULT_EXPANSION_PRESET_ID,
    // Preset ids name their league: exp-nhl-2021, exp-wnba-2026 …
    presetLeague: (id) => {
      const l = /^exp-([a-z]+)-/.exec(id)?.[1]
      return l && LEAGUE_META[l] ? l : null
    },
    catalog: EXPANSION_CATALOG,
    categoryOrder: CATEGORY_ORDER,
    categoryLabel: CATEGORY_LABEL,
    makeInstance: makeExpansionInstance,
    describe: (inst, model, teams) =>
      EXPANSION_MAP[inst.kind]?.describe(inst.params, { teamsAdded: model.teamsAdded, existingTeams: teams, currency: model.currency ?? 'USD' }) ?? [],
    summarize: (model, teams) => summarizeModel(model, teams),
    serialize: serializeModel,
    deserialize: deserializeModel,
    encode: encodeModelToHash,
    decode: decodeModelFromHash,
  }
</script>

<svelte:head><title>Expansion draft: Cap Buffet</title></svelte:head>
<RulebookTool {adapter} />
