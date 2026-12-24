// Team logos and player headshots, served from the NBA's public image CDN.
//
// Logos use the league's permanent team IDs. Headshots need each player's NBA person ID,
// which data/nba-player-ids.json maps from Basketball-Reference IDs. That file is rebuilt
// from the NBA's official player index by scripts/update-player-ids.mjs (run daily by
// .github/workflows/update-stats.yml). Players without an ID, or whose image fails to load,
// get a team-coloured initials badge instead — never another player's photo.
//
// Images are NBA property, used for identification in an educational, non-commercial project.

import playerIds from '@/data/nba-player-ids.json'

export const NBA_TEAM_IDS: Record<string, number> = {
  ATL: 1610612737, BOS: 1610612738, CLE: 1610612739, NOP: 1610612740, CHI: 1610612741,
  DAL: 1610612742, DEN: 1610612743, GSW: 1610612744, HOU: 1610612745, LAC: 1610612746,
  LAL: 1610612747, MIA: 1610612748, MIL: 1610612749, MIN: 1610612750, BKN: 1610612751,
  NYK: 1610612752, ORL: 1610612753, IND: 1610612754, PHI: 1610612755, PHX: 1610612756,
  POR: 1610612757, SAC: 1610612758, SAS: 1610612759, OKC: 1610612760, TOR: 1610612761,
  UTA: 1610612762, MEM: 1610612763, WAS: 1610612764, DET: 1610612765, CHA: 1610612766,
}

/** Basketball-Reference / historical abbreviations → current franchise abbreviation. */
const ALIASES: Record<string, string> = {
  BRK: 'BKN', NJN: 'BKN', PHO: 'PHX', SEA: 'OKC', NOH: 'NOP', NOK: 'NOP', NOR: 'NOP',
  CHO: 'CHA', CHH: 'CHA', CHB: 'CHA', VAN: 'MEM', WSB: 'WAS', KCK: 'SAC', SDC: 'LAC', GS: 'GSW',
  SA: 'SAS', NY: 'NYK', NO: 'NOP', UTAH: 'UTA', WSH: 'WAS', PHW: 'GSW', SFW: 'GSW',
}

/** Normalises a team code; multi-team rows ("2TM", "BRK/PHO") return the last team listed. */
export function franchiseAbbr(team: string): string | null {
  const last = team.split('/').pop()!.trim().toUpperCase()
  const abbr = ALIASES[last] ?? last
  return NBA_TEAM_IDS[abbr] ? abbr : null
}

export function teamLogoUrl(team: string): string | null {
  const abbr = franchiseAbbr(team)
  return abbr ? `https://cdn.nba.com/logos/nba/${NBA_TEAM_IDS[abbr]}/primary/L/logo.svg` : null
}

type IdFile = { generatedAt: string | null; source: string; ids: Record<string, number> }
const ID_MAP = (playerIds as IdFile).ids

export function nbaPersonId(bbrefId: string): number | null {
  const embedded = /^nba-(\d+)$/.exec(bbrefId)
  const id = ID_MAP[bbrefId] ?? (embedded ? Number(embedded[1]) : null)
  return id !== null && Number.isSafeInteger(id) && id > 0 ? id : null
}

export function headshotUrl(bbrefId: string, nbaId?: number | null): string | null {
  const id = nbaId ?? nbaPersonId(bbrefId)
  return id && Number.isSafeInteger(id) && id > 0 ? `https://cdn.nba.com/headshots/nba/latest/260x190/${id}.png` : null
}

/** The same official portrait, large. */
export const portraitUrl = (nbaId: string) => (/^\d+$/.test(nbaId) ? `https://cdn.nba.com/headshots/nba/latest/1040x760/${nbaId}.png` : null)

export function initials(name: string): string {
  const parts = name.replace(/\b(Jr|Sr|II|III|IV)\.?$/i, '').trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

