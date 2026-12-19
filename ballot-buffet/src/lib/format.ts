/** A share as a percent: 0.2534 → "25.3%". */
export const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`

/** A vote count. Whole numbers get no decimals; fractions get two. */
export const num = (x: number) =>
  Math.abs(x - Math.round(x)) < 1e-6 ? Math.round(x).toLocaleString('en-US') : x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** "A", "A and B", "A, B and C". */
export function list(items: string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
/** AP style: spell out whole numbers under 10. */
export const word = (n: number) => (Number.isInteger(n) && n >= 0 && n < 10 ? WORDS[n]! : String(n))
/** "one seat", "three seats". */
export const seatsWord = (n: number) => `${word(n)} ${n === 1 ? 'seat' : 'seats'}`

/** Engine notes come without a closing period. */
export const sentence = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`)
