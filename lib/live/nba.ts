// Normalisers for the NBA's public live-data JSON (cdn.nba.com/static/json/...).
// The server routes in app/api/nba/* fetch these with a short cache; the page never talks to
// the NBA directly. Unknown or missing fields become null — nothing is filled in.

export const LIVE_SOURCES = {
  scoreboard: 'https://cdn.nba.com/static/json/liveData/scoreboard/todaysScoreboard_00.json',
  boxscore: (gameId: string) => `https://cdn.nba.com/static/json/liveData/boxscore/boxscore_${gameId}.json`,
  schedule: 'https://cdn.nba.com/static/json/staticData/scheduleLeagueV2.json',
}

export type LiveTeam = { tricode: string; name: string; score: number | null; wins: number | null; losses: number | null; periods: (number | null)[] }
export type LiveGame = {
  gameId: string
  status: 'scheduled' | 'live' | 'final'
  statusText: string
  period: number | null
  clock: string | null
  startUtc: string | null
  home: LiveTeam
  away: LiveTeam
}
export type Envelope<T> = { data: T; fetchedAt: string; source: string; stale: boolean; error?: string }

const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : typeof x === 'string' && x.trim() !== '' && Number.isFinite(Number(x)) ? Number(x) : null)
const str = (x: unknown): string => (typeof x === 'string' ? x : '')

function team(t: any): LiveTeam {
  return {
    tricode: str(t?.teamTricode),
    name: [str(t?.teamCity), str(t?.teamName)].filter(Boolean).join(' '),
    score: num(t?.score),
    wins: num(t?.wins),
    losses: num(t?.losses),
    periods: Array.isArray(t?.periods) ? t.periods.map((p: any) => num(p?.score)) : [],
  }
}

/** "PT05M32.00S" → "5:32". */
export function isoClock(c: unknown): string | null {
  const m = /^PT(\d+)M(\d+(?:\.\d+)?)S$/.exec(str(c))
  if (!m) return null
  const sec = Math.floor(Number(m[2]))
  return `${Number(m[1])}:${String(sec).padStart(2, '0')}`
}

export function normalizeScoreboard(json: any): { gameDate: string | null; games: LiveGame[] } {
  const sb = json?.scoreboard
  if (!sb || !Array.isArray(sb.games)) throw new Error('Unexpected scoreboard format')
  return {
    gameDate: str(sb.gameDate) || null,
    games: sb.games.map((g: any) => ({
      gameId: str(g.gameId),
      status: g.gameStatus === 2 ? 'live' : g.gameStatus === 3 ? 'final' : 'scheduled',
      statusText: str(g.gameStatusText).trim(),
      period: num(g.period),
      clock: isoClock(g.gameClock),
      startUtc: str(g.gameTimeUTC) || null,
      home: team(g.homeTeam),
      away: team(g.awayTeam),
    })),
  }
}

export type BoxPlayer = {
  personId: number | null
  name: string
  jersey: string
  position: string
  starter: boolean
  played: boolean
  minutes: string | null
  pts: number | null; reb: number | null; ast: number | null; stl: number | null; blk: number | null; tov: number | null
  fgm: number | null; fga: number | null; tpm: number | null; tpa: number | null; ftm: number | null; fta: number | null
  plusMinus: number | null
}
export type BoxTeam = { tricode: string; name: string; score: number | null; players: BoxPlayer[] }
export type BoxScore = { gameId: string; statusText: string; home: BoxTeam; away: BoxTeam }

function boxTeam(t: any): BoxTeam {
  return {
    tricode: str(t?.teamTricode),
    name: [str(t?.teamCity), str(t?.teamName)].filter(Boolean).join(' '),
    score: num(t?.score),
    players: (Array.isArray(t?.players) ? t.players : []).map((p: any) => {
      const s = p?.statistics ?? {}
      return {
        personId: num(p?.personId),
        name: str(p?.name) || [str(p?.firstName), str(p?.familyName)].join(' ').trim(),
        jersey: str(p?.jerseyNum),
        position: str(p?.position),
        starter: p?.starter === '1' || p?.starter === 1 || p?.starter === true,
        played: p?.played === '1' || p?.played === 1 || p?.played === true,
        minutes: isoClock(s.minutes) ?? (str(s.minutesCalculated) || null),
        pts: num(s.points), reb: num(s.reboundsTotal), ast: num(s.assists), stl: num(s.steals), blk: num(s.blocks), tov: num(s.turnovers),
        fgm: num(s.fieldGoalsMade), fga: num(s.fieldGoalsAttempted), tpm: num(s.threePointersMade), tpa: num(s.threePointersAttempted),
        ftm: num(s.freeThrowsMade), fta: num(s.freeThrowsAttempted), plusMinus: num(s.plusMinusPoints),
      }
    }),
  }
}

export function normalizeBoxscore(json: any): BoxScore {
  const g = json?.game
  if (!g) throw new Error('Unexpected box score format')
  return { gameId: str(g.gameId), statusText: str(g.gameStatusText).trim(), home: boxTeam(g.homeTeam), away: boxTeam(g.awayTeam) }
}

export type ScheduledGame = { gameId: string; startUtc: string | null; home: string; away: string; arena: string }

/** Games from `fromIso` (inclusive) over the next `days` days. */
export function normalizeSchedule(json: any, fromIso: string, days = 7): ScheduledGame[] {
  const dates = json?.leagueSchedule?.gameDates
  if (!Array.isArray(dates)) throw new Error('Unexpected schedule format')
  const from = Date.parse(fromIso)
  const to = from + days * 86_400_000
  const out: ScheduledGame[] = []
  for (const d of dates) {
    for (const g of Array.isArray(d?.games) ? d.games : []) {
      const t = Date.parse(str(g?.gameDateTimeUTC))
      if (!Number.isFinite(t) || t < from || t >= to) continue
      out.push({ gameId: str(g.gameId), startUtc: str(g.gameDateTimeUTC), home: str(g?.homeTeam?.teamTricode), away: str(g?.awayTeam?.teamTricode), arena: str(g?.arenaName) })
    }
  }
  return out.sort((a, b) => (a.startUtc ?? '').localeCompare(b.startUtc ?? ''))
}

/** Data older than this is labelled delayed on the page. */
export const DELAYED_AFTER_MS = 2 * 60_000

export function isDelayed(fetchedAt: string, now = Date.now()): boolean {
  const t = Date.parse(fetchedAt)
  return !Number.isFinite(t) || now - t > DELAYED_AFTER_MS
}

/** "Today" in New York (NBA schedule dates are Eastern). */
export function easternDate(d = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
}

/**
 * Fallback scoreboard built from the season schedule feed, which carries each game's status and
 * score but refreshes less often than the live feed. Always served as delayed.
 */
export function scoreboardFromSchedule(json: any, dateEt: string): { gameDate: string; games: LiveGame[] } {
  const dates = json?.leagueSchedule?.gameDates
  if (!Array.isArray(dates)) throw new Error('Unexpected schedule format')
  const [y, m, d] = dateEt.split('-')
  const label = `${m}/${d}/${y}`
  const games: LiveGame[] = []
  for (const day of dates) {
    for (const g of Array.isArray(day?.games) ? day.games : []) {
      const est = str(g?.gameDateEst).slice(0, 10)
      if (est !== dateEt && !str(day?.gameDate).startsWith(label)) continue
      games.push({
        gameId: str(g.gameId),
        status: g.gameStatus === 2 ? 'live' : g.gameStatus === 3 ? 'final' : 'scheduled',
        statusText: str(g.gameStatusText).trim(),
        period: null,
        clock: null,
        startUtc: str(g.gameDateTimeUTC) || null,
        home: team(g.homeTeam),
        away: team(g.awayTeam),
      })
    }
  }
  return { gameDate: dateEt, games }
}
