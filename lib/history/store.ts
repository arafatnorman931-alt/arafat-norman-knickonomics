// Server-only: loads the archive once and answers leaderboard and profile questions from it.
import publishedJson from '@/data/careers/playoff-published.json'
import s0 from '@/public/careers-archive/0.json'
import s1 from '@/public/careers-archive/1.json'
import s2 from '@/public/careers-archive/2.json'
import s3 from '@/public/careers-archive/3.json'
import s4 from '@/public/careers-archive/4.json'
import s5 from '@/public/careers-archive/5.json'
import s6 from '@/public/careers-archive/6.json'
import s7 from '@/public/careers-archive/7.json'
import s8 from '@/public/careers-archive/8.json'
import s9 from '@/public/careers-archive/9.json'
import s10 from '@/public/careers-archive/10.json'
import s11 from '@/public/careers-archive/11.json'
import s12 from '@/public/careers-archive/12.json'
import s13 from '@/public/careers-archive/13.json'
import s14 from '@/public/careers-archive/14.json'
import s15 from '@/public/careers-archive/15.json'
import bioJson from '@/data/history/bio.json'
import picksJson from '@/data/history/all-star-picks.json'
import teamsJson from '@/data/history/teams.json'
import reportJson from '@/data/careers/archive-report.json'
import indexJson from '@/public/search/players.json'
import seasonJson from '@/data/current-season.json'
import seasonGamesJson from '@/data/league/games.json'
import { listHref } from '@/lib/records/links'
import {
  comboId, CAREER_GAMES, FIELDS, PLAYOFF_GAMES, STATS, advanced, comboSince, comboText, combosFor, leagueContext, meets, per36, pg, playoffGap, qualifies, rankBy,
  rule, seasonLabel, statOf, sum, unadjustedPer, unpackAll, valueOf, type Advanced, type Combo, type Field, type Line, type Mode, type Packed, type SeasonRow, type Stat, type TeamSeason,
} from '@/lib/history/engine'

export type Bio = { aka?: string; pos: string | null; h: number | null; w: number | null; college: string | null; born: string | null; draft: [number, number, number, string] | null; teams: string[]; stars: number[] }
export const REPORT = reportJson
/** Seasons after the archive, added from open box scores. */
export const MODERN = reportJson.modern
export const SOURCE = { label: 'DatabaseBasketball archive', url: reportJson.source.url }
export const [FIRST, LAST] = reportJson.coverage.regular as [number, number]
export const [PO_FIRST, PO_LAST] = reportJson.coverage.playoffs as [number, number]
export const COVERAGE = `${seasonLabel(FIRST)} through ${seasonLabel(LAST)}`
export const PO_COVERAGE = `${seasonLabel(PO_FIRST)} through ${seasonLabel(PO_LAST)} playoffs`
export const TEAM_NAMES = teamsJson.names as Record<string, string>
const BIO = bioJson as unknown as Record<string, Bio>
// All-Stars who were picked but did not play are missing from box scores, so the published list fills them in.
for (const [id, , years] of picksJson.rows as unknown as [string, string, number[]][]) if (BIO[id]) BIO[id] = { ...BIO[id], stars: [...new Set([...BIO[id].stars, ...years])].sort((a, b) => a - b) }
for (const [id, , years] of picksJson.remove as unknown as [string, string, number[]][]) if (BIO[id]) BIO[id] = { ...BIO[id], stars: BIO[id].stars.filter((y) => !years.includes(y)) }
export const bioOf = (id: string): Bio | null => BIO[id] ?? null
/** Totals of three or more were checked against the published list; smaller ones can be one short. */
export const starCount = (n: number) => (n >= 3 ? `${n}` : `At least ${n}`)
export const teamName = (code: string) => TEAM_NAMES[code] ?? code

type IndexRow = [number | string, string, 0 | 1, string, string, string[], number, string, string]
export const INDEX = (indexJson.players as unknown as IndexRow[]).map((r) => ({ id: String(r[0]), name: r[1], active: r[2] === 1, team: r[3], years: r[4], weight: r[6], pos: r[7] ?? '', teams: r[8] ? r[8].split(' ') : [] }))
const BY_ID = new Map(INDEX.map((p) => [p.id, p]))
export const playerOf = (id: string) => BY_ID.get(id) ?? null
export const nameOf = (id: string) => BY_ID.get(id)?.name ?? id

export const ROWS = unpackAll([s0, s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15] as unknown as Record<string, Packed[]>[])
const mine = new Map<string, SeasonRow[]>()
for (const r of ROWS) mine.set(r.id, [...(mine.get(r.id) ?? []), r])
for (const l of mine.values()) l.sort((a, b) => a.end - b.end)
export const rowsOf = (id: string, phase?: 0 | 1) => (mine.get(id) ?? []).filter((r) => phase === undefined || r.phase === phase)

// ——— Published playoff totals, for careers the season files cannot add up ———
const byName = (o: Record<string, number>) => new Map(Object.entries(o).map(([n, v]) => { const p = INDEX.filter((x) => x.name === n && mine.has(x.id)); if (p.length !== 1) throw new Error(`${n}: ${p.length} players`); return [p[0].id, v] as const }))
const PUBLISHED: Partial<Record<string, Map<string, number>>> = { blk: byName(publishedJson.blk), stl: byName(publishedJson.stl) }
export const publishedPlayoff = (id: string, k: string) => PUBLISHED[k]?.get(id) ?? null
/** True when a playoff season inside the window is missing this figure, so a sum would come out too low. */
const gapCache = new Map<string, boolean>()
export function shortInPlayoffs(id: string, k: Field, from = FIRST, to = LAST) { const c = [id, k, from, to].join(); let v = gapCache.get(c); if (v === undefined) { v = rowsOf(id, 1).some((r) => r.end >= from && r.end <= to && r[k] === null && playoffGap(k, r.end)); gapCache.set(c, v) } return v }

// ——— This season so far ———
// Career totals and career averages include it, and move every morning. Single-season lists, PER and every
// other claim about a full season use ROWS alone, because an unfinished season cannot be compared with a full one.
type Now = { name: string; team: string; nbaId?: number; split?: boolean } & Record<'g' | 'min' | 'pts' | 'trb' | 'ast' | 'stl' | 'blk' | 'tov' | 'fg' | 'fga' | 'tp' | 'tpa' | 'ft' | 'fta', number>
const NOW_YEAR = Number(seasonJson.season.slice(0, 4)) + 1
const CODES: Record<string, string> = { BRK: 'BKN', CHO: 'CHA' }
/** Empty once the season is part of the finished files, so it is never counted twice. */
export const LIVE_ROWS: SeasonRow[] = NOW_YEAR <= LAST ? [] : (seasonJson.players as unknown as Now[]).flatMap((p) => (p.nbaId ? [{
  id: String(p.nbaId), end: NOW_YEAR, phase: 0 as const, team: p.split ? 'TOT' : CODES[p.team] ?? p.team, g: p.g, min: p.min, pts: p.pts, trb: p.trb, ast: p.ast, stl: p.stl, blk: p.blk, tov: p.tov, fg: p.fg, fga: p.fga, tp: p.tp, tpa: p.tpa, ft: p.ft, fta: p.fta, orb: null, drb: null, pf: null,
}] : []))
/** Last season a career list can include, finished or not. */
export const THROUGH = LIVE_ROWS.length ? NOW_YEAR : LAST
/** Date of the newest game counted, or null when only finished seasons are. */
export const LIVE_AS_OF = LIVE_ROWS.length ? seasonGamesJson.through : null
const CAREER_ROWS = [...ROWS, ...LIVE_ROWS]
const liveOf = new Map(LIVE_ROWS.map((r) => [r.id, r]))
const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
export const LIVE_ISO = LIVE_AS_OF || null
export const LIVE_DATE = LIVE_AS_OF && longDate(LIVE_AS_OF)

// ——— Season context ———
const teamSeasons = new Map<string, TeamSeason>()
const yearTeams = new Map<number, TeamSeason[]>()
for (const [key, v] of Object.entries(teamsJson.seasons as unknown as Record<string, number[]>)) {
  const t = Object.fromEntries((teamsJson.seasonFields as string[]).map((k, i) => [k, v[i]]))
  teamSeasons.set(key, t)
  const y = Number(key.split('|')[0])
  yearTeams.set(y, [...(yearTeams.get(y) ?? []), t])
}
const games = new Map<number, number>()
for (const [y, ts] of yearTeams) games.set(y, Math.max(...ts.map((t) => t.won + t.lost)))
export const seasonGames = (end: number) => games.get(end) ?? 82
const context = new Map([...yearTeams].map(([y, ts]) => [y, leagueContext(ts)]))
// PER is scaled so the minutes-weighted league average is 15.
const scale = new Map<number, number>()
{
  const acc = new Map<number, [number, number]>()
  for (const r of ROWS) if (r.phase === 0 && r.min) { const l = context.get(r.end); const u = l && unadjustedPer(r, l, teamSeasons.get(`${r.end}|${r.team}`) ?? null); if (u !== null && u !== undefined) { const a = acc.get(r.end) ?? [0, 0]; acc.set(r.end, [a[0] + u * r.min, a[1] + r.min]) } }
  for (const [y, [u, m]] of acc) scale.set(y, 15 / (u / m))
}
export function advancedOf(r: SeasonRow): Advanced {
  const t = r.phase === 0 ? teamSeasons.get(`${r.end}|${r.team}`) ?? null : null
  return advanced(r, t, context.get(r.end) ?? null, scale.get(r.end) ?? null)
}

// ——— Leaderboards ———
export type Query = { scope: 'season' | 'career'; phase: 0 | 1; stat: string; mode: Mode; from: number; to: number; team: string; pos: string; status: '' | 'active' | 'retired' }
export type LeaderRow = { id: string; end: number | null; team: string; line: Line; value: number; rank: number; span: string }
const posOf = (id: string) => BIO[id]?.pos ?? BY_ID.get(id)?.pos
const cache = new Map<string, LeaderRow[]>()
export function leaders(q: Query): LeaderRow[] {
  const key = JSON.stringify(q)
  const had = cache.get(key)
  if (had) return had
  const s = statOf(q.stat)
  const from = Math.max(q.from, s.since)
  const windowed = isWindowed(q)
  const pool = (q.scope === 'career' ? CAREER_ROWS : ROWS).filter((r) => r.phase === q.phase && r.end >= from && r.end <= q.to && (!q.team || r.team === q.team) && (!q.pos || posOf(r.id) === q.pos) && (!q.status || (BY_ID.get(r.id)?.active ? 'active' : 'retired') === q.status))
  let list: Omit<LeaderRow, 'value' | 'rank'>[]
  if (q.scope === 'season') list = pool.filter((r) => qualifies(s, r, 'season', q.phase, q.mode, seasonGames(r.end))).map((r) => ({ id: r.id, end: r.end, team: r.team, line: r, span: seasonLabel(r.end) }))
  else {
    const by = new Map<string, SeasonRow[]>()
    for (const r of pool) by.set(r.id, [...(by.get(r.id) ?? []), r])
    list = [...by].map(([id, rows]) => {
      const ends = rows.map((r) => r.end)
      const line = sum(rows), told = q.phase === 1 && !windowed && s.field ? publishedPlayoff(id, s.field) : null
      if (told !== null) line[s.field as 'pts'] = told
      return { id, end: null, team: q.team || BIO[id]?.teams.at(-1) || rows.at(-1)!.team, line, span: `${seasonLabel(Math.min(...ends))} to ${seasonLabel(Math.max(...ends))}` }
    }).filter((x) => qualifies(s, x.line, 'career', q.phase, q.mode, 82, windowed))
  }
  const out = rankBy(list, (x) => valueOf(s, x.line, q.mode)).map(({ row, value, rank }) => ({ ...row, value, rank }))
  if (cache.size > 200) cache.clear()
  cache.set(key, out)
  return out
}
export const isWindowed = (q: Query) => q.scope === 'career' && (q.from > FIRST || q.to < (q.phase ? LAST : THROUGH) || q.team !== '')
export const ruleFor = (q: Query) => rule(statOf(q.stat), q.scope, q.phase, q.mode, isWindowed(q))
const ALL: Query = { scope: 'career', phase: 0, stat: 'pts', mode: 'total', from: FIRST, to: THROUGH, team: '', pos: '', status: '' }
export const defaults = ALL
/** Ids → place, for one leaderboard. Used by the profiles. */
const places = new Map<string, { at: Map<string, LeaderRow>; of: number }>()
function place(q: Partial<Query>) {
  const full = { ...ALL, ...q }
  const key = JSON.stringify(full)
  let p = places.get(key)
  if (!p) { const l = leaders(full); p = { at: new Map(), of: l.length }; for (const r of l) if (!p.at.has(r.id)) p.at.set(r.id, r); places.set(key, p) }
  return p
}

// ——— What makes a player different ———
export type Fact = { kind: string; title: string; text: string; season: string; criteria: string; coverage: string; count: string; peers: { id: string; name: string }[]; score: number; /** The full list behind it, opened at him. */ href?: string }
const ord = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
const fmt = (s: Stat, v: number, mode: Mode) => (s.kind === 'pct' ? `${(v * 100).toFixed(1)}%` : mode === 'total' || s.key === 'g' ? Math.round(v).toLocaleString('en-US') : v.toFixed(1))
const qualified = ROWS.filter((r) => r.phase === 0 && r.g >= Math.ceil((58 * seasonGames(r.end)) / 82))
const qualifiedOf = (id: string) => rowsOf(id, 0).filter((r) => r.g >= Math.ceil((58 * seasonGames(r.end)) / 82))
const comboCache = new Map<string, Map<string, number[]>>()
function comboHolders(c: Combo) {
  let m = comboCache.get(c.key)
  if (!m) { m = new Map(); for (const r of qualified) if (meets(r, c)) m.set(r.id, [...(m.get(r.id) ?? []), r.end]); comboCache.set(c.key, m) }
  return m
}
const seasonList = (ends: number[]) => (ends.length <= 3 ? ends.map(seasonLabel).join(', ') : `${ends.length} seasons, first in ${seasonLabel(ends[0])}`)
const allSeasons = 'At least 70% of the season’s games (58 of 82)'
/** Season-leading averages. Uses one rule for every year, so it can differ from an official title. */
export const seasonTops = new Map<string, Map<string, number[]>>()
for (const k of ['pts', 'trb', 'ast', 'stl', 'blk'] as const) {
  const best = new Map<number, SeasonRow[]>()
  for (const r of qualified) { const v = pg(r, k); if (!v) continue; const b = best.get(r.end); const bv = b ? pg(b[0], k)! : -1; if (v > bv) best.set(r.end, [r]); else if (v === bv) b!.push(r) }
  const m = new Map<string, number[]>()
  for (const [y, rs] of [...best].sort((a, b) => a[0] - b[0])) for (const r of rs) m.set(r.id, [...(m.get(r.id) ?? []), y])
  seasonTops.set(k, m)
}
const perSeasons = rankBy(ROWS.filter((r) => r.phase === 0 && r.min !== null && r.min >= (1500 * seasonGames(r.end)) / 82), (r) => advancedOf(r).per)
const perBest = new Map<string, (typeof perSeasons)[number]>()
for (const x of perSeasons) if (!perBest.has(x.row.id)) perBest.set(x.row.id, x)
export const PER_RANKED = perSeasons

const MILES: [keyof Line & string, number[], string][] = [['pts', [30000, 25000, 20000, 15000, 10000], 'points'], ['trb', [20000, 15000, 10000, 5000], 'rebounds'], ['ast', [10000, 7500, 5000], 'assists'], ['stl', [2000, 1500, 1000], 'steals'], ['blk', [3000, 2000, 1000], 'blocks'], ['tp', [2000, 1500, 1000], 'threes']]

/** The rarest round-number combination he averaged over a full season, if 40 or fewer players have done it. */
export function rarest(id: string): { c: Combo; holders: Map<string, number[]> } | null {
  const seasons = qualifiedOf(id)
  let rare: { c: Combo; holders: Map<string, number[]> } | null = null
  for (const c of new Map(seasons.flatMap(combosFor).map((c) => [c.key, c])).values()) {
    const holders = comboHolders(c)
    if (holders.size <= 40 && (!rare || holders.size < rare.holders.size || (holders.size === rare.holders.size && (holders.get(id)!.length > rare.holders.get(id)!.length || (holders.get(id)!.length === rare.holders.get(id)!.length && c.parts.length < rare.c.parts.length))))) rare = { c, holders }
  }
  return rare
}
export const comboWords = (c: Combo) => comboText(c)
export function factsFor(id: string): Fact[] {
  const reg = rowsOf(id, 0)
  if (!reg.length) return []
  const out: Fact[] = []
  const thru = `through ${seasonLabel(LAST)}`
  const live = liveOf.get(id), today = LIVE_DATE ? `through ${LIVE_DATE}` : thru
  const whole = !BY_ID.get(id)?.active // an active career is counted through the last finished season
  const peers = (ids: Iterable<string>) => [...ids].filter((x) => x !== id).sort((a, b) => (BY_ID.get(b)?.weight ?? 0) - (BY_ID.get(a)?.weight ?? 0)).slice(0, 5).map((x) => ({ id: x, name: nameOf(x) }))
  const seasons = qualifiedOf(id)

  // 1. The rarest round-number combination he averaged over a season.
  const rare = rarest(id)
  if (rare) {
    const n = rare.holders.size, when = rare.holders.get(id)!
    out.push({ kind: 'Rare combination', title: n === 1 ? `The only player to do it ${thru}` : `One of ${n} players to do it ${thru}`, text: `Averaged ${comboText(rare.c)} over a full season.`, season: seasonList(when), criteria: allSeasons, coverage: `${seasonLabel(comboSince(rare.c))} through ${seasonLabel(LAST)}`, count: `${n} ${n === 1 ? 'player' : 'players'}`, peers: peers(rare.holders.keys()), score: 100 - n, href: listHref({ board: comboId(rare.c), focus: id }) })
  }
  // 2. Led the league.
  const tops = [...seasonTops].map(([k, m]) => ({ k, ys: m.get(id) ?? [] })).filter((x) => x.ys.length).sort((a, b) => b.ys.length - a.ys.length)
  if (tops.length) { const { k, ys } = tops[0]; const s = statOf(k), holders = [...seasonTops.get(k)!].filter(([, y]) => y.length >= ys.length); out.push({ kind: 'League leader', title: `League-best average in ${s.unit}${ys.length > 1 ? `, ${ys.length} times` : ''}`, text: `Posted the league’s highest ${s.unit} per game${tops.length > 1 ? `. He also led in ${tops.slice(1).map((t) => `${statOf(t.k).unit} (${t.ys.length}×)`).join(' and ')}` : ''}.`, season: seasonList(ys), criteria: `${allSeasons}. One rule for every year, so it can differ from the official title`, coverage: `${seasonLabel(s.since)} through ${seasonLabel(LAST)}`, count: `${holders.length} ${holders.length === 1 ? 'player has' : 'players have'} led ${ys.length > 1 ? `${ys.length}+ times` : 'at least once'}`, peers: peers(holders.map(([x]) => x)), score: 70 + Math.min(25, ys.length * 4), href: listHref({ board: `titles-${k}`, focus: id }) }) }
  // 3. All-time rank in a career total.
  const career = STATS.filter((s) => s.kind === 'count' && !['tov', 'min', 'fg', 'ft'].includes(s.key)).flatMap((s) => { const p = place({ stat: s.key, mode: 'total' }); const r = p.at.get(id); return r && r.rank <= 100 && r.value > 0 ? [{ s, r, of: p.of }] : [] }).sort((a, b) => a.r.rank - b.r.rank)
  if (career.length) { const { s, r, of } = career[0]; out.push({ kind: 'Career ranking', title: `${ord(r.rank)} in career ${s.unit} ${today}`, text: `${fmt(s, r.value, 'total')} career ${s.unit}${career.length > 1 ? `. Also ${career.slice(1, 3).map((c) => `${ord(c.r.rank)} in ${c.s.unit}`).join(' and ')}` : ''}.`, season: r.span, criteria: 'Regular-season career totals, no minimum', coverage: `${seasonLabel(s.since)} ${today}. Later games can change this rank`, count: `${of.toLocaleString('en-US')} players ranked`, peers: [], score: 98 - r.rank * 0.6, href: listHref({ board: s.key, focus: id }) }) }
  // 4. Peak season by PER.
  const pk = perBest.get(id)
  if (pk && pk.rank <= perSeasons.length / 3) out.push({ kind: 'Peak season', title: `Peak PER of ${pk.value.toFixed(1)}${whole ? '' : ' on file'}`, text: `His best season ${whole ? '' : `${thru} `}ranks ${ord(pk.rank)} of ${perSeasons.length.toLocaleString('en-US')} qualifying seasons. The league average is always 15.`, season: seasonLabel(pk.row.end), criteria: '1,500 minutes per 82 games, prorated; seasons split between teams are left out', coverage: `${seasonLabel(1978)} through ${seasonLabel(LAST)}`, count: `${pk.rank === 1 ? 'No season is' : `${pk.rank - 1} ${pk.rank === 2 ? 'season is' : 'seasons are'}`} higher`, peers: [], score: 88 - (pk.rank / perSeasons.length) * 130, href: listHref({ board: 'season-per', focus: id, y: pk.row.end }) })
  // 5. Efficiency.
  const eff = (['ts', 'fgPct', 'tpPct', 'ftPct'] as const).flatMap((k) => { const p = place({ scope: 'season', stat: k }); const r = p.at.get(id); return r && r.rank <= 150 ? [{ s: statOf(k), r, of: p.of }] : [] }).sort((a, b) => a.r.rank / a.of - b.r.rank / b.of)
  if (eff.length) { const { s, r, of } = eff[0]; out.push({ kind: 'Efficiency', title: `${fmt(s, r.value, 'pergame')} ${s.unit}`, text: `${r.rank === 1 ? 'Best' : `${ord(r.rank)}-best`} season on file by ${s.label.toLowerCase()}.`, season: seasonLabel(r.end!), criteria: rule(s, 'season', 0, 'pergame'), coverage: `${seasonLabel(s.since)} through ${seasonLabel(LAST)}`, count: `${of.toLocaleString('en-US')} qualifying seasons`, peers: [], score: 84 - r.rank * 0.25, href: listHref({ board: `season-pct-${s.key.replace('Pct', '')}`, focus: id, y: r.end! }) }) }
  // 6. Playoffs.
  const po = (['pts', 'trb', 'ast', 'stl', 'blk'] as const).flatMap((k) => { const p = place({ phase: 1, stat: k, mode: 'pergame', from: PO_FIRST, to: LAST }); const r = p.at.get(id); return r && r.rank <= 75 && r.value > 0 ? [{ s: statOf(k), r, of: p.of }] : [] }).sort((a, b) => a.r.rank - b.r.rank)
  if (po.length) { const { s, r, of } = po[0]; out.push({ kind: 'Playoffs', title: `${r.value.toFixed(1)} playoff ${s.unit} a game`, text: `${ord(r.rank)} on the career playoff list, over ${r.line.g} games.`, season: r.span, criteria: `At least ${PLAYOFF_GAMES} playoff games`, coverage: PO_COVERAGE, count: `${of} qualifying players`, peers: [], score: 86 - r.rank * 0.5, href: listHref({ board: `avg-${s.key}`, games: 1, focus: id }) }) }
  // 7. Team records: single-season totals with one team.
  const team = seasons.length ? reg.filter((r) => r.team !== 'TOT').flatMap((r) => (['pts', 'trb', 'ast', 'stl', 'blk', 'tp'] as const).flatMap((k) => { const l = leaders({ ...ALL, scope: 'season', stat: k, mode: 'total', team: r.team }); const x = l.find((y) => y.id === id); return x && x.rank === 1 && x.value > 0 && new Set(l.map((y) => y.end)).size >= 10 ? [{ s: statOf(k), x, code: r.team }] : [] })) : []
  if (team.length) { const { s, x, code } = team[0]; const also = [...new Set(team.filter((t) => t.code === code && t.s.key !== s.key).map((t) => t.s.unit))]; out.push({ kind: 'Team record', title: `${teamName(code)} season high in ${s.unit} ${thru}`, text: `${fmt(s, x.value, 'total')} ${s.unit}, the most in one season under that team name${also.length ? `. Also first in ${also.join(' and ')}` : ''}.`, season: seasonLabel(x.end!), criteria: 'Regular-season totals; seasons split between teams are left out', coverage: `${COVERAGE}. A later season may have passed it`, count: '1st of all seasons on file', peers: [], score: 82, href: listHref({ board: `season-${s.key}`, team: code, focus: id, y: x.end! }) }) }
  // 8. Milestones.
  const tot = sum(live ? [...reg, live] : reg)
  const miles = MILES.flatMap(([k, steps, word]) => { const v = tot[k as 'pts']; const step = v === null ? undefined : steps.find((x) => v! >= x); if (!step) return []; const l = leaders({ ...ALL, stat: k, mode: 'total' }).filter((x) => x.value >= step); return [{ step, word, n: l.length, ids: l.map((x) => x.id) }] }).sort((a, b) => a.n - b.n)
  if (miles.length) { const m = miles[0]; out.push({ kind: 'Milestone', title: `${m.step.toLocaleString('en-US')} career ${m.word}`, text: `One of ${m.n} players past the mark ${today}.`, season: `${seasonLabel(reg[0].end)} to ${seasonLabel((live ?? reg[reg.length - 1]).end)}`, criteria: 'Regular-season career totals', coverage: `${seasonLabel(FIRST)} ${today}`, count: `${m.n} players`, peers: peers(m.ids), score: 80 - m.n * 0.3, href: listHref({ board: `over-${MILES.find((x) => x[2] === m.word)![0]}-${m.step}`, focus: id }) }) }
  // 9. All-Star selections.
  const stars = BIO[id]?.stars ?? []
  if (stars.length) out.push({ kind: 'All-Star', title: `${starCount(stars.length)} All-Star ${stars.length === 1 ? 'selection' : 'selections'}`, text: 'Seasons he was picked, whether or not he played.', season: stars.length <= 3 ? stars.join(', ') : `${stars[0]} to ${stars[stars.length - 1]}`, criteria: 'Listed for an NBA All-Star Game', coverage: '1951 through 2010 All-Star Games, not complete', count: `${stars.length} on file`, peers: [], score: 60 + Math.min(30, stars.length * 2.5), href: listHref({ board: 'stars', focus: id }) })
  // 10. Everyone with a real season gets an honest description of his best one.
  if (seasons.length) {
    const best = (['pts', 'trb', 'ast', 'stl', 'blk'] as const).flatMap((k) => seasons.filter((r) => r[k] !== null).map((r) => { const l = leaders({ ...ALL, scope: 'season', stat: k, mode: 'pergame', from: r.end, to: r.end }); const x = l.find((y) => y.id === id)!; return { s: statOf(k), r, x, of: l.length } })).filter((b) => b.x && b.x.value > 0).sort((a, b) => a.x.rank / a.of - b.x.rank / b.of)[0]
    if (best) out.push({ kind: 'Best season', title: `${best.x.value.toFixed(1)} ${best.s.unit} a game`, text: `${ord(best.x.rank)} of ${best.of} qualifying players that season, his best standing in any major category${whole ? '' : ` ${thru}`}.`, season: seasonLabel(best.r.end), criteria: allSeasons, coverage: `${seasonLabel(best.r.end)} season`, count: `${best.of} players`, peers: [], score: 50 - (best.x.rank / best.of) * 40, href: listHref({ board: `season-avg-${best.s.key}`, season: best.r.end, focus: id, y: best.r.end }) })
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 6)
}

// ——— Statistical neighbours ———
const SHAPE = ['pts', 'trb', 'ast', 'stl', 'blk', 'tov', 'tpa', 'fta'] as const
const vectors = (() => {
  const list = [...mine.keys()].flatMap((id) => {
    const rows = rowsOf(id, 0).filter((r) => r.end >= 1980)
    const l = sum(rows)
    if (l.g < 200 || !l.min || l.min < 4000 || rows.length !== rowsOf(id, 0).length) return []
    const v = [...SHAPE.map((k) => per36(l, k)), l.fg / l.fga, l.min / l.g]
    return v.some((x) => x === null || !Number.isFinite(x)) ? [] : [{ id, v: v as number[] }]
  })
  const n = list[0]?.v.length ?? 0
  const mean = Array.from({ length: n }, (_, i) => list.reduce((a, x) => a + x.v[i], 0) / list.length)
  const sd = mean.map((m, i) => Math.sqrt(list.reduce((a, x) => a + (x.v[i] - m) ** 2, 0) / list.length) || 1)
  return new Map(list.map((x) => [x.id, x.v.map((y, i) => (y - mean[i]) / sd[i])]))
})()
export const NEIGHBOR_POOL = vectors.size
export function neighbors(id: string, n = 3) {
  const a = vectors.get(id)
  if (!a) return []
  return [...vectors].filter(([x]) => x !== id).map(([x, b]) => ({ id: x, d: Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0)) })).sort((x, y) => x.d - y.d).slice(0, n).map((x) => ({ id: x.id, name: nameOf(x.id), line: sum(rowsOf(x.id, 0)) }))
}
/** True when every NBA season he has finished is on file. */
export const careerComplete = (id: string) => { const r = rowsOf(id, 0); return r.length > 0 }
export { FIELDS, CAREER_GAMES }
