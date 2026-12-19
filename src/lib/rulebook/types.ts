import type { Currency } from '../../engine/format'
import type { ParamField } from '../../engine/module'
import type { ModuleInstance } from '../../engine/types'

export interface BaseModel {
  id: string
  name: string
  sport?: string
  currency?: Currency
  modules: ModuleInstance[]
  teamsAdded?: number
}

export interface RuleDef {
  kind: string
  label: string
  category: string
  blurb: string
  paramSchema: ParamField[]
}

export interface Stat {
  label: string
  value: string
}

export interface Section {
  category: string
  title: string
  lines: string[]
}

export interface RulebookAdapter<M extends BaseModel = BaseModel> {
  tab: 'expansion' | 'cup'
  /** "expansion draft", "cup format" */
  noun: string
  hashKey: 'x' | 'c'
  presets: M[]
  defaultId: string
  /** League a preset was written for, as a data-layer league id. */
  presetLeague: (presetId: string) => string | null
  catalog: RuleDef[]
  categoryOrder: string[]
  categoryLabel: Record<string, string>
  makeInstance: (kind: string, suffix: string) => ModuleInstance | null
  /** Plain-language lines for one rule. */
  describe: (inst: ModuleInstance, model: M, teams: number) => string[]
  summarize: (model: M, teams: number) => { stats: Stat[]; sections: Section[] }
  serialize: (model: M) => string
  deserialize: (input: unknown) => M
  encode: (model: M) => string
  decode: (hash: string) => M | null
  /** Access list rows, when the model has them (cup only). */
  access?: (model: M) => { rank: number; name: string; coefficient: number; top: number; second: number; third: number }[] | null
}
