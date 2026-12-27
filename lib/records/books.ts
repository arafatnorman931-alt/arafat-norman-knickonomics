// Server-only: the Record Books. Each board is a rule applied to every player on file.
import finalsJson from '@/data/history/finals.json'
import idsJson from '@/data/nba-player-ids.json'
import { AWARD_WINNERS } from '@/lib/awards/winners'
import type { AwardId } from '@/lib/awards/types'
import { comboOfId, comboText, comboSince, meets, seasonLabel, statOf, valueOf, type Field, type Line, type SeasonRow } from '@/lib/history/engine'
import { FIRST, INDEX, LAST, LIVE_ROWS, PER_RANKED, ROWS, THROUGH, bioOf, defaults, leaders, playerOf, publishedPlayoff, rowsOf, seasonGames, seasonTops, shortInPlayoffs } from '@/lib/history/store'
import { CODES } from '@/lib/players/search.mjs'
import { featBoard, ageMixBoard, gameRow, ageBoards, rookieBoards, teamBoards, LISTED } from '@/lib/records/feats'
import type { Feat } from '@/lib/records/links'
import { uniqueRule } from '@/lib/records/unique'
import { BEST_RUNS, COUNTS, COUNT_KEYS, EVENTS, FINALS_KEYS, KNOWN, MARKS, TEAM_KEYS, TEAM_TOTALS, careerList, count, n0, ord, rankOf } from '@/lib/records/store'
import { TD_FLOOR } from '@/lib/records/engine.mjs'
import { CAT, RUN, longDay } from '@/lib/records/words'
import { OFFICIAL_MEMBER_SEASONS } from '@/lib/shooting/history'

export type Phase = 0 | 1 | 2 | 3
export type BoardRow = { id: string; value: number; show: string; sub: string; g: number | null; avg: string; end?: number; team?: string; /** The day it happened. */ date?: string; /** The first of several. */ first?: string; /** The full line. */ line?: string; rank: number; behind: number | null; move: number | null }
export type Raw = Omit<BoardRow, 'rank' | 'behind' | 'move'>
export type Board = { id: string; group: string; title: string; unit: string; phases: Phase[]; since: string; rule?: string; tag?: 'Estimated'; season?: boolean; decades?: boolean; teams?: boolean; low?: boolean; note?: string; /** Opens on these games when none are asked for. */ first?: Phase; /** The rule, for lists of games. */ feat?: Feat; /** Rows are teams. */ team?: boolean; /** Everyone past a mark. */ over?: { field: Field; mark: number }; rows: (o: Opts) => Raw[] }
export type Opts = { phase: Phase; from: number; to: number; team: string }

export const franchise = (c: string) => Object.entries(CODES as Record<string, string[]>).find(([, l]) => l.includes(c))?.[0] ?? c
const span = (ends: number[]) => (ends.length ? `${Math.min(...ends) - 1}–${Math.max(...ends)}` : '')
const spans = new Map<string, string>()
export const careerYears = (id: string) => { let s = spans.get(id); if (s === undefined) { s = span([...rowsOf(id, 0), ...LIVE_ROWS.filter((r) => r.id === id)].map((r) => r.end)); if (liveBy.has(id)) s = s.replace(/–.*/, ' to now'); spans.set(id, s) } return s }
const liveBy = new Map(LIVE_ROWS.map((r) => [r.id, r]))

// ——— Career totals for any phase, window and franchise ———
const sums = new Map<string, Map<string, Line>>()
function totals(o: Opts): Map<string, Line> {
  const key = [o.phase, o.from, o.to].join(); const had = sums.get(key); if (had) return had
  const out = new Map<string, Line>()
  if (o.phase === 2) { for (const [id, r] of COUNTS) if (r[3] && r[4]) { const v = Object.fromEntries(FINALS_KEYS.map((k, i) => [k, (r[4] as number[])[i]])); out.set(id, { ...v, g: r[3][0], orb: null, drb: null, pf: null } as unknown as Line) } }
  else for (const r of [...ROWS, ...LIVE_ROWS] as SeasonRow[]) {
    if ((o.phase !== 3 && r.phase !== o.phase) || r.end < o.from || r.end > o.to) continue
    const t = out.get(r.id) as unknown as Record<string, number | null> | undefined
    if (!t) out.set(r.id, { ...r }); else for (const k of ['g', 'min', 'pts', 'trb', 'ast', 'stl', 'blk', 'tov', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta', 'orb', 'drb'] as Field[]) { const v = r[k]; if (v !== null && v !== undefined) t[k] = (t[k] ?? 0) + v }
  }
  if (sums.size > 60) sums.clear()
  sums.set(key, out); return out
}
/** The same totals without playoff careers that cannot be added up. A published total stands in where there is one. */
function whole(o: Opts, k: Field): [string, Line][] {
  const l = [...totals(o)]
  if (o.phase !== 1 && o.phase !== 3) return l
  const full = o.from <= FIRST && o.to >= LAST
  return l.flatMap(([id, x]): [string, Line][] => {
    if (!shortInPlayoffs(id, k, o.from, o.to)) return [[id, x]]
    const told = full ? publishedPlayoff(id, k) : null
    if (told === null) return []
    return [[id, { ...x, [k]: told + (o.phase === 3 ? rowsOf(id, 0).reduce((a, r) => a + (r[k] ?? 0), 0) : 0) }]]
  })
}
const MIN_G = { 0: 400, 1: 25, 2: 5, 3: 400 }
const dec = (n: number) => n.toFixed(1)
const base = (id: string, value: number, show: string, g: number | null = null, avg = '', sub = ''): Raw => ({ id, value, show, sub, g, avg })
const career = (id: string, field: Field, title: string, group = 'Career totals', since = 1947): Board => ({
  id, group, title, unit: CAT[field] ?? title.toLowerCase(), phases: [0, 1, 2, 3], since: seasonLabel(since), decades: true, teams: field in { pts: 1, ast: 1, trb: 1, stl: 1, blk: 1, tp: 1, g: 1 },
  rows: (o) => o.team && TEAM_TOTALS[o.team] && o.phase === 0
    ? TEAM_TOTALS[o.team].map((r) => { const v = Number(r[TEAM_KEYS.indexOf(field)]), g = Number(r[TEAM_KEYS.indexOf('g')]); return base(String(r[0]), v, n0(v), g, field === 'g' ? '' : dec(v / g)) })
    : [...whole(o, field)].map(([i, l]) => base(i, l[field] ?? 0, n0(l[field] ?? 0), l.g, field === 'g' ? '' : dec((l[field] ?? 0) / l.g))),
})
const average = (id: string, field: Field, title: string, group: string): Board => ({ id, group, title, unit: 'a game', phases: [0, 1, 2, 3], since: seasonLabel(statOf(field).since), decades: true, rule: 'At least 400 regular-season games, 25 in the playoffs or 5 in the Finals (100 inside one decade)', rows: (o) => { const need = o.from > 1947 || o.to < THROUGH ? Math.min(100, MIN_G[o.phase]) : MIN_G[o.phase]; return [...totals(o)].filter(([, l]) => l.g >= need).map(([i, l]) => base(i, (l[field] ?? 0) / l.g, dec((l[field] ?? 0) / l.g), l.g, '', `${n0(l[field] ?? 0)} in all`)) } })
const percent = (id: string, stat: string, title: string, group = 'Shooting'): Board => ({ id, group, title, unit: '', phases: [0, 1], since: seasonLabel(statOf(stat).since), decades: true, rule: `${n0(statOf(stat).careerMin!)} makes in a career, ${statOf(stat).playoffMin} in the playoffs (a quarter of that inside one decade)`, rows: (o) => leaders({ ...defaults, stat, phase: o.phase as 0 | 1, from: o.from, to: o.to }).map((r) => base(r.id, r.value, `${(r.value * 100).toFixed(1)}%`, r.line.g, '', `${n0(r.line[statOf(stat).made!]!)} makes`)) })
const season = (id: string, stat: string, mode: 'total' | 'pergame', title: string, group: string): Board => ({ id, group, title, unit: '', phases: [0, 1], since: seasonLabel(statOf(stat).since), season: true, decades: true, teams: false, rule: mode === 'pergame' && statOf(stat).kind === 'count' ? 'At least 70% of the season’s games, or 5 in the playoffs' : statOf(stat).kind === 'pct' ? `${statOf(stat).seasonMin} makes in 82 games, prorated` : undefined, note: mode === 'total' ? 'Finished seasons, plus this season’s totals so far.' : 'Finished seasons only.', rows: (o) => [...(mode === 'total' && !o.phase && o.to > LAST ? LIVE_ROWS.map((r) => ({ id: r.id, value: r[stat as 'pts'] ?? 0, line: r as Line, end: r.end, team: r.team })) : []), ...leaders({ ...defaults, scope: 'season', stat, mode, phase: o.phase as 0 | 1, from: o.from, to: Math.min(o.to, LAST), team: '' })].map((r) => ({ ...base(r.id, r.value, statOf(stat).kind === 'pct' ? `${(r.value * 100).toFixed(1)}%` : mode === 'total' ? n0(r.value) : dec(r.value), r.line.g, mode === 'total' ? dec((valueOf(statOf(stat), r.line, 'pergame') ?? 0)) : '', `${seasonLabel(r.end!)}${r.end! > LAST ? ', so far' : ''}`), end: r.end!, team: r.team })) })
const GAME_NOTE = 'Counted game by game from 2001–02 on, because no open source has every earlier box score. Careers that began before then are missing their early games.'
const counted = (key: string, title: string, group: string, note = GAME_NOTE): Board => ({ id: key, group, title, unit: CAT[key], phases: [0, 1, 2, 3], since: '2001–02', note, rows: (o) => [...COUNTS].map(([id, r]) => { const at = (p: 0 | 1 | 2) => count(id, key, p), g = (p: 0 | 1 | 2) => (r[(p + 1) as 1] ? (r[(p + 1) as 1] as number[])[0] : 0); const v = o.phase === 3 ? at(0) + at(1) : at(o.phase as 0), n = o.phase === 3 ? g(0) + g(1) : g(o.phase as 0); return base(id, v, n0(v), n, n ? `${((100 * v) / n).toFixed(1)}% of games` : '', KNOWN.has(id) ? '' : 'Earlier games not counted') }) })
const HIGH_MIN = { pts: 40, trb: 20, ast: 17, stl: 7, blk: 8, tp: 9, ft: 18, fg: 18 }, TEAM_MIN = { pts: 30, trb: 20, ast: 15, stl: 5, blk: 5, tp: 7, ft: 18, fg: 15 }
const high = (key: keyof typeof HIGH_MIN, title: string, group: string): Board => ({
  id: `high-${key}`, group, title, unit: CAT[key], phases: [0, 1, 2], since: '2001–02, plus the all-time record', season: true, note: `Every game since 2001–02 with ${{ pts: '40 points', trb: '20 rebounds', ast: '17 assists', stl: '7 steals', blk: '8 blocks', tp: '9 threes', ft: '18 free throws', fg: '18 field goals' }[key]} or more${TEAM_MIN[key] < HIGH_MIN[key] ? ` (${TEAM_MIN[key]} when one franchise is chosen)` : ''}, plus the NBA record. Famous games between the two are missing.`,
  rows: (o) => {
    const min = (o.team ? TEAM_MIN : HIGH_MIN)[key], own = LISTED.filter((g) => g[key] >= min && (o.phase === 0 ? g.phase === 0 : o.phase === 1 ? g.phase > 0 : g.phase === 2)).map((g) => gameRow(g, key))
    const mark = MARKS.games.find((m) => m[0] === key)
    const old = o.phase === 0 ? (mark?.[2] ?? []).filter(([, d]) => d < '2001-10').map(([id, d, opp]) => ({ ...base(id, mark![1], String(mark![1]), null, '', `${longDay(d, { month: 'short', day: 'numeric', year: 'numeric' })} against ${opp}`), date: d, end: Number(d.slice(0, 4)) + (Number(d.slice(5, 7)) > 8 ? 1 : 0) })) : []
    return [...old, ...own].filter((x) => x.end! >= o.from && x.end! <= o.to)
  },
  decades: true,
})
const run = (key: string, group: string): Board => ({ id: `run-${key}`, group, title: `Most straight games with ${RUN[key]}`, unit: 'games in a row', phases: [0], since: '2001–02, plus published records', note: `Regular-season games he played. Each player’s longest run, counted from 2001–02 on, plus the longest earlier runs that have been published. Other earlier runs are missing.${MARKS.streaks.find((x) => x[0] === key) ? ` The NBA record is ${MARKS.streaks.find((x) => x[0] === key)![1]}, by ${playerOf(MARKS.streaks.find((x) => x[0] === key)![2])!.name}.` : ''}`, rows: () => { const old = MARKS.streaks.filter((x) => x[0] === key), top = new Map(old.map((x) => [x[2], x[1]])); return [...old.filter(([, n, id]) => n >= (BEST_RUNS[key].find((r) => r[0] === id)?.[1][0] ?? 0)).map(([, n, id, y]) => base(id, n, n0(n), null, '', y)), ...BEST_RUNS[key].filter(([id, [n]]) => n > (top.get(id) ?? 0)).map(([id, [n, a, b]]) => base(id, n, n0(n), null, '', `${longDay(a, { month: 'short', year: 'numeric' })} to ${longDay(b, { month: 'short', year: 'numeric' })}`))] } })

// ——— Awards ———
const tally = (list: { id: string; end: number }[]) => { const m = new Map<string, number[]>(); for (const x of list) if (x.id) m.set(x.id, [...(m.get(x.id) ?? []), x.end]); return m }
const some = (ends: number[]) => (ends.length <= 4 ? [...ends].sort((a, b) => a - b).map(seasonLabel).join(', ') : `${seasonLabel(Math.min(...ends))} to ${seasonLabel(Math.max(...ends))}`)
const honor = (id: string, title: string, list: () => { id: string; end: number }[], since: string, note?: string, group = 'Awards and honors'): Board => ({ id, group, title, unit: '', phases: [0], since, note, decades: true, rows: (o) => [...tally(list().filter((x) => x.end >= o.from && x.end <= o.to))].map(([i, e]) => base(i, e.length, String(e.length), null, '', some(e))) })
const won = (a: AwardId, tier?: number) => () => (AWARD_WINNERS[a] ?? []).filter((w) => !tier || w.tier === tier).map((w) => ({ id: w.id, end: w.end }))
/** Everyone who played for the champions in the playoffs. The first three titles have no playoff lines, so the season roster is used. */
export const FINALS_TEAMS = (finalsJson.rows as unknown as [number, string, string][])
const onTeam = (which: 1 | 2) => FINALS_TEAMS.flatMap((f) => { const end = f[0], t = f[which] as string; return ROWS.filter((r) => r.end === end && r.phase === (end < 1950 ? 0 : 1) && r.team === t).map((r) => ({ id: r.id, end })) })
export const CHAMPIONS = onTeam(1), RUNNERS_UP = onTeam(2)
const titles = (k: string) => [...(seasonTops.get(k) ?? [])].flatMap(([id, ys]) => ys.map((end) => ({ id, end })))
const TITLE_NOTE = 'ABO applies one rule to every season: the best average among players in at least 70% of the games. Before 1969–70 the league used totals, so a few official titles differ.'
/** Longest run of seasons in a row; a season that never happened does not break it. */
function straight(ends: number[], skip: number[] = []): number[] {
  let best: number[] = [], now: number[] = []
  for (const e of [...new Set(ends)].sort((a, b) => a - b)) { let p = e - 1; while (skip.includes(p)) p--; now = now.length && now[now.length - 1] === p ? [...now, e] : [e]; if (now.length > best.length) best = now }
  return best
}
const streakOf = (id: string, title: string, list: () => { id: string; end: number }[], since: string, skip: number[] = [], note?: string): Board => ({ id, group: 'Longevity and age', title, unit: 'seasons in a row', phases: [0], since, note, rows: () => [...tally(list())].map(([i, e]) => { const s = straight(e, skip); return base(i, s.length, String(s.length), null, '', `${seasonLabel(s[0])} to ${seasonLabel(s[s.length - 1])}`) }) })
const stars = () => INDEX.flatMap((p) => (bioOf(p.id)?.stars ?? []).map((end) => ({ id: p.id, end })))
const STAR_NOTE = 'Everyone picked, including players who did not play. Checked against the published list for all players with three or more selections. A few with one or two before 2002 can be one short.'
const scoring = (n: number) => () => ROWS.filter((r) => !r.phase && r.pts / r.g >= n && r.g >= 0.5 * seasonGames(r.end)).map((r) => ({ id: r.id, end: r.end }))
const slugs = idsJson.ids as Record<string, number>
const club5049 = () => OFFICIAL_MEMBER_SEASONS.flatMap((m) => (slugs[m.id] ? [{ id: String(slugs[m.id]), end: Number(m.season.slice(0, 4)) + 1 }] : []))

// ——— Milestones by age and speed ———
const year = 31_556_952_000
export function milestone(field: Field, mark: number, phase: 0 | 1 = 0) {
  const out: { id: string; end: number; age: number | null; games: number }[] = [], ids = [...totals({ phase, from: 1947, to: THROUGH, team: '' })].filter(([, l]) => (l[field] ?? 0) >= mark).map(([id]) => id)
  for (const id of ids) {
    let t = 0, g = 0; const born = bioOf(id)?.born
    for (const r of [...rowsOf(id, phase), ...(!phase && liveBy.has(id) ? [liveBy.get(id)!] : [])]) { const v = r[field] ?? 0; if (t + v >= mark) { const part = (mark - t) / v; out.push({ id, end: r.end, age: born ? (Date.parse(`${r.end - 1}-10-22`) + part * 173 * 86_400_000 - Date.parse(born)) / year : null, games: Math.round(g + part * r.g) }); break } t += v; g += r.g }
  }
  return out
}
const AGE_NOTE = 'The exact day is unknown for older players, so ABO places the mark inside that season by how much of his total he needed. Ages can be off by a few weeks.'
const ageText = (a: number) => `${Math.floor(a)} years, ${Math.floor((a % 1) * 12)} ${Math.floor((a % 1) * 12) === 1 ? 'month' : 'months'}`
const miles = (field: Field, mark: number): Board[] => [
  { id: `young-${field}-${mark}`, group: 'Longevity and age', title: `Youngest to ${n0(mark)} ${CAT[field]}`, unit: '', phases: [0], since: seasonLabel(statOf(field).since), tag: 'Estimated', low: true, note: AGE_NOTE, rows: () => milestone(field, mark).filter((x) => x.age).map((x) => base(x.id, x.age!, ageText(x.age!), null, '', seasonLabel(x.end))) },
  { id: `old-${field}-${mark}`, group: 'Longevity and age', title: `Oldest to ${n0(mark)} ${CAT[field]}`, unit: '', phases: [0], since: seasonLabel(statOf(field).since), tag: 'Estimated', note: AGE_NOTE, rows: () => milestone(field, mark).filter((x) => x.age).map((x) => base(x.id, x.age!, ageText(x.age!), null, '', seasonLabel(x.end))) },
  { id: `fast-${field}-${mark}`, group: 'Longevity and age', title: `Fewest games to ${n0(mark)} ${CAT[field]}`, unit: 'games', phases: [0], since: seasonLabel(statOf(field).since), tag: 'Estimated', low: true, note: 'Games are exact at the end of each season and estimated inside it, assuming an even pace.', rows: () => milestone(field, mark).map((x) => base(x.id, x.games, n0(x.games), null, '', seasonLabel(x.end))) },
]
const byAge = (id: string, title: string, key: (r: SeasonRow) => number | null, word: (n: number) => string, field: 'pts' | 'trb' | 'ast'): Board => ({ id, group: 'Longevity and age', title, unit: 'a game', phases: [0], since: seasonLabel(statOf(field).since), season: true, low: true, rule: 'At least 70% of the season’s games', note: 'The best season on file at each one.', rows: () => { const best = new Map<number, SeasonRow>(); for (const r of ROWS) { if (r.phase || r.g < 0.7 * seasonGames(r.end)) continue; const k = key(r); if (k === null) continue; const b = best.get(k); if (!b || (r[field] ?? 0) / r.g > (b[field] ?? 0) / b.g) best.set(k, r) } return [...best].sort((a, b) => a[0] - b[0]).map(([k, r]) => ({ ...base(r.id, k, dec((r[field] ?? 0) / r.g), r.g, '', `${word(k)}, ${seasonLabel(r.end)}`), end: r.end, team: r.team })) } })
const ageIn = (r: SeasonRow) => { const b = bioOf(r.id)?.born; return b ? Math.floor((Date.parse(`${r.end}-02-01`) - Date.parse(b)) / year) : null }
const yearNo = (r: SeasonRow) => rowsOf(r.id, 0).findIndex((x) => x.end === r.end) + 1

// ——— Clubs ———
type Club = { id: string; name: string; needs: Partial<Record<Field, number>> }
export const CLUBS: Club[] = [
  ...[10000, 20000, 25000, 30000, 35000, 40000].map((n) => ({ id: `club-pts-${n}`, name: `${n0(n)}-point club`, needs: { pts: n } })),
  { id: 'club-ast-10000', name: '10,000-assist club', needs: { ast: 10000 } }, { id: 'club-trb-10000', name: '10,000-rebound club', needs: { trb: 10000 } },
  { id: 'club-tp-3000', name: '3,000-three club', needs: { tp: 3000 } }, { id: 'club-tp-4000', name: '4,000-three club', needs: { tp: 4000 } },
  { id: 'club-30k-10k', name: '30,000 points and 10,000 assists', needs: { pts: 30000, ast: 10000 } }, { id: 'club-20k-10k', name: '20,000 points and 10,000 rebounds', needs: { pts: 20000, trb: 10000 } },
  { id: 'club-20-10-5', name: '20,000 points, 10,000 rebounds and 5,000 assists', needs: { pts: 20000, trb: 10000, ast: 5000 } }, { id: 'club-20-5-5', name: '20,000 points, 5,000 rebounds and 5,000 assists', needs: { pts: 20000, trb: 5000, ast: 5000 } },
  { id: 'club-2k-1k', name: '2,000 steals and 1,000 blocks', needs: { stl: 2000, blk: 1000 } },
]
const inClub = (l: Line, needs: Club['needs']) => (Object.entries(needs) as [Field, number][]).every(([k, n]) => (l[k] ?? 0) >= n)
const all = () => totals({ phase: 0, from: 1947, to: THROUGH, team: '' })
/** Combinations worth a name, found by the computer: at least three statistics, at most five members, one of them still playing. */
let found: Club[] | null = null
const NICE: [Field, number, number][] = [['pts', 10000, 5000], ['trb', 5000, 2500], ['ast', 5000, 2500], ['stl', 1000, 500], ['blk', 1000, 500], ['tp', 1000, 500]]
export function discovered(): Club[] {
  if (found) return found
  const out = new Map<string, Club & { n: number; w: number }>(), lines = [...all()]
  for (const [id, l] of lines) {
    if (!playerOf(id)?.active || l.pts < 10000) continue
    const have = NICE.flatMap(([k, a, s]) => { const v = l[k] ?? 0; return v < a ? [] : [[k, a + Math.floor((v - a) / s) * s] as [Field, number]] })
    let best: (Club & { n: number; w: number }) | null = null
    for (let i = 0; i < have.length; i++) for (let j = i + 1; j < have.length; j++) for (let k = j + 1; k < have.length; k++) {
      const needs = Object.fromEntries([have[i], have[j], have[k]]) as Club['needs'], n = lines.filter(([, x]) => inClub(x, needs)).length
      if (n > 5) continue
      const c = { id: `found-${Object.entries(needs).map(([a, b]) => a + b).join('-')}`, name: '', needs, n, w: n }
      if (!best || c.n < best.n) best = c
    }
    if (best) out.set(best.id, best)
  }
  found = [...out.values()].sort((a, b) => a.n - b.n).map(({ id, needs }) => ({ id, needs, name: Object.entries(needs).map(([k, n]) => `${n0(n!)} ${CAT[k]}`).join(', ').replace(/, ([^,\d][^,]*|\d[^ ]* [^,]*)$/, ' and $1') }))
  return found
}
const clubBoard = (c: Club): Board => { const lead = Object.keys(c.needs)[0] as Field; return { id: c.id, group: c.id.startsWith('found') ? 'Clubs found by ABO' : 'Exclusive clubs', title: c.name, unit: CAT[lead], phases: [0], since: seasonLabel(Math.max(...(Object.keys(c.needs) as Field[]).map((k) => statOf(k).since))), rows: () => [...all()].filter(([, l]) => inClub(l, c.needs)).map(([id, l]) => base(id, l[lead] ?? 0, n0(l[lead] ?? 0), l.g, '', (Object.keys(c.needs) as Field[]).slice(1).map((k) => `${n0(l[k] ?? 0)} ${CAT[k]}`).join(', '))) } }
/** Every club one player belongs to, smallest first. */
export function clubsOf(id: string) {
  const l = all().get(id); if (!l) return []
  return [...CLUBS, ...discovered()].filter((c) => inClub(l, c.needs)).map((c) => ({ id: c.id, name: c.name, size: [...all()].filter(([, x]) => inClub(x, c.needs)).length })).sort((a, b) => a.size - b.size)
}

// ——— Lists made when a statement needs them ———
const DAYS = new Map<string, string>()
for (const e of EVENTS) if (e.k === 'mile') DAYS.set([e.c, e.p, e.m, e.id].join(), e.d)
const SUM_FIELDS = ['pts', 'trb', 'ast', 'stl', 'blk', 'tp', 'fg', 'ft', 'g', 'min']
/** over-pts-30000: everyone who has reached a round number, and when. */
function overBoard(id: string): Board | null {
  const m = /^over-([a-z]+)-(\d{2,6})$/.exec(id); if (!m || !SUM_FIELDS.includes(m[1])) return null
  const field = m[1] as Field, mark = Number(m[2]), w = CAT[field]
  return { id, group: 'Exclusive clubs', title: `Everyone with ${n0(mark)} career ${w}`, unit: w, phases: [0, 1], since: seasonLabel(statOf(field).since), over: { field, mark }, note: 'Exact days are known from 2001–02 on. Before that, ABO shows the season.',
    rows: (o) => { const when = new Map(milestone(field, mark, o.phase as 0 | 1).map((x) => [x.id, x])); return whole(o, field).filter(([, l]) => (l[field] ?? 0) >= mark).map(([i, l]) => { const x = when.get(i), d = DAYS.get([field, o.phase, mark, i].join()); return { ...base(i, l[field]!, n0(l[field]!), l.g, field === 'g' ? '' : dec(l[field]! / l.g), d ? `Got there on ${longDay(d, { month: 'short', day: 'numeric', year: 'numeric' })}` : x ? `Got there in ${seasonLabel(x.end)}` : ''), ...(d ? { date: d } : x ? { date: `${x.end - 1}-12-31` } : {}) } }) } }
}
/** with-pts30000-ast5000: everyone who has all of these career totals. */
function withBoard(id: string): Board | null {
  const [head, ...l] = id.split('-'); if (head !== 'with' || !l.length || l.length > 5) return null
  const needs: Club['needs'] = {}
  for (const x of l) { const m = /^([a-z]+)(\d{2,6})$/.exec(x); if (!m || !SUM_FIELDS.includes(m[1]) || needs[m[1] as Field]) return null; needs[m[1] as Field] = Number(m[2]) }
  const t = Object.entries(needs).map(([k, n]) => `${n0(n!)} ${CAT[k]}`)
  return { ...clubBoard({ id, name: `Everyone with ${t.length > 1 ? `${t.slice(0, -1).join(', ')} and ${t.at(-1)}` : t[0]} in a career`, needs }), group: 'Exclusive clubs' }
}
/** both-10-pts-ast: everyone in the top N of two career lists today. */
function bothBoard(id: string): Board | null {
  const m = /^both-(\d{1,3})-([a-z]+)-([a-z]+)$/.exec(id); if (!m || !SUM_FIELDS.includes(m[2]) || !SUM_FIELDS.includes(m[3]) || m[2] === m[3] || Number(m[1]) > 100) return null
  const n = Number(m[1]), [a, b] = [m[2], m[3]]
  return { id, group: 'Exclusive clubs', title: `In the all-time top ${n} in both ${CAT[a]} and ${CAT[b]}`, unit: '', phases: [0], since: seasonLabel(Math.max(statOf(a).since, statOf(b).since)), low: true, note: 'Where they stand today. Players who were in both and have since been passed are not here.', rows: () => careerList(a).filter((x) => x.rank <= n && (rankOf(x.id, b)?.rank ?? 9999) <= n).map((x) => { const y = rankOf(x.id, b)!; return base(x.id, x.rank + y.rank, `${ord(x.rank)} and ${ord(y.rank)}`, null, '', `${n0(x.value)} ${CAT[a]}, ${n0(y.value)} ${CAT[b]}`) }) }
}
/** combo-pts25-trb10-ast5: every full season with these averages. */
function comboBoard(id: string): Board | null {
  const c = comboOfId(id); if (!c) return null
  const words = comboText(c)
  return { id, group: 'Season averages', title: `Seasons averaging ${words}`, unit: '', phases: [0], since: seasonLabel(comboSince(c)), season: true, decades: true, rule: 'At least 70% of the season’s games', note: 'Finished seasons only.', rows: (o) => ROWS.filter((r) => !r.phase && r.end >= o.from && r.end <= o.to && r.g >= Math.ceil((58 * seasonGames(r.end)) / 82) && meets(r, c)).map((r) => ({ ...base(r.id, r.pts / r.g, dec(r.pts / r.g), r.g, '', seasonLabel(r.end)), end: r.end, team: r.team, line: averages(r) })) }
}
const averages = (r: Line) => [[r.pts, 'points'], [r.trb, 'rebounds'], [r.ast, 'assists'], [r.stl, 'steals'], [r.blk, 'blocks']].filter(([v]) => v !== null).map(([v, w]) => `${dec(Number(v) / r.g)} ${w}`).join(', ') + (r.fga ? `, ${((100 * r.fg) / r.fga).toFixed(1)}% shooting` : '')
/** one-p40: the seasons behind a One of a Kind entry. */
function oneBoard(id: string): Board | null {
  const u = id.startsWith('one-') ? uniqueRule(id.slice(4)) : null; if (!u) return null
  return { id, group: 'Season averages', title: `Everyone who ever ${u.what}`, unit: '', phases: [0], since: u.since ?? '1946–47', season: true, rule: '20 games in the season', rows: () => u.seasons().map((r) => ({ ...base(r.id, r.ppg, dec(r.ppg), r.g, '', `${seasonLabel(r.end)}${r.live ? ', so far' : ''}`), end: r.end, team: r.team, line: averages(r) })) }
}
const perBoard: Board = { id: 'season-per', group: 'Season averages', title: 'Best seasons by PER', unit: '', phases: [0], since: '1977–78', season: true, decades: true, rule: '1,500 minutes per 82 games, prorated', note: 'Player efficiency rating, worked out by ABO. The league average is always 15. Finished seasons only.', rows: (o) => PER_RANKED.filter((x) => x.row.end >= o.from && x.row.end <= o.to).map((x) => ({ ...base(x.row.id, x.value, dec(x.value), x.row.g, '', seasonLabel(x.row.end)), end: x.row.end, team: x.row.team, line: averages(x.row) })) }

const TD: Board = { id: 'td', group: 'Career totals', title: 'Most triple-doubles', unit: 'triple-doubles', phases: [0, 1, 2, 3], since: '1946–47', note: `The all-time order is complete down to ${TD_FLOOR}: published totals for careers that began before 2001–02, ABO’s own count for everyone since. Playoff and Finals counts start in 2001–02.`, rows: (o) => { if (o.phase) return counted('td', '', '').rows(o); const old = new Map(MARKS.tripleDoubles.rows), out = new Map(old); for (const id of KNOWN) { const v = count(id, 'td', 0); if (v) out.set(id, v) } const l = all(); return [...out].filter(([, v]) => v >= TD_FLOOR).map(([id, v]) => base(id, v, n0(v), l.get(id)?.g ?? null, l.get(id) ? `${((100 * v) / l.get(id)!.g).toFixed(1)}% of games` : '')) } }
const T = 'Career totals', SC = 'Scoring', SH = 'Shooting', PL = 'Playmaking', DF = 'Defense', AW = 'Awards and honors', LG = 'Longevity and age'
export const BOARDS: Board[] = [
  career('pts', 'pts', 'Most points'), career('ast', 'ast', 'Most assists'), career('trb', 'trb', 'Most rebounds', T, 1951),
  { ...career('orb', 'orb', 'Most offensive rebounds', T, 1974), phases: [0, 1, 3], unit: 'offensive rebounds', note: 'Through the last finished season. The daily file does not split rebounds.' }, { ...career('drb', 'drb', 'Most defensive rebounds', T, 1974), phases: [0, 1, 3], unit: 'defensive rebounds', note: 'Through the last finished season. The daily file does not split rebounds.' },
  career('stl', 'stl', 'Most steals', T, 1974), career('blk', 'blk', 'Most blocks', T, 1974), career('tp', 'tp', 'Most three-pointers made', T, 1980), { ...career('tpa', 'tpa', 'Most three-pointers attempted', T, 1980), unit: 'attempts' }, career('fg', 'fg', 'Most field goals made'), career('ft', 'ft', 'Most free throws made'), career('g', 'g', 'Most games played'), career('min', 'min', 'Most minutes played', T, 1952),
  counted('w', 'Most games won', T), counted('dd', 'Most double-doubles', T), TD,
  ...(['p20', 'p25', 'p30', 'p35', 'p40', 'p45', 'p50', 'p60', 'p70'] as const).map((k) => counted(k, `Most ${CAT[k]}`, SC)),
  average('avg-pts', 'pts', 'Highest career scoring average', SC), season('season-avg-pts', 'pts', 'pergame', 'Highest scoring average in a season', SC), season('season-pts', 'pts', 'total', 'Most points in a season', SC), high('pts', 'Most points in a game', SC), run('x20', SC), run('x25', SC), run('x30', SC), run('x10', SC), honor('titles-pts', 'Most scoring titles', () => titles('pts'), '1946–47', TITLE_NOTE, SC),
  counted('t5', 'Most games with five or more threes', SH), counted('t10', 'Most games with ten or more threes', SH), high('tp', 'Most three-pointers in a game', SH), season('season-tp', 'tp', 'total', 'Most three-pointers in a season', SH), run('x3', SH), percent('pct-tp', 'tpPct', 'Highest three-point percentage'), percent('pct-ts', 'ts', 'Highest true shooting percentage'), percent('pct-fg', 'fgPct', 'Highest field goal percentage'), percent('pct-ft', 'ftPct', 'Highest free throw percentage'), honor('club-504090', 'Most 50–40–90 seasons', club5049, '1979–80', undefined, SH),
  counted('a10', 'Most games with ten or more assists', PL), counted('a15', 'Most games with 15 or more assists', PL), counted('a20', 'Most games with 20 or more assists', PL), high('ast', 'Most assists in a game', PL), season('season-ast', 'ast', 'total', 'Most assists in a season', PL), average('avg-ast', 'ast', 'Highest career assists average', PL), honor('titles-ast', 'Most assists titles', () => titles('ast'), '1946–47', TITLE_NOTE, PL), counted('pa', 'Most points and assists double-doubles', PL), run('xtd', PL), run('xdd', PL),
  counted('b5', 'Most games with five or more blocks', DF), counted('b10', 'Most games with ten or more blocks', DF), counted('s5', 'Most games with five or more steals', DF), counted('r20', 'Most games with 20 or more rebounds', DF), high('blk', 'Most blocks in a game', DF), high('stl', 'Most steals in a game', DF), high('trb', 'Most rebounds in a game', DF), season('season-blk', 'blk', 'total', 'Most blocks in a season', DF), season('season-stl', 'stl', 'total', 'Most steals in a season', DF), season('season-trb', 'trb', 'total', 'Most rebounds in a season', DF), average('avg-trb', 'trb', 'Highest career rebounding average', DF),
  honor('dpoy', 'Most Defensive Player of the Year awards', won('dpoy'), '1982–83', undefined, DF), honor('all-defensive', 'Most All-Defensive Team selections', won('all-defensive'), '1968–69', undefined, DF), honor('titles-trb', 'Most rebounding titles', () => titles('trb'), '1950–51', TITLE_NOTE, DF), honor('titles-blk', 'Most blocks titles', () => titles('blk'), '1973–74', TITLE_NOTE, DF), honor('titles-stl', 'Most steals titles', () => titles('stl'), '1973–74', TITLE_NOTE, DF),
  honor('rings', 'Most NBA championships', () => CHAMPIONS, '1946–47', 'Players who appeared in the playoffs for the champions (the regular season for the first three titles). Someone who got a ring without a playoff game is not counted.'), honor('mvp', 'Most MVP awards', won('mvp'), '1955–56'), honor('fmvp', 'Most Finals MVP awards', won('fmvp'), '1968–69'), honor('stars', 'Most All-Star selections', stars, '1950–51', STAR_NOTE), honor('all-nba', 'Most All-NBA selections', won('all-nba'), '1946–47'), honor('all-nba-1', 'Most All-NBA First Team selections', won('all-nba', 1), '1946–47'), honor('all-defensive-1', 'Most All-Defensive First Team selections', won('all-defensive', 1), '1968–69'),
  honor('smoy', 'Most Sixth Man of the Year awards', won('smoy'), '1982–83'), honor('mip', 'Every Most Improved Player', won('mip'), '1985–86'), honor('roy', 'Every Rookie of the Year', won('roy'), '1952–53'), honor('all-rookie', 'Every All-Rookie Team player', won('all-rookie'), '1962–63'), honor('all-rookie-1', 'Every All-Rookie First Team player', won('all-rookie', 1), '1962–63'), honor('clutch', 'Every Clutch Player of the Year', won('clutch'), '2022–23'), honor('cup-mvp', 'Every NBA Cup MVP', won('cup-mvp'), '2023–24'), honor('asmvp', 'Most All-Star Game MVP awards', () => MARKS.allStarMvp.rows.map(([end, id]) => ({ id, end })), '1950–51'),
  { id: 'seasons', group: LG, title: 'Most seasons played', unit: 'seasons', phases: [0], since: '1946–47', rows: () => [...new Set([...ROWS.filter((r) => !r.phase), ...LIVE_ROWS].map((r) => r.id))].map((id) => { const n = new Set([...rowsOf(id, 0).map((r) => r.end), ...(liveBy.has(id) ? [liveBy.get(id)!.end] : [])]).size; return base(id, n, String(n), all().get(id)?.g ?? null) }) },
  streakOf('straight-20', 'Most straight seasons averaging 20 points', scoring(20), '1946–47', [], 'Seasons with at least half the games played. This season joins when it ends.'), streakOf('straight-25', 'Most straight seasons averaging 25 points', scoring(25), '1946–47', [], 'Seasons with at least half the games played. This season joins when it ends.'), streakOf('straight-stars', 'Most straight All-Star selections', stars, '1950–51', [1999], `No game was played in 1999. ${STAR_NOTE}`), streakOf('straight-all-nba', 'Most straight All-NBA selections', won('all-nba'), '1946–47'),
  ...[10000, 20000, 30000].flatMap((n) => miles('pts', n)), ...miles('ast', 5000), ...miles('trb', 10000), ...miles('tp', 2000),
  byAge('age-pts', 'Best scoring season at every age', ageIn, (n) => `Age ${n}`, 'pts'), byAge('age-ast', 'Best passing season at every age', ageIn, (n) => `Age ${n}`, 'ast'), byAge('age-trb', 'Best rebounding season at every age', ageIn, (n) => `Age ${n}`, 'trb'), byAge('year-pts', 'Best scoring season by NBA year', yearNo, (n) => `Year ${n}`, 'pts'),
  ...CLUBS.map(clubBoard),
  average('avg-stl', 'stl', 'Highest career steals average', DF), average('avg-blk', 'blk', 'Highest career blocks average', DF), high('ft', 'Most free throws in a game', SC), high('fg', 'Most field goals in a game', SC),
  ...(['trb', 'ast', 'stl', 'blk'] as const).map((k) => season(`season-avg-${k}`, k, 'pergame', `Highest ${{ trb: 'rebounding', ast: 'assists', stl: 'steals', blk: 'blocks' }[k]} average in a season`, 'Season averages')),
  ...([['ts', 'True shooting'], ['fg', 'Field goal'], ['tp', 'Three-point'], ['ft', 'Free throw']] as const).map(([k, t]) => season(`season-pct-${k}`, k === 'ts' ? 'ts' : `${k}Pct`, 'pergame', `Highest ${t.toLowerCase()} percentage in a season`, 'Season averages')), perBoard,
  { ...featBoard('feat-td')! }, { ...featBoard('feat-perfect')! }, ...rookieBoards, ...ageBoards, ...teamBoards,
]
export const allBoards = () => [...BOARDS, ...discovered().map(clubBoard)]
/** Any list by its id: a standing Record Book, or one built from the id itself. */
export const findBoard = (id: string): Board | null => allBoards().find((b) => b.id === id) ?? featBoard(id) ?? ageMixBoard(id) ?? overBoard(id) ?? withBoard(id) ?? bothBoard(id) ?? comboBoard(id) ?? oneBoard(id)
export const boardOf = (id: string) => findBoard(id) ?? BOARDS[0]
/** Records the brief asks for that no open source supports. Shown on the page, so a gap is never a silent one. */
/** What a playoff list of this board leaves out. */
export const gapNote = (id: string, phase: Phase) => (phase !== 1 && phase !== 3 ? '' : id === 'stl' || id === 'blk' ? 'The season files have no playoff steals or blocks for 1973–74 to 1976–77. Published totals are used for the leaders from those years, and anyone else who played in them is left out.' : id === 'orb' || id === 'drb' ? 'The season files do not split playoff rebounds before 1979–80, so players from 1973–74 to 1978–79 are left out.' : '')
export const NOT_ON_FILE: [string, string][] = [['Most points in a quarter or a half', 'Box scores do not split a player’s points by quarter.'], ['Olympic medals', 'No checked list is on file yet.'], ['Single-game counts before 2001–02', 'No open source has every box score.'], ['NBA Finals totals before 2001–02', 'Older files do not separate the Finals from the rest of the playoffs.'], ['Combined records for coaches and teams', 'This book covers players.']]

export type Filters = { pos: string; status: string; age: string }
const AGES: Record<string, [number, number]> = { u21: [0, 21], '22': [22, 25], '26': [26, 29], '30': [30, 34], '35': [35, 60] }
const built = new Map<string, BoardRow[]>()
export function table(b: Board, o: Opts, f: Filters): BoardRow[] {
  const key = JSON.stringify([b.id, o, f]), had = built.get(key); if (had) return had
  const age = AGES[f.age], old = b.rows(o).filter((r) => r.value > 0 && (b.team || playerOf(r.id)))
    .filter((r) => b.team || ((!f.pos || (bioOf(r.id)?.pos ?? playerOf(r.id)!.pos) === f.pos) && (!f.status || (playerOf(r.id)!.active ? 'active' : 'retired') === f.status)))
    .filter((r) => !o.team || b.team || (b.teams && o.phase === 0) || (r.team ? franchise(r.team) === o.team : (bioOf(r.id)?.teams ?? []).some((t) => franchise(t) === o.team)))
    .filter((r) => !age || !r.end || (() => { const born = bioOf(r.id)?.born; const a = born ? Math.floor((Date.parse(`${r.end}-02-01`) - Date.parse(born)) / year) : -1; return a >= age[0] && a <= age[1] })())
    .sort((a, b2) => (b.low ? a.value - b2.value : b2.value - a.value))
  // Where he stood when this season began.
  const before = b.phases.length === 4 && b.group === T && !b.id.match(/orb|drb|^w$|^dd$|^td$/) && (o.phase === 0) && !o.team && !f.pos && !f.status && o.to >= THROUGH && THROUGH > LAST ? new Map(b.rows({ ...o, to: LAST }).sort((a, b2) => b2.value - a.value).map((r, i) => [r.id, i + 1])) : null
  const out: BoardRow[] = []
  old.forEach((r, i) => { const rank = i && old[i - 1].value === r.value ? out[i - 1].rank : i + 1, up = i ? old[i - 1] : null; const was = before?.get(r.id); out.push({ ...r, rank, behind: up ? Math.abs(up.value - r.value) : null, move: was && playerOf(r.id)!.active ? was - rank : null }) })
  if (built.size > 150) built.clear()
  built.set(key, out); return out
}
void COUNT_KEYS
