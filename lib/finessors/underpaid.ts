// Server-only: All-Stars whose production far outran a salary on file.
import { schedule, seasonShare, type SeasonLine } from '@/lib/finessors/model'
import { AWARD_WINNERS } from '@/lib/awards/winners'
import { championSeasons } from '@/lib/champions'
import { LAST, bioOf, rowsOf } from '@/lib/history/store'
import { SALARY_CAP, seasonForEndYear } from '@/lib/salary-cap'
import { ALL } from '@/lib/salary/history'
import { toNow } from '@/lib/cpi'

export type Underpaid = { id: string; bref: string; name: string; team: string; season: string; salary: number; now: number | null; value: number; roi: number; line: string; honors: string[]; source: string }
const titles = new Map(championSeasons.map((c) => [c.season, new Set(c.players.map((p) => p.name))]))
const seen = new Set<string>()
export const UNDERPAID: Underpaid[] = ALL.flatMap((r) => {
  const id = r.nba ?? '', cap = SALARY_CAP[seasonForEndYear(r.year)]
  if (!id || !r.verified || !r.salary || !cap || r.year < 1997 || r.year > LAST || seen.has(`${id}|${r.year}`)) return []
  const row = rowsOf(id, 0).find((x) => x.end === r.year), stars = bioOf(id)?.stars ?? []
  if (!row?.min || row.g < 20 || !stars.length) return []
  seen.add(`${id}|${r.year}`)
  const l: SeasonLine = { end: r.year, team: row.team, g: row.g, mp: row.min / row.g, pts: row.pts / row.g, trb: (row.trb ?? 0) / row.g, ast: (row.ast ?? 0) / row.g, stl: (row.stl ?? 0) / row.g, blk: (row.blk ?? 0) / row.g }
  const value = seasonShare(l) * cap
  if (value < 1.5 * r.salary) return []
  const nba = AWARD_WINNERS['all-nba']?.find((x) => x.id === id && x.end === r.year)
  return [{ id, bref: r.bref ?? '', name: r.name, team: r.team, season: r.season, salary: r.salary, now: toNow(r.salary, r.year), value, roi: ((value - r.salary) / r.salary) * 100, source: r.source,
    line: `${l.pts.toFixed(1)} PTS, ${l.trb.toFixed(1)} REB, ${l.ast.toFixed(1)} AST in ${l.g} of ${schedule(l.end)} games`,
    honors: [...(titles.get(r.season)?.has(r.name) ? ['Won the title'] : []), ...(stars.includes(r.year) ? ['All-Star'] : []), ...(nba ? ['All-NBA'] : [])] }]
}).filter((x) => x.honors.length).sort((a, b) => b.value - b.salary - (a.value - a.salary))
