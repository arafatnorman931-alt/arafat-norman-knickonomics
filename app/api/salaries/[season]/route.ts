// Read-only salary lists, built once with the site: one per past season, plus all-time leaders, payrolls and names.
import { ALL, PAYROLL_HISTORY, PAID_IDS } from '@/lib/salary/history'
import { CURRENT_END, toNow } from '@/lib/cpi'
import { nameOf } from '@/lib/history/store'
import { toCurrentCapDollars, capShare } from '@/lib/salary-cap'
import type { PastRow, TeamPast } from '@/lib/salary/past'

export const dynamic = 'force-static'
export const dynamicParams = false
const years = [...new Set(ALL.map((r) => r.year))].filter((y) => y < CURRENT_END)
export const generateStaticParams = () => ['all', 'teams', 'names', ...years.map(String)].map((season) => ({ season }))

const row = (r: (typeof ALL)[number]): PastRow => ({ name: r.name, id: r.nba ?? '', bref: r.bref ?? '', team: r.team, season: r.season, salary: r.salary!, now: toNow(r.salary!, r.year), cap: capShare(r.salary, r.season), capDollars: toCurrentCapDollars(r.salary, r.season), source: r.source, note: r.note })

export async function GET(_: Request, { params }: { params: Promise<{ season: string }> }) {
  const { season } = await params
  if (season === 'names') return Response.json([...new Set([...PAID_IDS.map(nameOf), ...ALL.filter((r) => !r.nba).map((r) => r.name)])].sort((a, b) => a.localeCompare(b)))
  if (season === 'teams') return Response.json(PAYROLL_HISTORY.map(({ year, season, abbr, team, payroll, now, source, low, title }): TeamPast => ({ year, season, abbr, team, payroll, now, source, low, title })))
  if (season === 'all') {
    // Enough of each list to rank the top 300 either way.
    const rows = ALL.map(row), top = (get: (r: PastRow) => number) => [...rows].sort((a, b) => get(b) - get(a)).slice(0, 300)
    return Response.json([...new Set([...top((r) => r.salary), ...top((r) => r.now ?? 0)])])
  }
  return Response.json(ALL.filter((r) => String(r.year) === season).map(row).sort((a, b) => b.salary - a.salary))
}
