// Each rule reads as one plain sentence. Numbers in the sentence can be dragged
// or typed; the rest of the rule's settings sit behind "More settings".

import { MODULE_MAP } from '../../engine/catalog'
import type { ModuleInstance } from '../../engine/types'
import { sentenceCase } from '../format'

export type Part =
  | { t: 'text'; text: string }
  | { t: 'value'; key: string; kind: 'money' | 'percent' | 'number'; value: number; tone: Tone; min?: number; max?: number }

export type Tone = 'cap' | 'floor' | 'tax' | 'plain'

const txt = (text: string): Part => ({ t: 'text', text })
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const money = (p: Record<string, unknown>, key: string, tone: Tone): Part => ({ t: 'value', key, kind: 'money', value: num(p[key]), tone, min: 0 })
const pct = (p: Record<string, unknown>, key: string, tone: Tone, max = 100): Part => ({ t: 'value', key, kind: 'percent', value: num(p[key]), tone, min: 0, max })
const int = (p: Record<string, unknown>, key: string, min = 0, max = 200): Part => ({ t: 'value', key, kind: 'number', value: num(p[key]), tone: 'plain', min, max })

const ORDINAL = ['', 'first', 'second', 'third', 'fourth', 'fifth']

export function ruleTitle(m: ModuleInstance): string {
  if (m.kind === 'passThrough') {
    const title = typeof m.params.title === 'string' && m.params.title ? m.params.title : 'Note'
    return title
  }
  if (m.kind === 'apron') {
    const level = num(m.params.level, 1)
    return `${sentenceCase(ORDINAL[level] ?? `Level ${level}`)} apron`
  }
  return sentenceCase(MODULE_MAP[m.kind]?.label ?? m.kind)
}

export function ruleSentence(m: ModuleInstance): Part[] {
  const p = m.params
  switch (m.kind) {
    case 'capFormula':
      return p.mode === 'fixed'
        ? [txt('The cap is '), money(p, 'fixedCap', 'cap'), txt('.')]
        : [txt('The cap is the players’ share of revenue split evenly among '), int(p, 'teams', 1, 100), txt(' teams.')]
    case 'hardCap':
      if (p.source === 'fixed') return [txt('No team may spend more than '), money(p, 'ceiling', 'cap'), txt('.')]
      if (p.source === 'multipleOfCap') return [txt('No team may spend more than '), pct(p, 'capMultiplePct', 'cap', 500), txt(' of the cap.')]
      return [txt('No team may spend more than the cap.')]
    case 'salaryFloor': {
      const after =
        p.penalty === 'payShortfall' ? ' pays the difference to its players.'
        : p.penalty === 'redistribute' ? ' pays the difference to the other clubs.'
        : p.penalty === 'draftPenalty' ? ' loses a draft pick.'
        : ' breaks the rule, with no penalty attached.'
      return p.mode === 'fixed'
        ? [txt('A team that spends less than '), money(p, 'value', 'floor'), txt(after)]
        : [txt('A team that spends less than '), pct(p, 'percent', 'floor'), txt(' of the cap' + after)]
    }
    case 'luxuryTax': {
      const brackets = Array.isArray(p.brackets) ? p.brackets.length : 0
      const tail = brackets > 1 ? `, at rates that climb across ${brackets} brackets.` : '.'
      return p.thresholdMode === 'fixed'
        ? [txt('Teams pay tax on payroll above '), money(p, 'threshold', 'tax'), txt(tail)]
        : [txt('Teams pay tax on payroll above '), pct(p, 'thresholdPercent', 'tax', 300), txt(' of the cap' + tail)]
    }
    case 'apron':
      return p.thresholdMode === 'fixed'
        ? [txt('Teams above '), money(p, 'threshold', 'tax'), txt(' lose some trade and signing tools.')]
        : [txt('Teams above '), pct(p, 'thresholdPercent', 'tax', 300), txt(' of the cap lose some trade and signing tools.')]
    case 'maxContract': {
      const tiers = Array.isArray(p.tiers) ? (p.tiers as Record<string, unknown>[]) : []
      const first = num(tiers[0]?.pctOfCap, 25)
      return [txt(`No player may earn more than ${first}% of the cap${tiers.length > 1 ? ', with a higher limit for veterans.' : '.'}`)]
    }
    case 'minimumSalary':
      return p.mode === 'flat'
        ? [txt('The minimum salary is '), money(p, 'flat', 'plain'), txt('.')]
        : [txt('The minimum salary rises with years of service.')]
    case 'rosterLimits':
      return [txt('Rosters hold '), int(p, 'min'), txt(' to '), int(p, 'max'), txt(' players.')]
    case 'revenuePool':
      return [txt('League revenue is '), money(p, 'leagueRevenue', 'plain'), txt(', and players get '), pct(p, 'playerSharePct', 'plain'), txt(' of it.')]
    case 'passThrough': {
      // Data files sometimes leave maintainer instructions in a note; readers don't need them.
      const raw = typeof p.note === 'string' ? p.note : ''
      const note = raw.split(/(?<=\.)\s+/).filter((s) => !/\.json\b/.test(s)).join(' ')
      return [txt(note || 'A rule the calculator does not model.')]
    }
    default:
      return [txt(MODULE_MAP[m.kind]?.blurb ?? '')]
  }
}

/** Keys already shown in the sentence, so "More settings" can skip them. */
export function sentenceKeys(m: ModuleInstance): Set<string> {
  return new Set(ruleSentence(m).flatMap((p) => (p.t === 'value' ? [p.key] : [])))
}

/** The rule's sentence as plain text, for formula cards. */
export function ruleText(m: ModuleInstance, money: (v: number) => string): string {
  return ruleSentence(m)
    .map((p) => (p.t === 'text' ? p.text : p.kind === 'money' ? money(p.value) : p.kind === 'percent' ? `${p.value}%` : String(p.value)))
    .join('')
}
