// Rankings, advanced statistics and rare feats, all calculated from the DatabaseBasketball archive
// (to 2009–10) and SportsDataverse box scores (after that). Nothing here is typed in: every claim is a count or a sum over the rows on file, and a
// statistic the league did not record that year stays null.
export const FIELDS = ['g', 'min', 'pts', 'trb', 'ast', 'stl', 'blk', 'tov', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta', 'orb', 'drb', 'pf'] as const
export type Field = (typeof FIELDS)[number]
export type Line = Record<Field, number | null> & { g: number; pts: number; fg: number; fga: number; ft: number; fta: number }
export type SeasonRow = Line & { id: string; end: number; phase: 0 | 1; team: string }
export type Packed = [number, number, string, number, ...(number | null)[]]
export type TeamSeason = Record<string, number>
export const seasonLabel = (end: number) => `${end - 1}–${String(end).slice(-2)}`

const add = (a: number | null, b: number | null) => (a === null || b === null ? null : a + b)
export function sum(rows: Line[]): Line {
  const out = Object.fromEntries(FIELDS.map((k) => [k, 0])) as unknown as Line
  for (const r of rows) for (const k of FIELDS) (out as Record<Field, number | null>)[k] = add(out[k], r[k])
  return out
}
/** Playoff figures the league kept but the archive does not have. It stores them as 0, which would read as a real zero. */
const PLAYOFF_GAPS: [Field, number, number][] = [['stl', 1974, 1977], ['blk', 1974, 1977], ['orb', 1974, 1979], ['drb', 1974, 1979], ['tov', 1978, 1979]]
export const playoffGap = (k: Field, end: number) => PLAYOFF_GAPS.some(([f, a, b]) => f === k && end >= a && end <= b)
/** One row per player, season and phase. Split rows without a combined line are added together. */
export function unpackAll(shards: Record<string, Packed[]>[]): SeasonRow[] {
  const by = new Map<string, SeasonRow>()
  for (const shard of shards) for (const [id, rows] of Object.entries(shard)) for (const r of rows) {
    const line = Object.fromEntries(FIELDS.map((k, i) => [k, r[1] === 1 && r[i + 3] === 0 && playoffGap(k, r[0]) ? null : (r[i + 3] as number | null)])) as unknown as Line
    const key = `${id}|${r[0]}|${r[1]}`
    const had = by.get(key)
    by.set(key, had ? { ...sum([had, line]), id, end: r[0], phase: r[1] as 0 | 1, team: 'TOT' } : { ...line, id, end: r[0], phase: r[1] as 0 | 1, team: r[2] })
  }
  return [...by.values()]
}

// ——— Rates ———
const div = (a: number | null, b: number | null) => (a === null || b === null || b <= 0 ? null : a / b)
export const pg = (r: Line, k: Field) => div(r[k], r.g)
export const per36 = (r: Line, k: Field) => (r[k] === null || !r.min ? null : (r[k]! * 36) / r.min)
export const tsPct = (r: Line) => div(r.pts, 2 * (r.fga + 0.44 * r.fta))
export const efgPct = (r: Line) => (r.fga > 0 ? (r.fg + 0.5 * (r.tp ?? 0)) / r.fga : null)
export const tovPct = (r: Line) => (r.tov === null ? null : div(100 * r.tov, r.fga + 0.44 * r.fta + r.tov))

export type Advanced = { ts: number | null; efg: number | null; tovPct: number | null; per: number | null; usg: number | null; astPct: number | null; trbPct: number | null; per100: Partial<Record<Field, number | null>> | null }
const teamMinutes = (t: TeamSeason) => (t.won + t.lost) * 48 // regulation only; overtime is not in the archive

/** League context for one season, summed from every team. PER needs turnovers, so it starts in 1977–78. */
export function leagueContext(teams: TeamSeason[]) {
  if (!teams.length) return null
  const T = (k: string) => teams.reduce((a, t) => a + t[k], 0)
  const l = { fg: T('fg'), fga: T('fga'), ft: T('ft'), fta: T('fta'), orb: T('orb'), trb: T('trb'), ast: T('ast'), tov: T('tov'), pf: T('pf'), pts: T('pts') }
  const pace = teams.reduce((a, t) => a + t.pace, 0) / teams.length
  if (!l.tov || !l.orb || !pace) return { ...l, pace, vop: 0, drbp: 0, factor: 0, ok: false }
  return { ...l, pace, vop: l.pts / (l.fga - l.orb + l.tov + 0.44 * l.fta), drbp: (l.trb - l.orb) / l.trb, factor: 2 / 3 - (0.5 * (l.ast / l.fg)) / (2 * (l.fg / l.ft)), ok: true }
}
type Ctx = NonNullable<ReturnType<typeof leagueContext>>
/** Hollinger's published PER before it is scaled so the league average is 15. */
export function unadjustedPer(r: Line, l: Ctx, t: TeamSeason | null): number | null {
  if (!l.ok || !r.min || r.tov === null || r.orb === null || r.trb === null || r.stl === null || r.blk === null || r.ast === null || r.pf === null) return null
  const share = t ? t.ast / t.fg : l.ast / l.fg
  const u = (r.tp ?? 0) + (2 / 3) * r.ast + (2 - l.factor * share) * r.fg + r.ft * 0.5 * (1 + (1 - share) + (2 / 3) * share)
    - l.vop * r.tov - l.vop * l.drbp * (r.fga - r.fg) - l.vop * 0.44 * (0.44 + 0.56 * l.drbp) * (r.fta - r.ft)
    + l.vop * (1 - l.drbp) * (r.trb - r.orb) + l.vop * l.drbp * r.orb + l.vop * r.stl + l.vop * l.drbp * r.blk
    - r.pf * (l.ft / l.pf - 0.44 * (l.fta / l.pf) * l.vop)
  return ((t && t.pace ? l.pace / t.pace : 1) * u) / r.min
}
export function advanced(r: Line, t: TeamSeason | null, l: Ctx | null, scale: number | null): Advanced {
  const base = { ts: tsPct(r), efg: efgPct(r), tovPct: tovPct(r) }
  const u = l && t && scale ? unadjustedPer(r, l, t) : null
  const per = u === null || !scale ? null : u * scale
  if (!t || !r.min) return { ...base, per, usg: null, astPct: null, trbPct: null, per100: null }
  const tm = teamMinutes(t)
  const share = r.min / (tm) // share of a floor position
  const usg = r.tov === null || !t.tov ? null : (100 * (r.fga + 0.44 * r.fta + r.tov)) / (share * (t.fga + 0.44 * t.fta + t.tov))
  const astPct = r.ast === null ? null : (100 * r.ast) / (share * t.fg - r.fg)
  const trbPct = r.trb === null || !t.oppTrb ? null : (100 * r.trb) / (share * (t.trb + t.oppTrb))
  const poss = t.pace ? (t.pace * r.min) / 48 : null
  const per100 = poss === null || !l?.ok ? null : Object.fromEntries((['pts', 'trb', 'ast', 'stl', 'blk', 'tov'] as Field[]).map((k) => [k, r[k] === null ? null : (100 * r[k]!) / poss]))
  return { ...base, per, usg, astPct: astPct !== null && Number.isFinite(astPct) && astPct >= 0 ? astPct : null, trbPct, per100 }
}

// ——— Statistic definitions shared by the leaders page and the profiles ———
export type Stat = { key: string; label: string; short: string; kind: 'count' | 'pct' | 'index'; field?: Field; value?: (r: Line) => number | null; made?: Field; seasonMin?: number; careerMin?: number; playoffMin?: number; since: number; unit: string }
const count = (key: Field, label: string, short: string, since: number): Stat => ({ key, label, short, kind: 'count', field: key, since, unit: label.toLowerCase() })
export const STATS: Stat[] = [
  count('pts', 'Points', 'PTS', 1947), count('trb', 'Rebounds', 'REB', 1951), count('ast', 'Assists', 'AST', 1947),
  count('stl', 'Steals', 'STL', 1974), count('blk', 'Blocks', 'BLK', 1974), count('tp', 'Three-pointers', '3PM', 1980),
  count('fg', 'Field goals', 'FGM', 1947), count('ft', 'Free throws', 'FTM', 1947), count('tov', 'Turnovers', 'TOV', 1978),
  count('min', 'Minutes', 'MIN', 1952), count('g', 'Games', 'G', 1947),
  { key: 'fgPct', label: 'Field goal percentage', short: 'FG%', kind: 'pct', value: (r) => div(r.fg, r.fga), made: 'fg', seasonMin: 300, careerMin: 2000, playoffMin: 100, since: 1947, unit: 'from the field' },
  { key: 'tpPct', label: 'Three-point percentage', short: '3P%', kind: 'pct', value: (r) => div(r.tp, r.tpa), made: 'tp', seasonMin: 55, careerMin: 250, playoffMin: 20, since: 1980, unit: 'from three' },
  { key: 'ftPct', label: 'Free throw percentage', short: 'FT%', kind: 'pct', value: (r) => div(r.ft, r.fta), made: 'ft', seasonMin: 125, careerMin: 1200, playoffMin: 50, since: 1947, unit: 'on free throws' },
  { key: 'ts', label: 'True shooting percentage', short: 'TS%', kind: 'pct', value: tsPct, made: 'fg', seasonMin: 300, careerMin: 2000, playoffMin: 100, since: 1947, unit: 'true shooting' },
  { key: 'efg', label: 'Effective field goal percentage', short: 'eFG%', kind: 'pct', value: efgPct, made: 'fg', seasonMin: 300, careerMin: 2000, playoffMin: 100, since: 1947, unit: 'effective field goal percentage' },
]
export const statOf = (key: string) => STATS.find((s) => s.key === key) ?? STATS[0]
export type Mode = 'pergame' | 'total' | 'per36'
export const CAREER_GAMES = 400
export const PLAYOFF_GAMES = 25

export function valueOf(s: Stat, r: Line, mode: Mode): number | null {
  if (s.kind !== 'count') return s.value!(r)
  if (mode === 'total' || s.key === 'g') return r[s.field!]
  return mode === 'per36' ? (s.key === 'min' ? null : per36(r, s.field!)) : pg(r, s.field!)
}
/** The rule a player must meet. Season minimums shrink with shortened schedules. */
export function rule(s: Stat, scope: 'season' | 'career', phase: 0 | 1, mode: Mode, windowed = false): string {
  if (s.kind === 'count' && (mode === 'total' || s.key === 'g')) return 'No minimum: totals count every game'
  if (phase === 1) return s.kind === 'pct' ? `${s.playoffMin} ${madeWord(s)} made in the playoffs${scope === 'season' ? ' that year (ABO minimum)' : ' (ABO minimum)'}` : scope === 'season' ? '5 playoff games that year (ABO minimum)' : `${PLAYOFF_GAMES} playoff games`
  if (scope === 'season') return s.kind === 'pct' ? `${s.seasonMin} ${madeWord(s)} made per 82 games, prorated` : '70% of the season’s games (58 of 82)'
  return s.kind === 'pct' ? `${(windowed ? Math.round(s.careerMin! / 4) : s.careerMin!).toLocaleString('en-US')} ${madeWord(s)} made` : `${windowed ? CAREER_GAMES / 4 : CAREER_GAMES} games`
}
const madeWord = (s: Stat) => ({ fg: 'field goals', tp: 'threes', ft: 'free throws' })[s.made as 'fg' | 'tp' | 'ft']
export function qualifies(s: Stat, r: Line, scope: 'season' | 'career', phase: 0 | 1, mode: Mode, seasonGames: number, windowed = false): boolean {
  if (s.kind === 'count' && (mode === 'total' || s.key === 'g')) return true
  const made = s.made ? r[s.made] : null
  if (phase === 1) return s.kind === 'pct' ? (made ?? 0) >= s.playoffMin! : r.g >= (scope === 'season' ? 5 : PLAYOFF_GAMES)
  if (scope === 'season') return s.kind === 'pct' ? (made ?? 0) >= Math.floor((s.seasonMin! * seasonGames) / 82) : r.g >= Math.ceil((58 * seasonGames) / 82)
  return s.kind === 'pct' ? (made ?? 0) >= (windowed ? s.careerMin! / 4 : s.careerMin!) : r.g >= (windowed ? CAREER_GAMES / 4 : CAREER_GAMES)
}

export type Ranked<T> = { row: T; value: number; rank: number }
export function rankBy<T>(rows: T[], value: (r: T) => number | null): Ranked<T>[] {
  const list = rows.flatMap((row) => { const v = value(row); return v === null || !Number.isFinite(v) ? [] : [{ row, value: v, rank: 0 }] }).sort((a, b) => b.value - a.value)
  list.forEach((x, i) => { x.rank = i > 0 && list[i - 1].value === x.value ? list[i - 1].rank : i + 1 })
  return list
}

// ——— Rare combinations ———
/** Round-number bars, so a combination is one a fan would recognise rather than one cut to fit. */
const BARS: { key: string; word: string; steps: number[]; value: (r: Line) => number | null; fmt: (n: number) => string }[] = [
  { key: 'pts', word: 'points', steps: [10, 15, 20, 25, 30, 35], value: (r) => pg(r, 'pts'), fmt: String },
  { key: 'trb', word: 'rebounds', steps: [5, 8, 10, 12, 15, 20], value: (r) => pg(r, 'trb'), fmt: String },
  { key: 'ast', word: 'assists', steps: [5, 8, 10, 12], value: (r) => pg(r, 'ast'), fmt: String },
  { key: 'stl', word: 'steals', steps: [2, 3], value: (r) => pg(r, 'stl'), fmt: String },
  { key: 'blk', word: 'blocks', steps: [2, 3, 4], value: (r) => pg(r, 'blk'), fmt: String },
  { key: 'tp', word: 'threes', steps: [2, 3], value: (r) => pg(r, 'tp'), fmt: String },
  { key: 'fgp', word: 'shooting', steps: [0.5, 0.55, 0.6], value: (r) => div(r.fg, r.fga), fmt: (n) => `${Math.round(n * 100)}%` },
]
export type Combo = { parts: [number, number][]; key: string }
const bar = (r: Line, i: number) => { const v = BARS[i].value(r); if (v === null) return null; const s = BARS[i].steps.filter((x) => v >= x); return s.length ? s[s.length - 1] : null }
export function combosFor(r: Line): Combo[] {
  const hit = BARS.map((_, i) => [i, bar(r, i)] as const).filter((x): x is readonly [number, number] => x[1] !== null)
  const out: Combo[] = []
  const push = (parts: (readonly [number, number])[]) => out.push({ parts: parts.map((p) => [p[0], p[1]]), key: parts.map((p) => p.join(':')).join('|') })
  for (let a = 0; a < hit.length; a++) for (let b = a + 1; b < hit.length; b++) { push([hit[a], hit[b]]); for (let c = b + 1; c < hit.length; c++) push([hit[a], hit[b], hit[c]]) }
  return out
}
/** A list id for a combination of season averages: combo-pts25-trb10-fgp50. */
export const comboId = (c: Combo) => ['combo', ...c.parts.map(([i, n]) => BARS[i].key + (BARS[i].key === 'fgp' ? Math.round(n * 100) : n))].join('-')
export function comboOfId(id: string): Combo | null {
  const [head, ...l] = id.split('-'); if (head !== 'combo' || !l.length || l.length > 3) return null
  const parts: [number, number][] = []
  for (const x of l) { const m = /^([a-z]+)(\d+)$/.exec(x), i = m ? BARS.findIndex((b) => b.key === m[1]) : -1, n = m ? Number(m[2]) / (m[1] === 'fgp' ? 100 : 1) : 0; if (i < 0 || !BARS[i].steps.includes(n) || parts.some((p) => p[0] === i)) return null; parts.push([i, n]) }
  return { parts, key: parts.map((p) => p.join(':')).join('|') }
}
export const meets = (r: Line, c: Combo) => c.parts.every(([i, n]) => { const v = BARS[i].value(r); return v !== null && v >= n })
export function comboText(c: Combo): string {
  const counts = c.parts.filter(([i]) => BARS[i].key !== 'fgp').map(([i, n]) => `${BARS[i].fmt(n)} ${BARS[i].word}`)
  const pct = c.parts.find(([i]) => BARS[i].key === 'fgp')
  const list = counts.length < 2 ? counts.join('') : `${counts.slice(0, -1).join(', ')} and ${counts[counts.length - 1]}`
  return `at least ${list} a game${pct ? ` on ${BARS[pct[0]].fmt(pct[1])} shooting` : ''}`
}
export const comboSince = (c: Combo) => Math.max(1947, ...c.parts.map(([i]) => ({ stl: 1974, blk: 1974, tp: 1980, trb: 1951 })[BARS[i].key as 'stl'] ?? 1947))
