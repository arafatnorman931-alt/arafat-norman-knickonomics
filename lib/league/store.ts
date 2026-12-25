// The site's single source for current-season player data. Pages import from here, not from the
// JSON files, so every page shows the same numbers with the same dates.
import calibration from '@/data/awards/calibration.json'
import { largestRemainder } from '@/lib/awards/percentages'
import leagueJson from '@/data/league/current.json'
import totalsJson from '@/data/current-season.json'
import ratingsJson from '@/data/ratings/today.json'
import { nbaPersonId } from '@/lib/media'
import historyJson from '@/data/league/rank-history.json'
import { mergeLeague } from '@/lib/league/merge.mjs'
import { applyMoves, mergePosts } from '@/lib/news/news.mjs'
import postsJson from '@/data/news/posts.json'
import { runRace, raceWeights, scorePlayers } from '@/lib/league/player-model.mjs'

export type Src = { label: string; url: string }
export type Injury = { id: string; name: string; team: string; status: 'O' | 'D' | 'S'; part: string; updated: string; timeline: string; note: string }
export type LeagueRow = {
  id: string; name: string; age: number | null; team: string; statTeam: string; pos: string; nbaId?: number
  g: number; gs: number | null; startShare: number | null; mp: number
  pts: number; trb: number; drb: number; ast: number; stl: number; blk: number; tov: number; tp: number; fga: number; fta: number
  fgT: number; fgaT: number; tpT: number; tpaT: number; ftT: number; ftaT: number; ptsT: number
  trbT?: number | null; astT?: number | null; stlT?: number | null; blkT?: number | null; tovT?: number | null; mpT?: number | null
  per?: number | null; ts?: number | null; dws?: number | null; obpm?: number | null; dbpm?: number | null; bpm?: number | null; vorp?: number | null
  /** From play-by-play and box scores: share of plays used, points per 100 possessions, possessions played. */
  usg?: number | null; ortg?: number | null; drtg?: number | null; net?: number | null; onNet?: number | null; onOff?: number | null; poss?: number | null
  last?: string; rookie: boolean; salary: number | null; injury: Injury | null
}
export type Scored = LeagueRow & { q: boolean; off: number; def: number; two: number; best: number; mv: number }
export type RaceRow = { rank: number; id: string; score: number; player: Scored; team?: string }
type Section<T> = { asOf: string; source: Src; rows: T[] }
type LeagueFile = { season: string; box: Section<{ id: string }>; advanced: Section<{ id: string }>; salaries: Section<{ id: string; team: string; amount: number }>; injuries: Section<Injury> }

export const LEAGUE = leagueJson as unknown as LeagueFile
export const LEAGUE_SEASON = LEAGUE.season
/** Team changes come from the contract list plus official trades announced after it. */
const inYear = (ratingsJson.season as number) === Number(leagueJson.season.slice(0, 4)) + 1
const RATED = new Map((inYear ? (ratingsJson.rows as unknown as (number | null)[][]) : []).map(([id, usg, ortg, drtg, net, onNet, onOff, poss]) => [id, { usg, ortg, drtg, net, onNet, onOff, poss }]))
export const RATINGS_THROUGH = ratingsJson.through
/** Scoring in the last five minutes with the score within five: [NBA id, points, FG, FGA, FT, FTA, assists, turnovers, games]. */
export const CLUTCH_ROWS = inYear ? (ratingsJson.clutch as unknown as number[][]) : []
/** An injury note is dropped once the player has been in a game after it was written. */
const current = (r: LeagueRow) => (r.injury && r.last && r.last > r.injury.updated ? null : r.injury)
export const LEAGUE_ROWS = (applyMoves(mergeLeague(leagueJson, totalsJson), mergePosts(postsJson), leagueJson.salaries.asOf) as LeagueRow[]).map((r) => ({ ...r, ...RATED.get(Number(r.nbaId ?? nbaPersonId(r.id))), injury: current(r) }))
export const LEAGUE_BY_ID = new Map(LEAGUE_ROWS.map((r) => [r.id, r]))
export const LEAGUE_GAMES = Math.max(1, ...LEAGUE_ROWS.map((r) => r.g))

/** Most games any player listed with the team has played: a stand-in for team games played. */
const teamMax = new Map<string, number>()
for (const r of LEAGUE_ROWS) teamMax.set(r.statTeam, Math.max(teamMax.get(r.statTeam) ?? 0, r.g))
export const teamGames = (r: LeagueRow) => teamMax.get(r.statTeam) ?? r.g

const scored = scorePlayers(LEAGUE_ROWS) as { players: Scored[]; maxG: number }
export const SCORED = scored.players
export const race = (id: string, limit = 10) => runRace(scored, id, limit) as RaceRow[]

/** ABO's estimate for one winner, in hundredths of a percent. The whole pool adds up to exactly 10,000. */
export type RaceChance = { shares: Map<string, number>; pool: number }
const chances = new Map<string, RaceChance>()
export function raceChances(id: string): RaceChance | null {
  const c = (calibration.races as Record<string, { steepness: number }>)[id]
  if (!c) return null
  const had = chances.get(id)
  if (had) return had
  const w = raceWeights(scored, id, c.steepness) as { id: string; weight: number }[]
  const h = largestRemainder(w.map((x) => x.weight))
  const out = { shares: new Map(w.map((x, i) => [x.id, h[i]])), pool: w.length }
  chances.set(id, out)
  return out
}

export type HistoryDay = { date: string; cats: Record<string, [string, number][]> }
export const HISTORY = (historyJson as unknown as { season: string; days: HistoryDay[] }).days

export type Movement = { previous: number | null; change: number | null; trend: { date: string; rank: number }[] }
/** Rank movement against the previous stored day. Null when there is no earlier day to compare. */
export function movement(key: string, id: string, rankNow: number): Movement {
  const days = HISTORY.filter((d) => d.cats[key])
  const trend = days.flatMap((d) => {
    const i = d.cats[key].findIndex(([x]) => x === id)
    return i < 0 ? [] : [{ date: d.date, rank: i + 1 }]
  })
  const prior = days.length > 1 ? days[days.length - 2] : undefined
  const i = prior ? prior.cats[key].findIndex(([x]) => x === id) : -1
  return { previous: i < 0 ? null : i + 1, change: i < 0 ? null : i + 1 - rankNow, trend }
}
