// Unofficial shooting clubs. Only 50–40–90 is widely recognised; these use the same makes minimums.
import { KINDS, consecutiveMakesNeeded, isQualified, pctOf, round3, type Kind, type PlayerSeason } from '@/lib/shooting/core'

export type Variant = { id: string; label: string; t: Record<Kind, number>; note: string }
export const VARIANTS: Variant[] = [
  { id: '40-50-90', label: '40–50–90', t: { fg: 0.4, tp: 0.5, ft: 0.9 }, note: 'Elite three-point accuracy with 90% free throws.' },
  { id: '50-50-90', label: '50–50–90', t: { fg: 0.5, tp: 0.5, ft: 0.9 }, note: 'Half of all threes as well as half of all shots.' },
  { id: '50-40-80', label: '50–40–80', t: { fg: 0.5, tp: 0.4, ft: 0.8 }, note: 'The 50–40–90 shooting line with a lower free-throw bar.' },
  { id: '45-40-90', label: '45–40–90', t: { fg: 0.45, tp: 0.4, ft: 0.9 }, note: 'For high-volume guards who take harder twos.' },
]
export type VariantRow = { row: PlayerSeason; short: number; member: boolean; need: Record<Kind, number> }
export function variantRace(rows: PlayerSeason[], v: Variant): VariantRow[] {
  return rows.filter(isQualified).flatMap((row) => {
    const p = KINDS.map((k) => pctOf(row, k))
    if (p.some((x) => x === null)) return []
    const short = KINDS.reduce((s, k, i) => s + Math.max(0, v.t[k] - round3(p[i]!)) * 100, 0)
    return [{ row, short: Math.round(short * 10) / 10, member: short < 1e-9, need: { fg: consecutiveMakesNeeded(row.fg, row.fga, v.t.fg), tp: consecutiveMakesNeeded(row.tp, row.tpa, v.t.tp), ft: consecutiveMakesNeeded(row.ft, row.fta, v.t.ft) } }]
  }).sort((a, b) => a.short - b.short || KINDS.reduce((s, k) => s + b.row[k] - a.row[k], 0))
}
