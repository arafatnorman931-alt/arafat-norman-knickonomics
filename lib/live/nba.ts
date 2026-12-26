// Shapes and time helpers for the live scores UI. The data itself comes from lib/live/feed.ts.

export type LiveTeam = { tricode: string; name: string; score: number | null; wins: number | null; losses: number | null; periods: (number | null)[] }
export type LiveGame = {
  gameId: string
  /** Game day in New York. */
  date?: string
  status: 'scheduled' | 'live' | 'final'
  statusText: string
  period: number | null
  clock: string | null
  startUtc: string | null
  home: LiveTeam
  away: LiveTeam
}
export type Envelope<T> = { data: T; fetchedAt: string; source: string; stale: boolean; error?: string }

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

export type ScheduledGame = { gameId: string; startUtc: string | null; home: string; away: string; arena: string }

/** Data older than this is labelled delayed on the page. */
export const DELAYED_AFTER_MS = 2 * 60_000

export function isDelayed(fetchedAt: string, now = Date.now(), maxAge = DELAYED_AFTER_MS): boolean {
  const t = Date.parse(fetchedAt)
  return !Number.isFinite(t) || now - t > maxAge
}

/** "Today" in New York (NBA schedule dates are Eastern). */
export function easternDate(d = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
}
