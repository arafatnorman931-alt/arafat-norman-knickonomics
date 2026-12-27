// Which historical list stands behind each award. Pure, so the browser and the tests share it. Coaches and executives have no player list.
import type { AwardId } from '@/lib/awards/types'
import { AWARD_WINNERS } from '@/lib/awards/winners'
import { listHref } from '@/lib/records/links'

export const AWARD_LIST: Partial<Record<AwardId, { board: string; title: string; one: string; many: string }>> = {
  mvp: { board: 'mvp', title: 'Most MVP awards', one: 'MVP award', many: 'MVP awards' },
  dpoy: { board: 'dpoy', title: 'Most Defensive Player of the Year awards', one: 'Defensive Player of the Year award', many: 'Defensive Player of the Year awards' },
  fmvp: { board: 'fmvp', title: 'Most Finals MVP awards', one: 'Finals MVP award', many: 'Finals MVP awards' },
  roy: { board: 'roy', title: 'Every Rookie of the Year', one: 'Rookie of the Year award', many: 'Rookie of the Year awards' },
  smoy: { board: 'smoy', title: 'Most Sixth Man of the Year awards', one: 'Sixth Man of the Year award', many: 'Sixth Man of the Year awards' },
  mip: { board: 'mip', title: 'Every Most Improved Player', one: 'Most Improved Player award', many: 'Most Improved Player awards' },
  clutch: { board: 'clutch', title: 'Every Clutch Player of the Year', one: 'Clutch Player of the Year award', many: 'Clutch Player of the Year awards' },
  'cup-mvp': { board: 'cup-mvp', title: 'Every NBA Cup MVP', one: 'NBA Cup MVP award', many: 'NBA Cup MVP awards' },
  'all-nba': { board: 'all-nba', title: 'Most All-NBA selections', one: 'All-NBA selection', many: 'All-NBA selections' },
  'all-defensive': { board: 'all-defensive', title: 'Most All-Defensive Team selections', one: 'All-Defensive selection', many: 'All-Defensive selections' },
  'all-rookie': { board: 'all-rookie', title: 'Every All-Rookie Team player', one: 'All-Rookie selection', many: 'All-Rookie selections' },
}
/** The list for an award, opened at a player. `first` counts First Team picks only. */
export function awardHref(award: AwardId, id?: string, first = false): string | null {
  const l = AWARD_LIST[award]; return l && id !== '' ? listHref({ board: first ? `${l.board}-1` : l.board, focus: id }) : null
}
const ends = new Map<string, number[]>()
for (const [a, l] of Object.entries(AWARD_WINNERS)) for (const w of l!) if (w.id) { const k = `${a}|${w.id}`, x = ends.get(k); if (x) x.push(w.end); else ends.set(k, [w.end]) }
for (const l of ends.values()) l.sort((a, b) => a - b)
export const wonIn = (award: AwardId, id: string) => ends.get(`${award}|${id}`) ?? []
/** "3 MVP awards", or null for someone who has none. */
export function wonText(award: AwardId, id: string): { text: string; href: string } | null {
  const n = wonIn(award, id).length, l = AWARD_LIST[award]; return n && l ? { text: `${n} ${n === 1 ? l.one : l.many}`, href: awardHref(award, id)! } : null
}
