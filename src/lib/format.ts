// Copy helpers. Sentences spell money out ("$258.2 million"); tables and the
// chart use the short form ("$258.2M").

import { currencySymbol, fmtMoney, type Currency } from '../engine/format'

const DOLLAR_LIKE = new Set(['USD', 'CAD', 'AUD', 'EUR', 'GBP'])

function oneDecimal(n: number): string {
  const r = Math.round(n * 10) / 10
  return r % 1 === 0 ? r.toFixed(0) : r.toFixed(1)
}

/** Money as it reads in a sentence. */
export function moneyWords(v: number, cur: Currency = 'USD'): string {
  if (!DOLLAR_LIKE.has(cur)) return fmtMoney(v, cur)
  const sym = currencySymbol(cur)
  const sign = v < 0 ? '-' : ''
  const n = Math.abs(v)
  if (n >= 1e9) return `${sign}${sym}${oneDecimal(n / 1e9)} billion`
  if (n >= 1e6) return `${sign}${sym}${oneDecimal(n / 1e6)} million`
  return `${sign}${sym}${Math.round(n).toLocaleString('en-US')}`
}

/** Money in tables, chart labels and handles. */
export function moneyShort(v: number, cur: Currency = 'USD'): string {
  return fmtMoney(Math.round(v), cur)
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']

/** AP style: spell out one through nine, figures for 10 and up. */
export function count(n: number): string {
  return n >= 0 && n < 10 ? WORDS[n]! : String(n)
}

/** Same, capitalized for the start of a sentence (AP spells out any number that starts one). */
export function countStart(n: number): string {
  const s = n < 10 ? WORDS[n]! : spellOut(n)
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
const TEENS = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']

function spellOut(n: number): string {
  if (n < 10) return WORDS[n]!
  if (n < 20) return TEENS[n - 10]!
  if (n < 100) return TENS[Math.floor(n / 10)]! + (n % 10 ? '-' + WORDS[n % 10] : '')
  return String(n)
}

/** "Hard Cap" → "Hard cap"; keeps acronyms such as NBA. */
export function sentenceCase(label: string): string {
  const part = (p: string) => (/^[A-Z0-9]{2,}$/.test(p) ? p : p.toLowerCase())
  return label
    .split(' ')
    .map((w, i) => {
      const parts = w.split('-').map(part)
      if (i === 0 && parts[0]) parts[0] = parts[0].charAt(0).toUpperCase() + parts[0].slice(1)
      return parts.join('-')
    })
    .join(' ')
}

/** "2026-11-01" → "Nov. 1, 2026" (AP month abbreviations). */
export function apDate(iso: string | undefined): string {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  const months = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.']
  if (!y || !m) return iso
  return d ? `${months[m - 1]} ${d}, ${y}` : `${months[m - 1]} ${y}`
}

/** Joins names AP style: "A", "A and B", "A, B and C". */
export function andList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}
