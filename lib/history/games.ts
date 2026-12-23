// Server-only: single-game facts since 2001–02, counted from open box scores. Finished seasons come from
// scripts/build-modern.py; this season is added every day by scripts/update-season.mjs.
import data from '@/data/history/games.json'
import now from '@/data/league/games.json'
import { nameOf } from '@/lib/history/store'

export type High = { stat: string; key: string; value: number; date: string; opp: string }
export type GameLine = { g: number; dd: number; td: number; qd: number; p30: number; p40: number; p50: number; p60: number; since: number; highs: High[] }
type Raw = [number, number, number, number, number, number, number, number, number, [number, string, string][]]
const WORDS: Record<string, string> = { pts: 'points', trb: 'rebounds', ast: 'assists', stl: 'steals', blk: 'blocks', tp: 'threes' }
const read = (r: Raw | null): GameLine | null => (r ? { g: r[0], dd: r[1], td: r[2], qd: r[3], p30: r[4], p40: r[5], p50: r[6], p60: r[7], since: r[8], highs: r[9].map(([value, date, opp], i) => ({ key: data.highs[i], stat: WORDS[data.highs[i]], value, date, opp })) } : null)
type Pair = [Raw | null, Raw | null]
const join = (a: Raw | null, b: Raw | null): Raw | null => (!a || !b ? a ?? b : [...a.slice(0, 8).map((n, i) => (n as number) + (b[i] as number)), a[8], a[9].map((h, i) => (b[9][i][0] > h[0] ? b[9][i] : h))] as unknown as Raw)
const past = data.players as unknown as Record<string, Pair>, season = now.players as unknown as Record<string, Pair>
// Once a season is part of the finished file, its daily file must not be counted a second time.
const live = now.through > data.through
const players: Record<string, Pair> = Object.fromEntries([...new Set([...Object.keys(past), ...(live ? Object.keys(season) : [])])].map((id) => { const a = past[id] ?? [null, null], b = (live && season[id]) || [null, null]; return [id, [join(a[0], b[0]), join(a[1], b[1])]] }))
export const GAMES_THROUGH = live ? now.through : data.through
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
