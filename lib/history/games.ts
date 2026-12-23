// Server-only: single-game facts since 2001–02, counted from open box scores by scripts/build-modern.py.
import data from '@/data/history/games.json'
import { nameOf } from '@/lib/history/store'

export type High = { stat: string; key: string; value: number; date: string; opp: string }
export type GameLine = { g: number; dd: number; td: number; qd: number; p30: number; p40: number; p50: number; p60: number; since: number; highs: High[] }
type Raw = [number, number, number, number, number, number, number, number, number, [number, string, string][]]
const WORDS: Record<string, string> = { pts: 'points', trb: 'rebounds', ast: 'assists', stl: 'steals', blk: 'blocks', tp: 'threes' }
const read = (r: Raw | null): GameLine | null => (r ? { g: r[0], dd: r[1], td: r[2], qd: r[3], p30: r[4], p40: r[5], p50: r[6], p60: r[7], since: r[8], highs: r[9].map(([value, date, opp], i) => ({ key: data.highs[i], stat: WORDS[data.highs[i]], value, date, opp })) } : null)
const players = data.players as unknown as Record<string, [Raw | null, Raw | null]>
export const GAMES_THROUGH = data.through
/** First season (end year) with box scores. */
export const GAMES_SINCE = data.first
export const gamesOf = (id: string) => { const p = players[id]; return p ? { regular: read(p[0]), playoffs: read(p[1]) } : null }
export type CountKey = 'dd' | 'td' | 'qd' | 'p30' | 'p40' | 'p50' | 'p60'
export const COUNT_WORDS: Record<CountKey, string> = { dd: 'double-doubles', td: 'triple-doubles', qd: 'quadruple-doubles', p30: '30-point games', p40: '40-point games', p50: '50-point games', p60: '60-point games' }
const all = Object.keys(players).map((id) => ({ id, name: nameOf(id), ...gamesOf(id)! }))
const phaseOf = (x: (typeof all)[number], phase: 0 | 1) => (phase ? x.playoffs : x.regular)
export const mostGames = (k: CountKey, phase: 0 | 1 = 0, n = 10) => all.flatMap((x) => { const l = phaseOf(x, phase); return l && l[k] > 0 ? [{ id: x.id, name: x.name, value: l[k], g: l.g }] : [] }).sort((a, b) => b.value - a.value || a.g - b.g).slice(0, n)
/** Each player's best single game, so one name can appear once. */
export const topGames = (key: string, phase: 0 | 1 = 0, n = 10) => all.flatMap((x) => { const h = phaseOf(x, phase)?.highs.find((y) => y.key === key); return h && h.value > 0 ? [{ id: x.id, name: x.name, ...h }] : [] }).sort((a, b) => b.value - a.value || a.date.localeCompare(b.date)).slice(0, n)
