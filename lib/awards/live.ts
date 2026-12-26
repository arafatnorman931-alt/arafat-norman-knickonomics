// Short lists of this season's award races, small enough for the browser. Full cases are in lib/awards/cases.ts.
import indexJson from '@/data/awards/race-index.json'

export type RaceId = 'apoy' | 'mvp' | 'dpoy' | 'roy' | 'smoy' | 'mip' | 'clutch' | 'coy' | 'all-nba' | 'all-defensive' | 'all-rookie'
export const RACES: { id: RaceId; name: string; short: string }[] = [
  { id: 'apoy', name: 'ABO Player of the Year', short: 'APOY' }, { id: 'mvp', name: 'Most Valuable Player', short: 'MVP' }, { id: 'dpoy', name: 'Defensive Player of the Year', short: 'DPOY' }, { id: 'roy', name: 'Rookie of the Year', short: 'ROTY' },
  { id: 'smoy', name: 'Sixth Man of the Year', short: '6MOY' }, { id: 'mip', name: 'Most Improved Player', short: 'MIP' }, { id: 'clutch', name: 'Clutch Player of the Year', short: 'CPOY' }, { id: 'coy', name: 'Coach of the Year', short: 'COY' },
  { id: 'all-nba', name: 'All-NBA Teams', short: 'All-NBA' }, { id: 'all-defensive', name: 'All-Defensive Teams', short: 'All-Defensive' }, { id: 'all-rookie', name: 'All-Rookie Teams', short: 'All-Rookie' },
]
export const raceName = (id: string) => RACES.find((r) => r.id === id)?.name ?? id
export type Entry = { rank: number; key: string; ref: string; score: number; chance: number | null; over: boolean }
type Raw = { through: string; updated: string; ceilings: Record<string, number | null>; races: Record<string, [string, string, number, number | null][]> }
const DATA = indexJson as unknown as Raw
export const RACES_THROUGH = DATA.through, RACES_UPDATED = DATA.updated
/** `ref` is the site's player code, or the coach's name. `over`: the chance is higher than past seasons can confirm. */
export const raceList = (id: string): Entry[] => (DATA.races[id] ?? []).map(([key, ref, score, chance], i) => ({ rank: i + 1, key, ref, score, chance, over: chance !== null && chance === DATA.ceilings[id] }))
export function sayChance(c: { chance: number | null; over: boolean }): string { if (c.chance === null) return ''; const p = c.chance * 100; return c.over ? `Over ${Math.floor(p)}%` : p < 1 ? 'Under 1%' : `${Math.round(p)}%` }
