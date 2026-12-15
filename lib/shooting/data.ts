// Assembles the 50–40–90 leaderboards from verified history + the current-season file.

import current from '@/data/current-season.json'
import { toSiteSeason, type PlayerSeason } from '@/lib/shooting/core'
import { HISTORY_RETRIEVED, OFFICIAL_MEMBER_SEASONS, PLAYERS, historySeasons } from '@/lib/shooting/history'
import { byComposite, byProximity, rank, type Ranked } from '@/lib/shooting/ranking'

export type CurrentRow = {
  playerId: string
  name: string
  team: string
  g: number
  fg: number
  fga: number
  tp: number
  tpa: number
  ft: number
  fta: number
  pts: number | null
  asOf?: string
  sourceUrl?: string
  nbaId?: number
}

export type CurrentSeasonFile = {
  season: string
  updatedAt: string
  coverage: 'seed' | 'full'
  coverageNote?: string
  source: { label: string; url: string }
  players: CurrentRow[]
}

export const CURRENT = current as unknown as CurrentSeasonFile

export function currentSeasons(file: CurrentSeasonFile = CURRENT): PlayerSeason[] {
  const season = toSiteSeason(file.season)
  const seasonGamesSoFar = Math.max(1, ...file.players.map((r) => r.g))
  return file.players
    .filter((r) => r.g > 0)
    .map((r) => ({
      playerId: r.playerId,
      name: r.name,
      season,
      team: r.team,
      g: r.g, fg: r.fg, fga: r.fga, tp: r.tp, tpa: r.tpa, ft: r.ft, fta: r.fta, pts: r.pts,
      source: { label: r.sourceUrl ? 'Basketball-Reference player page' : file.source.label, url: r.sourceUrl ?? file.source.url },
      asOf: r.asOf ?? file.updatedAt.slice(0, 10),
      inProgress: true,
      seasonGamesSoFar,
    }))
}

const memberKey = (id: string, season: string) => `${id}|${season}`
const MEMBER_KEYS = new Set(OFFICIAL_MEMBER_SEASONS.map((m) => memberKey(m.id, m.season)))
export const MEMBER_NOTES = new Map(OFFICIAL_MEMBER_SEASONS.map((m) => [memberKey(m.id, m.season), m.note]))

export function isOfficialMember(row: { playerId: string; season: string }): boolean {
  return MEMBER_KEYS.has(memberKey(row.playerId, row.season))
}

export type ShootingDataset = {
  history: Ranked[]
  current: Ranked[]
  activeIds: Set<string>
  members: Ranked[]
  activeMembers: Ranked[]
  nearMisses: Ranked[]
  unqualifiedPercentages: Ranked[]
  activeNearMisses: Ranked[]
  race: Ranked[]
  players: { id: string; name: string; active: boolean; statusNote?: string; statusSource?: { label: string; url: string }; team: string }[]
  historyRetrieved: string
  currentFile: CurrentSeasonFile
}

/** Max total shortfall (percentage points) for a season to count as a near miss. */
export const NEAR_MISS_MAX_SHORTFALL = 3

export function buildDataset(file: CurrentSeasonFile = CURRENT): ShootingDataset {
  const history = historySeasons().map(rank)
  const cur = currentSeasons(file).map(rank)
  const activeIds = new Set(cur.map((r) => r.playerId))

  const members = history.filter((r) => isOfficialMember(r)).sort(byComposite)
  const activeMembers = members.filter((r) => activeIds.has(r.playerId))

  const notMember = history.filter((r) => !isOfficialMember(r) && r.shortfall !== null)
  const nearMisses = notMember
    .filter((r) => r.qualified && r.shortfall! > 0 && r.shortfall! <= NEAR_MISS_MAX_SHORTFALL)
    .sort(byProximity)
  // Seasons at or above 50/40/90 that miss today's volume minimums (not official).
  const unqualifiedPercentages = notMember.filter((r) => !r.qualified && r.member).sort(byComposite)
  const activeNearMisses = nearMisses.filter((r) => activeIds.has(r.playerId))
  const race = [...cur].sort(byProximity)

  const names = new Map<string, string>()
  for (const r of [...history, ...cur]) names.set(r.playerId, r.name)
  const players = [...names.entries()]
    .map(([id, name]) => {
      const tracked = PLAYERS.find((p) => p.id === id)
      const latest = [...cur, ...history].filter((r) => r.playerId === id).sort((a, b) => b.season.localeCompare(a.season))[0]
      return {
        id,
        name,
        active: activeIds.has(id),
        statusNote: activeIds.has(id) ? `Active · ${latest?.team ?? ''} 2026–27` : tracked?.statusNote,
        statusSource: activeIds.has(id) ? undefined : tracked?.statusSource,
        team: latest?.team ?? '',
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  return {
    history,
    current: cur,
    activeIds,
    members,
    activeMembers,
    nearMisses,
    unqualifiedPercentages,
    activeNearMisses,
    race,
    players,
    historyRetrieved: HISTORY_RETRIEVED,
    currentFile: file,
  }
}

export function seasonsFor(dataset: ShootingDataset, id: string): Ranked[] {
  return [...dataset.history, ...dataset.current].filter((r) => r.playerId === id).sort((a, b) => a.season.localeCompare(b.season))
}

/** Best (closest, then composite) season for a player. */
export function bestSeason(rows: Ranked[]): Ranked | undefined {
  return [...rows].filter((r) => !r.inProgress && r.qualified).sort((a, b) => (Number(b.member) - Number(a.member)) || byProximity(a, b))[0]
}
