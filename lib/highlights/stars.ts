// The best player each team has for one game. Pure: the season rows and tonight's names come in, nothing is looked up here.
import type { LeagueRow } from '@/lib/league/store'
import { franchiseAbbr, nbaPersonId } from '@/lib/media'

/** `sure`: the team's lineup for this game names him. Otherwise he is only expected to play. */
export type Star = { id: string; name: string; ppg: number; sure: boolean }
const code = (t: string) => franchiseAbbr(t) ?? t
const nbaId = (r: LeagueRow) => r.nbaId ?? nbaPersonId(r.id)
/** Hollinger's game score for an average night. Fouls are not in the season file, so they are left out. */
export const seasonScore = (r: LeagueRow) => r.pts + (0.4 * r.fgT - 0.7 * r.fgaT - 0.4 * (r.ftaT - r.ftT)) / Math.max(1, r.g) + 0.7 * (r.trb - r.drb) + 0.3 * r.drb + r.stl + 0.7 * r.ast + 0.7 * r.blk - r.tov
/** Best first. Anyone with only a few games comes after the regulars, so one good night does not make a team's best player. */
export function ranked(rows: LeagueRow[], team: string): LeagueRow[] {
  const l = rows.filter((r) => code(r.team) === code(team) && nbaId(r)), few = Math.max(3, Math.max(0, ...l.map((r) => r.g)) * 0.15)
  return l.sort((a, b) => Number(b.g >= few) - Number(a.g >= few) || seasonScore(b) - seasonScore(a))
}
/** Before the lineup is out: not listed as out, and in the team's latest game. */
export function expected(rows: LeagueRow[], team: string): LeagueRow | null {
  const l = ranked(rows, team), last = rows.reduce((m, r) => (code(r.statTeam) === code(team) && r.last && r.last > m ? r.last : m), ''), fit = l.filter((r) => !r.injury || r.injury.status === 'D')
  return fit.find((r) => r.last === last) ?? fit[0] ?? null
}
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+(jr|sr|ii|iii|iv|v)$/, '').trim()
const short = (s: string) => { const w = plain(s).split(' '); return `${w[0][0]} ${w.at(-1)}` }
/** The best player among the names in a lineup. Null when the names do not look like this team's. */
export function fromLineup(rows: LeagueRow[], team: string, names: string[]): string | null {
  const l = ranked(rows, team), full = new Set(names.map(plain)), brief = names.map(short)
  // "Nic Claxton" for Nicolas Claxton: a first letter and last name count only when nobody else shares them.
  const here = (r: LeagueRow) => full.has(plain(r.name)) || (brief.filter((b) => b === short(r.name)).length === 1 && l.filter((x) => short(x.name) === short(r.name)).length === 1)
  const on = l.filter(here); return names.length >= 8 && on.length >= names.length / 2 ? String(nbaId(on[0])) : null
}
export const toStar = (r: LeagueRow, sure: boolean): Star => ({ id: String(nbaId(r)), name: r.name, ppg: r.pts, sure })
