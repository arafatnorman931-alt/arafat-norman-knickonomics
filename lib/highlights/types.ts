import type { LiveGame } from '@/lib/live/nba'
import type { Star } from '@/lib/highlights/stars'

export type Reel = { id: string; title: string }
export type ShowGame = LiveGame & { video: Reel | null; extended: Reel | null; note: { title: string; source: { label: string; url: string } } | null; records: { id: string; title: string; href: string }[]; /** Away, then home. Empty once a box score is on file. */ stars: (Star | null)[] }
export type ShowDay = { date: string; games: ShowGame[] }
/** NBA id, name, team, starter, minutes, then the counts, in the order scripts/update-season.mjs writes them. */
export type BoxLine = [number, string, string, 0 | 1, ...number[]]
export type Line = { id: number; name: string; team: string; start: boolean; min: number; pts: number; trb: number; ast: number; stl: number; blk: number; tov: number; pf: number; orb: number; drb: number; fg: number; fga: number; tp: number; tpa: number; ft: number; fta: number }
const KEYS = ['min', 'pts', 'trb', 'ast', 'stl', 'blk', 'tov', 'pf', 'orb', 'drb', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta'] as const
export const toLine = (r: BoxLine): Line => ({ id: r[0], name: r[1], team: r[2], start: r[3] === 1, ...Object.fromEntries(KEYS.map((k, i) => [k, r[i + 4] as number])) } as Line)
/** John Hollinger's game score: one number for a box score line. */
export const gameScore = (l: Line) => l.pts + 0.4 * l.fg - 0.7 * l.fga - 0.4 * (l.fta - l.ft) + 0.7 * l.orb + 0.3 * l.drb + l.stl + 0.7 * l.ast + 0.7 * l.blk - 0.4 * l.pf - l.tov
/** The best three of the game, with each team's best always among them. */
export function standouts(rows: Line[], n = 3): Line[] {
  const l = [...rows].sort((a, b) => gameScore(b) - gameScore(a)), top = l.filter((x, i) => l.findIndex((y) => y.team === x.team) === i)
  return l.filter((x) => top.includes(x) || l.filter((y) => !top.includes(y)).indexOf(x) < n - top.length)
}
/** "41 points, 13 rebounds, 2 blocks": points, then whatever else was a lot. */
export function words(l: Line): string {
  const w: [number, string, number][] = [[l.trb, 'rebound', 5], [l.ast, 'assist', 5], [l.stl, 'steal', 3], [l.blk, 'block', 3]]
  return [`${l.pts} points`, ...w.filter(([v, , min]) => v >= min).map(([v, k]) => `${v} ${k}s`)].join(', ')
}
/** Next slide to turn to by itself: only finished games with a reel. Null when there is nothing to turn to. */
export function nextReel(games: ShowGame[], at: number): number | null {
  for (let i = 1; i < games.length; i++) { const k = (at + i) % games.length; if (games[k].video) return k }
  return null
}
/** Opens on the newest finished game with a reel, else a live game, else the first. */
export function firstSlide(games: ShowGame[]): number {
  const i = games.findLastIndex((g) => g.status === 'final' && g.video); if (i >= 0) return i
  const l = games.findIndex((g) => g.status === 'live'); return l >= 0 ? l : 0
}
