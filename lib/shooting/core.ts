// 50–40–90 shooting maths: percentages, thresholds, qualification minimums and "makes short".
//
// A 50–40–90 season is FG% ≥ .500, 3P% ≥ .400 and FT% ≥ .900 while meeting the league's
// minimums for each percentage. Percentages are judged on the three-decimal figure the
// league and Basketball-Reference publish (.4996 displays as .500 and counts).
//
// Minimums used here are today's NBA / Basketball-Reference minimums: 300 field goals,
// 82 three-pointers and 125 free throws made, prorated for shortened seasons. Earlier eras
// used different minimums (Dirk Nowitzki's 2006–07 season met the 55-three minimum then in
// force), so "qualified" on near-miss seasons means "would qualify under today's rules".

export const THRESHOLDS = { fg: 0.5, tp: 0.4, ft: 0.9 } as const
export const MINIMUMS_PER_82 = { fg: 300, tp: 82, ft: 125 } as const
export type Kind = keyof typeof THRESHOLDS
export const KINDS: Kind[] = ['fg', 'tp', 'ft']
export const KIND_LABEL: Record<Kind, string> = { fg: 'FG%', tp: '3P%', ft: 'FT%' }

/** Regular-season length for seasons shorter than 82 games (team games). */
export const SEASON_GAMES: Record<string, { games: number; approximate?: boolean; note?: string }> = {
  '1998–99': { games: 50, note: 'Lockout season (50 games)' },
  '2011–12': { games: 66, note: 'Lockout season (66 games)' },
  '2019–20': { games: 72, approximate: true, note: 'Pandemic season: teams played 63–75 games; minimums prorated to 72 as an approximation' },
  '2020–21': { games: 72, note: '72-game season' },
}

export type Source = { label: string; url: string }

/** Season totals. Makes and attempts are counts; nothing here is ever estimated. */
export type ShootingLine = {
  g: number
  fg: number
  fga: number
  tp: number
  tpa: number
  ft: number
  fta: number
  /** Points, or null when not captured for this row. */
  pts: number | null
}

export type PlayerSeason = ShootingLine & {
  playerId: string
  name: string
  season: string
  team: string
  source: Source
  /** Date the figures were current (ISO). In-progress seasons change daily. */
  asOf?: string
  inProgress?: boolean
  /** In-progress seasons: most games any player has played so far (proxy for team games). */
  seasonGamesSoFar?: number
}

export function pct(makes: number, attempts: number): number | null {
  return attempts > 0 ? makes / attempts : null
}

/** The three-decimal figure as published (.5038 → .504). */
export function round3(x: number): number {
  return Math.round(x * 1000 + 1e-9) / 1000
}

export function fmtPct(x: number | null): string {
  if (x === null) return '—'
  const r = round3(x)
  return r >= 1 ? '1.000' : r.toFixed(3).replace(/^0/, '')
}

const MAKES: Record<Kind, ['fg' | 'tp' | 'ft', 'fga' | 'tpa' | 'fta']> = {
  fg: ['fg', 'fga'],
  tp: ['tp', 'tpa'],
  ft: ['ft', 'fta'],
}

export function makesAttempts(line: ShootingLine, kind: Kind): [number, number] {
  const [m, a] = MAKES[kind]
  return [line[m], line[a]]
}

export function pctOf(line: ShootingLine, kind: Kind): number | null {
  const [m, a] = makesAttempts(line, kind)
  return pct(m, a)
}

/** True when the published three-decimal percentage reaches the threshold. */
export function meets(line: ShootingLine, kind: Kind): boolean {
  const p = pctOf(line, kind)
  return p !== null && round3(p) >= THRESHOLDS[kind]
}

export function meetsAll(line: ShootingLine): boolean {
  return KINDS.every((k) => meets(line, k))
}

/**
 * How many of the player's misses would have had to go in (same attempts) for the published
 * percentage to reach the threshold. 0 when already there.
 */
export function makesShort(line: ShootingLine, kind: Kind): number | null {
  const [m, a] = makesAttempts(line, kind)
  if (a === 0) return null
  if (meets(line, kind)) return 0
  let k = Math.max(0, Math.ceil((THRESHOLDS[kind] - 0.0005) * a - m - 1e-9))
  // Guard against floating-point edge cases around the rounding boundary.
  while (k > 0 && round3((m + k - 1) / a) >= THRESHOLDS[kind]) k--
  while (round3((m + k) / a) < THRESHOLDS[kind] && k < a - m) k++
  return k
}

/** Percentage points below the threshold (0 when met), using published three-decimal values. */
export function shortfallPoints(line: ShootingLine, kind: Kind): number | null {
  const p = pctOf(line, kind)
  if (p === null) return null
  return Math.max(0, (THRESHOLDS[kind] - round3(p)) * 100)
}

/** Signed margin over the threshold in percentage points (negative when short). */
export function marginPoints(line: ShootingLine, kind: Kind): number | null {
  const p = pctOf(line, kind)
  if (p === null) return null
  return (round3(p) - THRESHOLDS[kind]) * 100
}

export type Qualification = {
  kind: Kind
  /** Makes required (prorated to the season length, or to games played so far in-season). */
  required: number
  made: number
  qualified: boolean
}

export function minimumsFor(season: string): { fg: number; tp: number; ft: number; games: number; approximate: boolean; note?: string } {
  const info = SEASON_GAMES[season]
  const games = info?.games ?? 82
  const scale = (n: number) => Math.ceil((n * games) / 82)
  return {
    fg: scale(MINIMUMS_PER_82.fg),
    tp: scale(MINIMUMS_PER_82.tp),
    ft: scale(MINIMUMS_PER_82.ft),
    games,
    approximate: Boolean(info?.approximate),
    note: info?.note,
  }
}

type QualRow = ShootingLine & { season: string; inProgress?: boolean; seasonGamesSoFar?: number }

/**
 * Completed seasons: makes vs today's minimums, prorated for shortened seasons.
 * In-progress seasons: makes vs the minimums prorated to games played so far
 * (seasonGamesSoFar ÷ 82) — i.e. "on pace to qualify".
 */
export function qualification(row: QualRow): Qualification[] {
  const mins = minimumsFor(row.season)
  return KINDS.map((kind) => {
    const [made] = makesAttempts(row, kind)
    const required = row.inProgress
      ? Math.ceil((MINIMUMS_PER_82[kind] * Math.max(1, row.seasonGamesSoFar ?? row.g)) / 82)
      : mins[kind]
    return { kind, required, made, qualified: made >= required }
  })
}

export function isQualified(row: QualRow): boolean {
  return qualification(row).every((q) => q.qualified)
}

export function ppg(line: ShootingLine): number | null {
  return line.g > 0 && line.pts !== null ? line.pts / line.g : null
}

/** Season label "2015–16" → end year 2016. */
export function seasonEndYear(season: string): number {
  const start = Number(season.slice(0, 4))
  return start + 1
}

/** Basketball-Reference style "2015-16" → site style "2015–16". */
export function toSiteSeason(s: string): string {
  return s.replace('-', '–')
}
