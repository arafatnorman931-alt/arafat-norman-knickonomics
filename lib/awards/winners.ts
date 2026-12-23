// Every winner of the main NBA awards, from NBA.com's award-history pages.
// Built and checked by scripts/build-award-winners.mjs. Do not edit winners.json by hand.
import json from '@/data/awards/winners.json'
import type { AwardId } from '@/lib/awards/types'

export type Winner = {
  end: number
  /** Player page id. Empty for coaches and for one player without a page. */
  id: string
  name: string
  /** Team code for individual awards; empty for All-NBA, All-Defensive and All-Rookie picks. */
  team: string
  /** 1 = First Team, 2 = Second, 3 = Third. 0 for individual awards. */
  tier: number
  /** Co-winner, or tied for the last place on the team. */
  tie: boolean
}
type Row = [number, string, string, string, number, number]
export const AWARD_WINNERS = Object.fromEntries(
  Object.entries(json.awards as unknown as Record<string, Row[]>).map(([k, v]) => [k, v.map(([end, id, name, team, tier, tie]) => ({ end, id, name, team, tier, tie: tie === 1 }))]),
) as Partial<Record<AwardId, Winner[]>>
export const WINNERS_RETRIEVED = json.retrieved
export const winnersSource = (a: AwardId) => { const url = (json.sources as Record<string, string>)[a]; return { label: url.includes('nba.com') ? 'NBA.com' : 'Wikipedia', url } }
export const TIER = ['', 'First Team', 'Second Team', 'Third Team']
export const seasonOf = (end: number) => `${end - 1}–${String(end).slice(-2)}`

export type Tally = { id: string; name: string; count: number; tiers: number[]; ends: number[] }
/** Most wins first, then the earliest to get there. */
export function mostWins(rows: Winner[]): Tally[] {
  const by = new Map<string, Tally>()
  for (const w of rows) {
    const key = w.id || w.name
    const t = by.get(key) ?? { id: w.id, name: w.name, count: 0, tiers: [0, 0, 0, 0], ends: [] }
    t.count++; t.tiers[w.tier]++; t.ends.push(w.end)
    by.set(key, t)
  }
  return [...by.values()].sort((a, b) => b.count - a.count || b.tiers[1] - a.tiers[1] || a.ends[a.ends.length - 1] - b.ends[b.ends.length - 1])
}
