// Server-only: every listed game since 2001–02, and the lists made from them: games, players, ages, rookies and teams.
// `isListed` in engine.mjs decides which games are kept, so a list is offered only when its minimums are inside that rule.
import listedJson from '@/data/records/performances.json'
import teamJson from '@/data/records/team-games.json'
import { ROWS, LIVE_ROWS, bioOf } from '@/lib/history/store'
import { seasonLabel } from '@/lib/history/engine'
import { FEAT_KEYS, parseFeat, type Feat, type FeatKey } from '@/lib/records/links'
import type { Board, Opts, Raw } from '@/lib/records/books'
import { GAMES, NOW, and, lineObj, lineOf, type GameRow } from '@/lib/records/store'
import { tens } from '@/lib/records/engine.mjs'
import { AGE_GAMES } from '@/lib/records/rare.mjs'
import { CAT, longDay } from '@/lib/records/words'
import { LAST } from '@/lib/history/store'

const live = NOW as unknown as { season: number; more?: GameRow[]; teamGames?: TeamRow[]; teamRuns?: Run[] }, fresh = live.season > LAST
export type Game = ReturnType<typeof lineObj>
export const LISTED: Game[] = [...GAMES, ...(listedJson.rows as unknown as GameRow[]), ...(fresh ? live.more ?? [] : [])].map(lineObj).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
/** First NBA season of every player. */
export const DEBUT = new Map<string, number>()
for (const r of [...ROWS, ...LIVE_ROWS]) if (!r.phase) DEBUT.set(r.id, Math.min(DEBUT.get(r.id) ?? 9999, r.end))

export const inPhase = (g: { phase: number }, p: number) => (p === 3 ? true : p === 0 ? g.phase === 0 : p === 1 ? g.phase > 0 : g.phase === 2)
const day = (d: string) => longDay(d, { month: 'short', day: 'numeric', year: 'numeric' })
/** True when every game that meets these minimums is certain to be on file. */
export function covered(f: Feat): boolean {
  const m = f.min
  return !!f.kind || (m.pts ?? 0) >= 30 || (m.trb ?? 0) >= 20 || (m.ast ?? 0) >= 15 || (m.stl ?? 0) >= 5 || (m.blk ?? 0) >= 5 || (m.tp ?? 0) >= 7 || (m.ft ?? 0) >= 18 || [m.pts, m.trb, m.ast, m.stl, m.blk].filter((x) => (x ?? 0) >= 10).length >= 3
}
export const meetsFeat = (g: Game, f: Feat) => FEAT_KEYS.every((k) => g[k] >= (f.min[k] ?? 0)) && (f.kind === 'td' ? tens(g) >= 3 : f.kind === 'qd' ? tens(g) >= 4 : f.kind === 'perfect' ? g.fga >= 10 && g.fg === g.fga : true) && (!f.rookie || DEBUT.get(g.id) === g.end)
const word = (k: FeatKey) => (k === 'tp' ? 'threes' : CAT[k])
export function featWords(f: Feat) {
  const need = and(FEAT_KEYS.filter((k) => f.min[k]).map((k) => `${f.min[k]} ${word(k)}`)), kind = { td: 'a triple-double', qd: 'a quadruple-double', perfect: 'ten or more shots and no miss', '': '' }[f.kind]
  return [kind, need && `at least ${need}`].filter(Boolean).join(' and ')
}
export const lineText = (g: Game) => `${and(lineOf([g.pts, g.trb, g.ast, g.stl, g.blk, g.tp]))}${g.fga ? `. ${g.fg} for ${g.fga} shooting` : ''}, ${g.min} minutes`
/** Franchises are stored under today’s code. A game is shown under the name the team had that night. */
export const thenCode = (t: string, end: number) => (t === 'OKC' && end <= 2008 ? 'SEA' : t === 'BKN' && end <= 2012 ? 'NJN' : t === 'NOP' && end <= 2013 ? 'NOH' : t)
const at = (g: Game) => `${day(g.date)} against ${thenCode(g.opp, g.end)}${g.phase === 2 ? ', NBA Finals' : g.phase ? ', playoffs' : ''}`
const lead = (f: Feat) => (f.kind === 'perfect' ? 'fg' : FEAT_KEYS.find((k) => f.min[k]) ?? 'pts') as FeatKey | 'fg'
const cache = new Map<string, Game[]>()
export const gamesWith = (f: Feat, phase = 3) => { const k = JSON.stringify([f.min, f.kind, f.rookie, phase]); let l = cache.get(k); if (!l) { l = LISTED.filter((g) => inPhase(g, phase) && meetsFeat(g, f)); if (cache.size > 80) cache.clear(); cache.set(k, l) } return l }
export const gameRow = (g: Game, k: FeatKey | 'fg', show = String(g[k])): Raw => ({ id: g.id, value: g[k], show, sub: at(g), g: null, avg: '', end: g.end, team: g.team, date: g.date, line: lineText(g) })
const SINCE = '2001–02', NOTE = 'Every game since 2001–02, when open box scores begin. Earlier games are not on file, so this is not the count for all of NBA history.'
const inside = (g: { end: number }, o: Opts) => g.end >= o.from && g.end <= o.to

/** A list for any set of minimums, built when someone opens it. */
export function featBoard(id: string): Board | null {
  const f = parseFeat(id); if (!f || !covered(f)) return null
  const words = featWords(f), k = lead(f), unit = k === 'fg' ? 'shots made' : word(k), base = { id, group: 'Games since 2001–02', unit, phases: [3, 0, 1, 2] as Board['phases'], first: 3 as const, since: SINCE, note: NOTE, feat: f }
  if (f.who) return { ...base, title: `Players with a ${f.rookie ? 'rookie ' : ''}game of ${words}`, unit: 'games', rows: (o) => { const by = new Map<string, Game[]>(); for (const g of gamesWith(f, o.phase)) if (inside(g, o)) { const l = by.get(g.id); if (l) l.push(g); else by.set(g.id, [g]) } return [...by].map(([p, l]) => ({ id: p, value: l.length, show: String(l.length), sub: l.length === 1 ? `On ${at(l[0])}` : `First on ${day(l[0].date)}, last on ${day(l.at(-1)!.date)}`, g: null, avg: '', date: l.at(-1)!.date, first: l[0].date })) } }
  return { ...base, title: f.kind === 'td' && !Object.keys(f.min).length ? `Every ${f.rookie ? 'rookie ' : ''}triple-double` : f.kind === 'perfect' ? 'Perfect shooting nights: ten or more shots, no miss' : `${f.rookie ? 'Rookie games' : 'Games'} with ${words}`, season: true, decades: true, rows: (o) => gamesWith(f, o.phase).filter((g) => inside(g, o)).map((g) => gameRow(g, k, f.kind === 'td' || f.kind === 'qd' ? `${g.pts}–${g.trb}–${g.ast}` : k === 'fg' ? `${g.fg}/${g.fga}` : String(g[k]))) }
}

// ——— Youngest and oldest ———
export const AGE_WORDS: Record<string, string> = { pts30: 'a 30-point game', pts40: 'a 40-point game', pts50: 'a 50-point game', pts60: 'a 60-point game', td: 'a triple-double', td30: 'a 30-point triple-double', td40: 'a 40-point triple-double', trb20: 'a 20-rebound game', ast15: 'a 15-assist game', ast20: 'a 20-assist game', tp8: 'eight threes in a game', tp10: 'ten threes in a game', blk8: 'eight blocks in a game' }
const YEAR = 365.2425 * 86_400_000, years = (a: number) => `${Math.floor(a)} years, ${Math.floor((a % 1) * 365)} days`
const ageBoard = (id: string, old: boolean, words: string, test: (g: Game) => boolean): Board => ({
  id, group: 'Youngest and oldest', title: `${old ? 'Oldest' : 'Youngest'} with ${words}`, unit: '', phases: [3, 0, 1, 2], first: 3, since: SINCE, low: !old, note: `Each player’s ${old ? 'last' : 'first'} one. ${NOTE}`,
  rows: (o) => { const best = new Map<string, [number, Game]>(); for (const g of LISTED) { if (!inPhase(g, o.phase) || !test(g)) continue; const b = bioOf(g.id)?.born; if (!b) continue; const a = (Date.parse(g.date) - Date.parse(b)) / YEAR, had = best.get(g.id); if (!had || (old ? a > had[0] : a < had[0])) best.set(g.id, [a, g]) } return [...best].map(([id, [a, g]]) => ({ id, value: a, show: years(a), sub: at(g), g: null, avg: '', team: g.team, date: g.date, line: lineText(g) })) },
})
export const ageBoards: Board[] = Object.keys(AGE_WORDS).flatMap((k) => [false, true].map((old) => ageBoard(`${old ? 'oldest' : 'youngest'}-${k}`, old, AGE_WORDS[k], (AGE_GAMES as unknown as Record<string, (g: Game) => boolean>)[k])))
/** youngest-pts40-ast15: the same list for two or more statistics together. */
export function ageMixBoard(id: string): Board | null {
  const m = /^(youngest|oldest)-(.+)$/.exec(id), f = m && parseFeat(`feat-${m[2]}`); if (!m || !f || f.kind || f.rookie || Object.keys(f.min).length < 2 || !covered(f)) return null
  return ageBoard(id, m[1] === 'oldest', `a game of ${featWords(f)}`, (g) => meetsFeat(g, f))
}

// ——— Rookies ———
const ROOKIE: [FeatKey, number, string][] = [['pts', 30, 'points'], ['trb', 20, 'rebounds'], ['ast', 15, 'assists'], ['stl', 5, 'steals'], ['blk', 5, 'blocks'], ['tp', 8, 'threes']]
export const ROOKIE_MIN = Object.fromEntries(ROOKIE.map(([k, n]) => [k, n])) as Record<string, number>
export const rookieBoards: Board[] = [
  ...ROOKIE.map(([k, , w]): Board => ({ id: `rookie-${k}`, group: 'Rookies', title: `Most ${w} by a rookie in a season`, unit: CAT[k], phases: [0], since: seasonLabel({ stl: 1974, blk: 1974, tp: 1980, trb: 1951 }[k as string] ?? 1947), season: true, note: 'A player’s first NBA season. This season’s rookies are counted so far.', rows: () => [...ROWS, ...LIVE_ROWS].filter((r) => !r.phase && DEBUT.get(r.id) === r.end && r[k as 'pts']).map((r) => ({ id: r.id, value: r[k as 'pts'], show: r[k as 'pts'].toLocaleString('en-US'), sub: `${seasonLabel(r.end)}${r.end > LAST ? ', so far' : ''}`, g: r.g, avg: (r[k as 'pts'] / r.g).toFixed(1), end: r.end, team: r.team })) })),
  ...ROOKIE.map(([k, n, w]): Board => ({ ...featBoard(`feat-${k}${n}-rookie`)!, group: 'Rookies', title: `Rookie games with ${n} or more ${w}` })),
]

// ——— Teams ———
type TeamRow = [string, number, number, string, string, number, number, number, number]
type Run = [string, number, number, string, string]
const cuts = teamJson.cuts as unknown as Record<string, Record<string, number>>, TG = [...(teamJson.games as unknown as TeamRow[]), ...(fresh ? live.teamGames ?? [] : [])], RUNS = [...(teamJson.runs as unknown as Run[]), ...(fresh ? live.teamRuns ?? [] : [])]
const TEAM: [string, string, string, (r: TeamRow) => number][] = [['pts', 'Most points by a team in a game', 'points', (r) => r[5]], ['tp', 'Most threes by a team in a game', 'threes', (r) => r[7]], ['ast', 'Most assists by a team in a game', 'assists', (r) => r[8]], ['margin', 'Biggest wins', 'points', (r) => r[5] - r[6]]]
const T_NOTE = 'Counted from box scores since 2001–02, so older marks can be higher. Choose a franchise to see its own best.'
/** True when a team list still holds this night. Old franchise marks can be far below today’s best. */
export const teamListed = (k: string, team: string, own: boolean, v: number) => v >= (own ? cuts[k][team] ?? 0 : cuts[k].all)
export const teamBoards: Board[] = [
  ...TEAM.map(([k, title, unit, v]): Board => ({ id: `team-${k}`, group: 'Team records', title, unit, phases: [3, 0, 1], first: 3, since: SINCE, season: true, decades: true, team: true, note: T_NOTE, rows: (o) => TG.filter((r) => inside({ end: r[1] }, o) && (o.phase === 3 || r[2] === o.phase) && (!o.team || r[0] === o.team) && v(r) >= (o.team ? cuts[k][o.team] ?? 0 : cuts[k].all)).map((r) => ({ id: r[0], value: v(r), show: String(v(r)), sub: `${day(r[3])} against ${thenCode(r[4], r[1])}${r[2] ? ', playoffs' : ''}`, g: null, avg: '', end: r[1], team: r[0], date: r[3], line: `Final score ${r[5]}–${r[6]}` })) })),
  { id: 'team-streak', group: 'Team records', title: 'Longest winning runs', unit: 'wins in a row', phases: [0], since: SINCE, season: true, decades: true, team: true, note: `Regular season, inside one season. ${T_NOTE}`, rows: (o) => RUNS.filter((r) => inside({ end: r[1] }, o) && (o.team ? r[0] === o.team : r[2] >= cuts.streak.all)).map((r) => ({ id: r[0], value: r[2], show: String(r[2]), sub: `${day(r[3])} to ${day(r[4])}`, g: null, avg: '', end: r[1], team: r[0], date: r[3] })) },
]
