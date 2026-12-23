// Server-side facts for a career profile, taken only from verified data already in the project.
import { DUMPS } from '@/lib/dumps/trades'
import { CONTRACTS } from '@/lib/finessors/contracts'
import listJson from '@/data/players/nba-list.json'
import idsJson from '@/data/nba-player-ids.json'
import manifestJson from '@/data/careers/manifest.json'
import indexJson from '@/public/search/players.json'
import { BREAKERS, verifiedFacts } from '@/lib/artwork'
import { AWARD_VOTES } from '@/lib/awards/history'
import { AWARDS } from '@/lib/awards/types'
import { AWARD_WINNERS, TIER, WINNERS_RETRIEVED, mostWins, seasonOf, winnersSource } from '@/lib/awards/winners'
import { championSeasons } from '@/lib/champions'
import { CATEGORIES, valueFor } from '@/lib/league/categories.mjs'
import { LEAGUE, LEAGUE_ROWS, LEAGUE_SEASON, SCORED, type LeagueRow } from '@/lib/league/store'
import { franchiseAbbr } from '@/lib/media'
import { ordinal } from '@/lib/careers/careers.mjs'
import { HISTORY_RETRIEVED, MEMBERS_SOURCE, OFFICIAL_MEMBER_SEASONS, PLAYERS, historySeasons } from '@/lib/shooting/history'
import { currentSeasons } from '@/lib/shooting/data'

type Src = { label: string; url: string }
export type Highlight = { title: string; text: string; source: Src }
export type Feat = { title: string; status: string; criteria: string; group: string; checked: string; source: Src }
export type Honor = { label: string; count: number; seasons: string; source: Src }
export type OnFile = { season: string; end: number; team: string; g: number; min: number | null; fg: number; fga: number; tp: number; tpa: number; ft: number; fta: number; trb: number | null; ast: number | null; stl: number | null; blk: number | null; tov: number | null; pts: number | null }
export type Profile = {
  id: string; name: string; active: boolean; team: string; years: string; pos: string
  onFile: OnFile[]; highlights: Highlight[]; feats: Feat[]; honors: Honor[]
  aboRank: string | null; links: { label: string; href: string }[]; injury: string | null; sameName: { id: string }[]
}
const names = new Map((listJson.players as [number, string, number][]).map(([id, name]) => [String(id), name]))
const index = new Map((indexJson.players as unknown as [number | string, string, 0 | 1, string, string][]).map((r) => [String(r[0]), r]))
const slugs = new Map<string, string[]>()
for (const [slug, id] of Object.entries((idsJson as { ids: Record<string, number> }).ids)) slugs.set(String(id), [...(slugs.get(String(id)) ?? []), slug])
export const CAREERS_READY = (manifestJson as { complete: boolean }).complete
/** Old player codes used elsewhere on the site (curryst01) → the profile's permanent ID. */
export const canonicalId = (id: string): string | null => (index.has(id) || names.has(id) ? id : (idsJson as { ids: Record<string, number> }).ids[id]?.toString() ?? null)

const andList = (x: string[]) => (x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} and ${x[x.length - 1]}`)
const seasonOrder = (a: string, b: string) => a.localeCompare(b)

/** Best standing this season, against every player with regular playing time. */
export function currentStandout(row: LeagueRow): Highlight | null {
  const most = Math.max(...LEAGUE_ROWS.map((r) => r.g))
  const minG = Math.ceil(most / 3)
  const group = LEAGUE_ROWS.filter((r) => r.g >= minG && r.mp >= 10)
  if (!group.includes(row)) return null
  let best: { rank: number; text: string } | null = null
  for (const [key, word] of [['pts', 'points'], ['trb', 'rebounds'], ['ast', 'assists'], ['stl', 'steals'], ['blk', 'blocks'], ['tp', 'threes made']] as const) {
    const cat = CATEGORIES.find((c) => c.key === key)!
    for (const [mode, unit] of [['perGame', 'per game'], ['per36', 'per 36 minutes']] as const) {
      const mine = valueFor(cat, row, mode) as number | null
      if (mine === null || mine === 0) continue
      const rank = 1 + group.filter((r) => ((valueFor(cat, r, mode) as number | null) ?? -1) > mine).length
      if (!best || rank < best.rank) best = { rank, text: `${mine.toFixed(1)} ${word} ${unit}, ${rank === 1 ? 'the most' : ordinal(rank)} of ${group.length} players with ${minG}+ games and 10+ minutes a game` }
    }
  }
  if (!best || best.rank > group.length / 3) return null
  return { title: `Standout skill in ${LEAGUE_SEASON}`, text: `${best.text}, through ${LEAGUE.box.asOf}.`, source: LEAGUE.box.source }
}

export function buildProfile(id: string): Profile | null {
  const entry = index.get(id)
  const name = entry?.[1] ?? names.get(id)
  if (!name) return null
  const codes = new Set(slugs.get(id) ?? [])
  const row = LEAGUE_ROWS.find((r) => String(r.nbaId) === id || codes.has(r.id))
  if (row) codes.add(row.id)
  const has = (x: string) => codes.has(x)

  const onFile: OnFile[] = historySeasons().filter((r) => has(r.playerId)).map((r) => ({ season: r.season, end: Number(r.season.slice(0, 4)) + 1, team: r.team, g: r.g, min: null, fg: r.fg, fga: r.fga, tp: r.tp, tpa: r.tpa, ft: r.ft, fta: r.fta, trb: null, ast: null, stl: null, blk: null, tov: null, pts: r.pts }))
  const now = row && currentSeasons().find((r) => r.playerId === row.id)
  if (row && now) onFile.push({ season: LEAGUE_SEASON, end: Number(LEAGUE_SEASON.slice(0, 4)) + 1, team: franchiseAbbr(row.team) ?? row.team, g: now.g, min: row.mpT ?? row.mp * row.g, fg: now.fg, fga: now.fga, tp: now.tp, tpa: now.tpa, ft: now.ft, fta: now.fta, trb: row.trbT ?? row.trb * row.g, ast: row.astT ?? row.ast * row.g, stl: row.stlT ?? row.stl * row.g, blk: row.blkT ?? row.blk * row.g, tov: row.tovT ?? row.tov * row.g, pts: now.pts })
  onFile.sort((a, b) => a.end - b.end)

  const club = OFFICIAL_MEMBER_SEASONS.filter((m) => has(m.id))
  const members = new Set(OFFICIAL_MEMBER_SEASONS.map((m) => m.id)).size
  const wins = AWARD_VOTES.flatMap((v) => v.candidates.filter((c) => has(c.id) && c.rank === '1').map((c) => ({ v, c, award: AWARDS.find((a) => a.id === v.award)! })))
  const titles = championSeasons.filter((s) => s.players.some((p) => has(p.id) && p.onRoster))
  const breaker = BREAKERS.find((b) => has(b.id))

  const highlights: Highlight[] = []
  if (club.length) highlights.push({ title: club.length > 1 ? `${club.length} seasons of 50–40–90 shooting` : 'A 50–40–90 season', text: `Made 50% of his shots, 40% of his threes and 90% of his free throws in ${andList(club.map((c) => c.season).sort(seasonOrder))}. He is one of ${members} players to do it with enough makes to qualify.`, source: MEMBERS_SOURCE })
  for (const f of breaker ? verifiedFacts(breaker).slice(0, club.length ? 1 : 2) : []) highlights.push({ title: 'Verified feat', text: f.text + (/[.!?]$/.test(f.text) ? '' : '.'), source: f.source! })
  for (const { v, c, award } of wins.slice(0, 1)) highlights.push({ title: `${award.name}, ${v.season}`, text: `Won with ${c.first} of ${v.pointsMax / award.ballot![0]} first-place votes.`, source: v.source })
  const standout = row && currentStandout(row)
  if (standout) highlights.push(standout)
  const past = onFile.filter((r) => r.season !== LEAGUE_SEASON && r.pts !== null && r.g >= 20)
  if (past.length >= 5) { const p = past.reduce((a, b) => (b.pts! / b.g > a.pts! / a.g ? b : a)); highlights.push({ title: 'Peak scoring season on file', text: `${(p.pts! / p.g).toFixed(1)} points per game in ${p.season}, his best of the ${past.length} completed seasons loaded here (20+ games).`, source: { label: 'Basketball-Reference player page', url: `https://www.basketball-reference.com/players/${[...codes][0][0]}/${[...codes].find((c) => PLAYERS.some((x) => x.id === c)) ?? [...codes][0]}.html` } }) }
  if (titles.length) highlights.push({ title: titles.length > 1 ? `${titles.length}-time champion on file` : 'NBA champion', text: `On the championship roster in ${andList(titles.map((s) => `${s.season} (${s.abbr})`).sort(seasonOrder))}.`, source: { label: 'Basketball-Reference roster', url: titles[0].rosterSourceUrl } })

  const feats: Feat[] = club.length ? [{
    title: '50–40–90 club', status: `One of ${members} members`, criteria: 'At least 50% from the field, 40% from three and 90% on free throws in one regular season, while meeting that season’s minimums for makes.',
    group: `All NBA players since the three-point line arrived in 1979–80 (${OFFICIAL_MEMBER_SEASONS.length} qualifying seasons).`, checked: HISTORY_RETRIEVED, source: MEMBERS_SOURCE,
  }] : []

  const honors: Honor[] = []
  for (const a of AWARDS) {
    const w = (AWARD_WINNERS[a.id] ?? []).filter((x) => x.id === id)
    if (!w.length) continue
    const { tiers } = mostWins(w)[0]
    const split = [1, 2, 3].filter((t) => tiers[t]).map((t) => `${tiers[t]} ${TIER[t]}`).join(', ')
    honors.push({ label: a.name.replace(/ Teams$/, ''), count: w.length, seasons: (split ? split + ': ' : '') + andList(w.map((x) => seasonOf(x.end)).sort(seasonOrder)), source: winnersSource(a.id) })
  }
  if (titles.length) honors.push({ label: 'NBA championship (roster)', count: titles.length, seasons: andList(titles.map((s) => s.season).sort(seasonOrder)), source: { label: 'Basketball-Reference roster', url: titles[0].rosterSourceUrl } })

  const scored = row && SCORED.filter((p) => p.q).sort((a, b) => b.best - a.best).findIndex((p) => p.id === row.id)
  const links = [
    row?.salary != null && { label: 'What is he worth?', href: `/player-worth?player=${row.id}` },
    ...CONTRACTS.filter((c) => c.nba === id).map((c) => ({ label: `${c.team} contract story, ${c.first - 1}–${String(c.first + c.years - 1).slice(-2)}`, href: `/unfulfilling-salaries/${c.slug}` })),
    ...DUMPS.filter((d) => d.players.some((p) => p.id === id)).map((d) => ({ label: `Salary-dump trade, ${d.when}`, href: `/salary-dumps#${d.slug}` })),
    breaker && { label: 'Analytic Breakers', href: `/analytic-breakers?player=${breaker.slug}` },
    PLAYERS.some((p) => has(p.id)) && { label: '50–40–90 profile', href: `/fifty-forty-ninety?player=${PLAYERS.find((p) => has(p.id))!.id}#profiles` },
    (row?.salary != null || titles.length > 0) && { label: 'Salaries', href: `/players?player=${encodeURIComponent(row?.name ?? titles[0].players.find((p) => has(p.id))!.name)}` },
    ...titles.map((s) => ({ label: `${s.season} ${s.abbr} roster`, href: `/champions?season=${encodeURIComponent(s.season)}#roster` })),
  ].filter((x): x is { label: string; href: string } => Boolean(x))

  return {
    id, name, active: entry?.[2] === 1, team: row ? franchiseAbbr(row.team) ?? row.team : entry?.[3] ?? '', years: entry?.[4] || (row ? `Debut ${LEAGUE_SEASON}` : ''), pos: row?.pos ?? '',
    onFile, highlights: highlights.slice(0, 3), feats, honors, links,
    aboRank: scored !== undefined && scored >= 0 ? `No. ${scored + 1} in the ABO Best Player model for ${LEAGUE_SEASON}` : null,
    injury: row?.injury ? { O: 'Out', D: 'Day to day', S: 'Out for the season' }[row.injury.status] : null,
    sameName: [...index.values()].filter((r) => r[1] === name && String(r[0]) !== id).map((r) => ({ id: String(r[0]) })),
  }
}
export const AWARDS_CHECKED = WINNERS_RETRIEVED
