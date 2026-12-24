// Server-only: offensive, defensive and net ratings for players, teams and lineups.
// Built by scripts/build-ratings.py and scripts/merge-ratings.py; this season by the daily job.
import playersJson from '@/data/ratings/players.json'
import teamsJson from '@/data/ratings/teams.json'
import lineupsJson from '@/data/ratings/lineups.json'
import metaJson from '@/data/ratings/meta.json'
import nowJson from '@/data/ratings/now.json'
import { championSeasons } from '@/lib/champions'
import { bioOf, playerOf, teamName } from '@/lib/history/store'
import type { BoardTeam, Games, Split } from '@/lib/ratings/board'

export const NOW_END = nowJson.season
export const THROUGH = nowJson.through
export const FIRST_PLAYERS = metaJson.firstPlayers, FIRST_PBP = metaJson.firstPbp, FIRST_TEAMS = metaJson.firstTeams
export const LAST_30 = NOW_END - 29
export const ESTIMATE = metaJson.estimate as unknown as { ratio: number; miss: [number, number, number]; tested: number }
export const label = (end: number) => `${end - 1}–${String(end).slice(-2)}`

type Raw = [number, number, 0 | 1, string, number, number, number | null, number, number | null, ...number[]]
/** Counts only. Every rate is worked out from them, so careers are added up, never averaged. */
export type Sum = { g: number; min: number; /** Individual rating inputs. */ made: number; used: number; defMin: number; defSum: number; /** With play-by-play. */ onMin: number; oP: number; oPts: number; dP: number; dPts: number; xoP: number; xoPts: number; xdP: number; xdPts: number; /** League averages over the same possessions, for relative ratings. */ lgO: number; lgD: number }
export type PlayerRow = Sum & { id: string; end: number; phase: 0 | 1; teams: string[] }
const zero = (): Sum => ({ g: 0, min: 0, made: 0, used: 0, defMin: 0, defSum: 0, onMin: 0, oP: 0, oPts: 0, dP: 0, dPts: 0, xoP: 0, xoPts: 0, xdP: 0, xdPts: 0, lgO: 0, lgD: 0 })
const KEYS = Object.keys(zero()) as (keyof Sum)[]
export const add = (a: Sum, b: Sum) => { for (const k of KEYS) a[k] += b[k]; return a }

export const total = (l: Sum[]) => l.reduce((a, r) => add(a, r), zero())

// ——— Teams ———
export type TeamRow = { team: string; end: number; phase: 0 | 1; w: number; l: number; poss: number; pts: number; against: number; /** Games the rating is built on. */ g: number; estimated: boolean }
type RawTeam = [string, number, 0 | 1, number, number, number, number, number, number?]
const team = (estimated: boolean) => ([t, end, phase, w, l, poss, pts, against, covered]: RawTeam): TeamRow => ({ g: covered ?? w + l, team: t, end, phase, w, l, poss, pts, against, estimated })
const live = (nowJson.teams as unknown as RawTeam[]).filter((t) => t[1] > metaJson.last)
export const TEAM_ROWS: TeamRow[] = [...(metaJson.estimate.rows as unknown as RawTeam[]).map(team(true)), ...(teamsJson.rows as unknown as RawTeam[]).map(team(false)), ...live.map(team(false))]
const league = new Map<string, number>()
{ const s = new Map<string, [number, number]>(); for (const t of TEAM_ROWS) { const k = `${t.end}|${t.phase}`, a = s.get(k) ?? [0, 0]; s.set(k, [a[0] + t.pts, a[1] + t.poss]) } for (const [k, [p, q]] of s) league.set(k, (100 * p) / q) }
/** Points per 100 possessions across the whole league. */
export const leagueRating = (end: number, phase: 0 | 1 = 0) => league.get(`${end}|${phase}`) ?? league.get(`${end}|0`) ?? null
export const teamRates = (t: { poss: number; pts: number; against: number }) => ({ o: (100 * t.pts) / t.poss, d: (100 * t.against) / t.poss, net: (100 * (t.pts - t.against)) / t.poss })

// ——— Players ———
const scale: Record<string, Record<string, number>> = { ...(metaJson.scale as Record<string, Record<string, number>>), [NOW_END]: nowJson.scale as Record<string, number> }
const coverage: Record<string, Record<string, [number, number]>> = { ...(metaJson.coverage as unknown as Record<string, Record<string, [number, number]>>), [NOW_END]: nowJson.coverage as unknown as Record<string, [number, number]> }
/** Share of that season's games with usable play-by-play. */
export const covered = (end: number, phase: 0 | 1) => { const c = coverage[String(end)]?.[String(phase)]; return c ? c[0] / c[1] : 0 }
const by = new Map<string, PlayerRow>()
for (const r of [...(playersJson.rows as unknown as Raw[]), ...(NOW_END > metaJson.last ? (nowJson.players as unknown as Raw[]) : [])]) {
  const [id, end, phase, code, g, min, ortg, used, drtg, onMin = 0, oP = 0, oPts = 0, dP = 0, dPts = 0, xoP = 0, xoPts = 0, xdP = 0, xdPts = 0] = r
  const f = scale[String(end)]?.[String(phase)] ?? 1, lg = leagueRating(end, phase) ?? 0
  const s: Sum = { g, min, made: ortg === null ? 0 : (ortg * used) / 100, used: ortg === null ? 0 : used, defMin: drtg === null ? 0 : min, defSum: drtg === null ? 0 : drtg * min, onMin, oP: oP * f, oPts, dP: dP * f, dPts, xoP: xoP * f, xoPts, xdP: xdP * f, xdPts, lgO: lg * oP * f, lgD: lg * dP * f }
  const k = `${id}|${end}|${phase}`, had = by.get(k)
  if (had) { add(had, s); had.teams.push(code) } else by.set(k, { id: String(id), end, phase, teams: [code], ...s })
}
export const PLAYER_ROWS = [...by.values()]
const mine = new Map<string, PlayerRow[]>()
for (const r of PLAYER_ROWS) { const l = mine.get(r.id); if (l) l.push(r); else mine.set(r.id, [r]) }
for (const l of mine.values()) l.sort((a, b) => a.end - b.end || a.phase - b.phase)
export const ratingsOf = (id: string) => mine.get(id) ?? []

const per = (a: number, b: number) => (b > 0 ? (100 * a) / b : null)
const minus = (a: number | null, b: number | null) => (a === null || b === null ? null : a - b)
export type Rates = { ortg: number | null; drtg: number | null; net: number | null; onO: number | null; onD: number | null; onNet: number | null; offO: number | null; offD: number | null; offNet: number | null; diff: number | null; relO: number | null; relD: number | null; relNet: number | null; g: number; min: number; poss: number | null }
export function rates(s: Sum): Rates {
  const ortg = per(s.made, s.used), drtg = s.defMin ? s.defSum / s.defMin : null, onO = per(s.oPts, s.oP), onD = per(s.dPts, s.dP), offO = per(s.xoPts, s.xoP), offD = per(s.xdPts, s.xdP), onNet = minus(onO, onD), offNet = minus(offO, offD)
  const relO = onO === null ? null : onO - s.lgO / s.oP, relD = onD === null ? null : onD - s.lgD / s.dP
  return { ortg, drtg, net: minus(ortg, drtg), onO, onD, onNet, offO, offD, offNet, diff: minus(onNet, offNet), relO, relD, relNet: minus(relO, relD), g: s.g, min: s.min, poss: s.oP + s.dP > 0 ? Math.round((s.oP + s.dP) / 2) : null }
}
export type Metric = keyof Rates
export const METRICS: Record<Metric, { short: string; name: string; low?: boolean; sign?: boolean }> = {
  ortg: { short: 'ORtg', name: 'Individual offensive rating' }, drtg: { short: 'DRtg', name: 'Individual defensive rating', low: true }, net: { short: 'Net', name: 'Individual net rating', sign: true },
  onO: { short: 'On ORtg', name: 'Team offense with him on' }, onD: { short: 'On DRtg', name: 'Team defense with him on', low: true }, onNet: { short: 'On Net', name: 'On-court net rating', sign: true },
  offO: { short: 'Off ORtg', name: 'Team offense with him off' }, offD: { short: 'Off DRtg', name: 'Team defense with him off', low: true }, offNet: { short: 'Off Net', name: 'Off-court net rating', sign: true },
  diff: { short: 'On/Off', name: 'On/off difference', sign: true }, relO: { short: 'Rel. ORtg', name: 'On-court offense against the league', sign: true }, relD: { short: 'Rel. DRtg', name: 'On-court defense against the league', low: true, sign: true }, relNet: { short: 'Rel. Net', name: 'On-court net against the league', sign: true },
  g: { short: 'G', name: 'Games' }, min: { short: 'MIN', name: 'Minutes' }, poss: { short: 'POSS', name: 'Possessions played' },
}
export const needsPbp = (m: Metric) => /^(on|off|rel)|diff|poss/.test(m)
export const show = (m: Metric, v: number | null) => (v === null ? '—' : m === 'g' || m === 'min' || m === 'poss' ? Math.round(v).toLocaleString('en-US') : `${METRICS[m].sign && v.toFixed(1) !== '-0.0' && v > 0.049 ? '+' : ''}${v.toFixed(1).replace('-0.0', '0.0').replace('-', '−')}`)

// ——— Champions ———
const EARLIER: Record<number, string> = { 1947: 'PH1', 1948: 'BA1', 1949: 'MIE', 1950: 'MIE', 1951: 'ROC', 1952: 'MIE', 1953: 'MIE', 1954: 'MIE', 1955: 'SYR', 1956: 'PH1', 1957: 'BOS', 1958: 'STL', 1959: 'BOS', 1960: 'BOS', 1961: 'BOS', 1962: 'BOS', 1963: 'BOS', 1964: 'BOS', 1965: 'BOS', 1966: 'BOS', 1967: 'PHI', 1968: 'BOS', 1969: 'BOS', 1970: 'NYK', 1971: 'MIL', 1972: 'LAL', 1973: 'NYK', 1974: 'BOS', 1975: 'GSW', 1976: 'BOS', 1977: 'POR', 1978: 'WA1', 1979: 'SEA', 1980: 'LAL', 1981: 'BOS', 1982: 'LAL', 1983: 'PHI', 1984: 'BOS', 1985: 'LAL', 1986: 'BOS', 1987: 'LAL', 1988: 'LAL', 1989: 'DET', 1990: 'DET', 1991: 'CHI', 1992: 'CHI', 1993: 'CHI', 1994: 'HOU', 1995: 'HOU', 1996: 'CHI' }
export const CHAMPIONS = new Map<number, string>([...Object.entries(EARLIER).map(([y, t]) => [Number(y), t] as const), ...championSeasons.map((s) => [s.endYear, s.abbr] as const)])

// ——— Lists ———
export type Query = { scope: 'season' | 'career'; phase: 0 | 1; from: number; to: number; team: string; pos: string; min: number; find: string; metric: Metric; asc: boolean; champions?: boolean }
export type Listed = { row: PlayerRow; rates: Rates; first: number; last: number; rank: number; partial: boolean }
export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const nameOf = (id: string) => playerOf(id)?.name ?? id
const cache = new Map<string, Listed[]>()
export function list(q: Query): Listed[] {
  const key = JSON.stringify(q), had = cache.get(key); if (had) return had
  const need = fold(q.find.trim()), pbp = needsPbp(q.metric)
  const pool = PLAYER_ROWS.filter((r) => r.phase === q.phase && r.end >= q.from && r.end <= q.to && (!q.team || r.teams.some((t) => franchise(t) === q.team)) && (!q.champions || r.teams.includes(CHAMPIONS.get(r.end) ?? '')) && (!q.pos || bioOf(r.id)?.pos === q.pos || (!bioOf(r.id) && playerOf(r.id)?.pos === q.pos)))
  let groups: { row: PlayerRow; first: number; last: number; partial: boolean }[]
  // A season with many games missing is listed for its players but not ranked on on/off numbers.
  if (q.scope === 'season') groups = pool.filter((r) => !pbp || covered(r.end, r.phase) >= 0.85).map((row) => ({ row, first: row.end, last: row.end, partial: false }))
  else {
    const m = new Map<string, PlayerRow[]>(); for (const r of pool) { const l = m.get(r.id); if (l) l.push(r); else m.set(r.id, [r]) }
    groups = [...m].map(([id, l]) => { const s = total(l); return { row: { ...s, id, end: l[l.length - 1].end, phase: q.phase, teams: [...new Set(l.flatMap((r) => r.teams))] }, first: l[0].end, last: l[l.length - 1].end, partial: pbp && l.some((r) => !r.onMin && r.min > 0) } })
  }
  const out = groups.map((x) => ({ ...x, rates: rates(x.row) })).filter((x) => x.rates[q.metric] !== null && (needsPbp(q.metric) ? x.row.onMin : x.row.min) >= q.min)
    .sort((a, b) => (q.asc ? 1 : -1) * (a.rates[q.metric]! - b.rates[q.metric]!) || b.row.min - a.row.min).map((x, i) => ({ ...x, rank: i + 1 })).filter((x) => !need || fold(nameOf(x.row.id)).includes(need))
  if (cache.size > 120) cache.clear(); cache.set(key, out)
  return out
}

/** Twenty ready-made rankings. */
export type Ranking = { id: string; title: string; metric: Metric; asc: boolean; scope: 'season' | 'career'; phase: 0 | 1; min: number; champions?: boolean }
const pair = (id: string, title: string, metric: Metric, scope: 'season' | 'career', min: number, more: Partial<Ranking> = {}): Ranking[] => [{ id: `${id}-high`, title: `Highest ${title}`, metric, asc: false, scope, phase: 0, min, ...more }, { id: `${id}-low`, title: `Lowest ${title}`, metric, asc: true, scope, phase: 0, min, ...more }]
export const RANKINGS: Ranking[] = [
  ...pair('career-net', 'career net rating', 'net', 'career', 5000), ...pair('career-on', 'career on-court net rating', 'onNet', 'career', 5000), ...pair('career-off', 'career off-court net rating', 'offNet', 'career', 5000), ...pair('career-diff', 'career on/off difference', 'diff', 'career', 5000),
  ...pair('season-net', 'single-season net rating', 'net', 'season', 1000), ...pair('season-diff', 'single-season on/off difference', 'diff', 'season', 1000), ...pair('playoff-net', 'playoff on-court net rating, career', 'onNet', 'career', 500, { phase: 1 }), ...pair('title-net', 'on-court net rating in a championship season', 'onNet', 'season', 500, { champions: true }),
  ...pair('ortg', 'offensive rating, career', 'ortg', 'career', 5000),
  { id: 'drtg-best', title: 'Best defensive rating, career', metric: 'drtg', asc: true, scope: 'career', phase: 0, min: 5000 }, { id: 'drtg-worst', title: 'Worst defensive rating, career', metric: 'drtg', asc: false, scope: 'career', phase: 0, min: 5000 },
]

// ——— Franchises and lineups ———
const NOW_CODE: Record<string, string> = { NJN: 'BKN', NYN: 'BKN', SEA: 'OKC', VAN: 'MEM', NOH: 'NOP', NOO: 'NOP', NOK: 'NOP', CHR: 'CHA', WA1: 'WAS', BAL: 'WAS', CAP: 'WAS', CH2: 'WAS', CH3: 'WAS', SDC: 'LAC', BUF: 'LAC', KCK: 'SAC', KCO: 'SAC', CIN: 'SAC', ROC: 'SAC', SFW: 'GSW', PH1: 'GSW', MIE: 'LAL', FTW: 'DET', SYR: 'PHI', STL: 'ATL', MI1: 'ATL', TRI: 'ATL', SDR: 'HOU', NOJ: 'UTA', PHO: 'PHX', BRK: 'BKN' }
export const franchise = (code: string) => NOW_CODE[code] ?? code
export const FRANCHISES = [...new Set(live.length ? live.map((t) => franchise(t[0])) : TEAM_ROWS.filter((t) => t.end === metaJson.last).map((t) => franchise(t.team)))].map((c) => ({ code: c, name: teamName(c === 'PHX' ? 'PHO' : c) })).sort((a, b) => a.name.localeCompare(b.name))
export const nameTeam = (code: string) => teamName(code === 'PHX' ? 'PHO' : code)
// ——— This season's teams: whole season, home, away and last ten games ———
export const UPDATED = nowJson.updatedAt
type RawSplit = [string, number, 0 | 1, Games, number, number, number, number, number]
const splits = new Map(((live.length ? nowJson.splits : []) as unknown as RawSplit[]).map(([t, , phase, games, w, l, poss, pts, against]) => [`${franchise(t)}|${phase}|${games}`, { w, l, poss, pts, against } as Split]))
export const boardTeams = (phase: 0 | 1): BoardTeam[] => TEAM_ROWS.filter((t) => t.end === NOW_END && t.phase === phase).map((t) => {
  const code = franchise(t.team), part = (g: Games) => splits.get(`${code}|${phase}|${g}`) ?? null
  return { code, name: nameTeam(code), all: { w: t.w, l: t.l, poss: t.poss, pts: t.pts, against: t.against }, home: part('home'), away: part('away'), last10: part('last10') }
})
/** One player's time with one team this season. Five players share every point scored and allowed, so `share` adds up to the team's net rating. */
export type Contribution = { id: string; g: number; min: number; rates: Rates; share: number | null }
export function contributions(code: string, phase: 0 | 1): Contribution[] {
  const t = TEAM_ROWS.find((x) => x.end === NOW_END && x.phase === phase && franchise(x.team) === code), f = scale[String(NOW_END)]?.[String(phase)] ?? 1, lg = leagueRating(NOW_END, phase) ?? 0
  if (!t || !live.length) return []
  return (nowJson.players as unknown as Raw[]).filter((r) => r[2] === phase && franchise(r[3]) === code && r[4] > 0).map(([id, , , , g, min, ortg, used, drtg, onMin = 0, oP = 0, oPts = 0, dP = 0, dPts = 0, xoP = 0, xoPts = 0, xdP = 0, xdPts = 0]) => ({
    id: String(id), g, min, share: onMin ? (100 * (oPts - dPts)) / 5 / t.poss : null,
    rates: rates({ g, min, made: ortg === null ? 0 : (ortg * used) / 100, used: ortg === null ? 0 : used, defMin: drtg === null ? 0 : min, defSum: drtg === null ? 0 : drtg * min, onMin, oP: oP * f, oPts, dP: dP * f, dPts, xoP: xoP * f, xoPts, xdP: xdP * f, xdPts, lgO: lg * oP * f, lgD: lg * dP * f }),
  }))
}

type RawLine = [string, number, 0 | 1, number[], number, number, number, number, number, number]
export type Lineup = { team: string; end: number; phase: 0 | 1; ids: string[]; g: number; min: number; o: number; d: number; net: number; poss: number }
export const LINEUPS: Lineup[] = [...(lineupsJson.rows as unknown as RawLine[]), ...(NOW_END > metaJson.last ? (nowJson.lineups as unknown as RawLine[]) : [])].map(([t, end, phase, ids, g, min, oP, oPts, dP, dPts]) => { const f = scale[String(end)]?.[String(phase)] ?? 1, o = (100 * oPts) / (oP * f), d = (100 * dPts) / (dP * f); return { team: t, end, phase, ids: ids.map(String), g, min, o, d, net: o - d, poss: Math.round(((oP + dP) * f) / 2) } })

// ——— This season's extras, for the stats pages and the Clutch race ———
export const USAGE = nowJson.usage as Record<string, number>
/** Last five minutes with the score within five: points, field goals, free throws, assists, turnovers, games. */
export type Clutch = { id: string; pts: number; fg: number; fga: number; ft: number; fta: number; ast: number; tov: number; g: number }
export const CLUTCH: Clutch[] = (nowJson.clutch as unknown as number[][]).filter((c) => c[2] === 0).map(([id, , , pts, fg, fga, ft, fta, ast, tov, g]) => ({ id: String(id), pts, fg, fga, ft, fta, ast, tov, g })).sort((a, b) => b.pts - a.pts)
