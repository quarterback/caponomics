import type { Candidate, CountResult } from '../../engine/types'

/** Winners first, in the order elected; then the rest by how long they lasted in the count. */
export function displayOrder(candidates: Candidate[], result: CountResult): Candidate[] {
  const won = new Map(result.winners.map((w, i) => [w.id, i]))
  const first = result.rounds[0]?.tallies ?? {}
  const outAt = new Map<string, number>()
  result.rounds.forEach((r, i) => r.eliminated.forEach((c) => outAt.has(c) || outAt.set(c, i)))
  return [...candidates].sort((a, b) => {
    const wa = won.get(a.id) ?? 99
    const wb = won.get(b.id) ?? 99
    if (wa !== wb) return wa - wb
    return (outAt.get(b.id) ?? 999) - (outAt.get(a.id) ?? 999) || (first[b.id] ?? 0) - (first[a.id] ?? 0)
  })
}
