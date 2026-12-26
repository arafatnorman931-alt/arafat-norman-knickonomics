// Converts feed records to the shapes the Stats page already renders.
import gamesJson from '@/data/feeds/games.json'
import standingsJson from '@/data/feeds/standings.json'
import { countsForSeason, parseGame, parseStat } from '@/lib/feeds/balldontlie.mjs'
import type { BoxPlayer, BoxScore, LiveGame, LiveTeam, ScheduledGame } from '@/lib/live/nba'

export type StoredGame = ReturnType<typeof parseGame>
export const STORED = gamesJson as unknown as { season: string; updatedAt: string | null; games: StoredGame[] }
const records = new Map((standingsJson.rows as unknown as { team: string; w: number; l: number }[]).map((r) => [r.team, r]))

export function toLiveGame(g: StoredGame): LiveGame {
  const team = (t: StoredGame['home']): LiveTeam => ({ tricode: t.tricode, name: t.name, score: t.score, wins: records.get(t.tricode)?.w ?? null, losses: records.get(t.tricode)?.l ?? null, periods: t.periods })
  return {
    gameId: g.id, date: g.date, status: g.state === 'live' ? 'live' : g.state === 'final' ? 'final' : 'scheduled',
    statusText: g.state === 'live' ? [g.status, g.clock].filter((x, i, a) => x && a.indexOf(x) === i).join(' ') : g.state === 'postponed' ? 'Postponed' : g.status,
    period: g.period, clock: g.clock, startUtc: g.state === 'postponed' ? null : g.startUtc, home: team(g.home), away: team(g.away),
  }
}
const list = (json: any): StoredGame[] => {
  if (!Array.isArray(json?.data)) throw new Error('unexpected response format')
  return json.data.map(parseGame)
}
/** Today's games plus any from last night still being played. */
export const scoreboard = (today: string) => (json: any) => { const l = list(json); return { gameDate: today, games: l.filter((g) => g.date === today || g.state === 'live').map(toLiveGame), /** Everything the feed sent: today and yesterday. */ recent: l.map(toLiveGame) } }

export const schedule = (json: any): ScheduledGame[] => list(json).filter((g) => g.state === 'scheduled')
  .map((g) => ({ gameId: g.id, startUtc: g.startUtc, home: g.home.tricode, away: g.away.tricode, arena: '' }))
  .sort((a, b) => (a.startUtc ?? '').localeCompare(b.startUtc ?? ''))

export function boxscore(json: any): BoxScore {
  if (!Array.isArray(json?.data) || !json.data.length) throw new Error('no box score published yet')
  const game = json.data[0].game ?? {}
  const rows = json.data.map(parseStat)
  const side = (id: number, score: number | null) => {
    const raw = json.data.find((s: any) => s.team?.id === id)?.team
    const tricode = raw ? parseStat({ team: raw }).team : ''
    const players: BoxPlayer[] = rows.filter((r: any) => r.team === tricode).map((r: any) => ({
      personId: null, name: r.name, jersey: r.jersey, position: r.pos, starter: false, played: (r.min ?? 0) > 0,
      minutes: r.min === null ? null : `${Math.floor(r.min)}:${String(Math.round((r.min % 1) * 60)).padStart(2, '0')}`,
      pts: r.pts, reb: r.trb, ast: r.ast, stl: r.stl, blk: r.blk, tov: r.tov, fgm: r.fg, fga: r.fga, tpm: r.tp, tpa: r.tpa, ftm: r.ft, fta: r.fta, plusMinus: r.pm,
    })).sort((a: BoxPlayer, b: BoxPlayer) => (b.pts ?? 0) - (a.pts ?? 0))
    return { tricode, name: raw?.full_name ?? tricode, score, players }
  }
  return { gameId: String(game.id ?? ''), statusText: String(game.status ?? ''), home: side(game.home_team_id ?? game.home_team?.id, game.home_team_score ?? null), away: side(game.visitor_team_id ?? game.visitor_team?.id, game.visitor_team_score ?? null) }
}

export type Play = { order: number; period: string; clock: string; text: string; home: number | null; away: number | null; scoring: boolean; team: string }
export function plays(json: any): Play[] {
  if (!Array.isArray(json?.data)) throw new Error('unexpected response format')
  return json.data.map((p: any) => ({ order: Number(p.order) || 0, period: String(p.period_display ?? p.period ?? ''), clock: String(p.clock ?? ''), text: String(p.text ?? ''), home: p.home_score ?? null, away: p.away_score ?? null, scoring: p.scoring_play === true, team: String(p.team?.abbreviation ?? '') }))
    .sort((a: Play, b: Play) => b.order - a.order)
}
export const finishedGames = STORED.games.filter((g) => g.state === 'final' && countsForSeason(g)).length
