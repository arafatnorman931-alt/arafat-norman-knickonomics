// What each of the last 30 champions cost: salaries, tax, wins and revenue.
import { championSeasons } from '@/lib/champions'
import { toNow } from '@/lib/cpi'
import type { Figure, Source } from '@/lib/data-labels'
import { perWin } from '@/lib/finhist/rules'
import { TAX_ROWS } from '@/lib/finhist/tax'
import { franchiseAbbr } from '@/lib/media'
import { SALARY_CAP } from '@/lib/salary-cap'
import { PAYROLL_HISTORY } from '@/lib/salary/history'
import { seasonBusiness } from '@/lib/season-finance'
import { SEASON_RESULTS } from '@/lib/season-results'

export type TitleCost = {
  season: string; end: number; abbr: string; team: string; payroll: number; tax: number; combined: number; now: number; rank: number; teams: number; wins: number; losses: number; playoffs: string; finals: string
  perWin: number; /** Share of one salary cap spent per win, over 82 games. Lower is more efficient. */ capPerWin: number; capMultiple: number; revenue: Figure; operating: Figure; payrollSource: Source; taxSource: Source | null; low: boolean; short: string | null
}
export const TITLE_COSTS: TitleCost[] = championSeasons.map((c) => {
  const abbr = franchiseAbbr(c.abbr) ?? c.abbr, all = PAYROLL_HISTORY.filter((p) => p.year === c.endYear).sort((a, b) => b.payroll - a.payroll), mine = all.find((p) => p.abbr === abbr)!, r = SEASON_RESULTS[c.season], t = TAX_ROWS.find((x) => x.abbr === abbr && x.end === c.endYear), tax = t?.tax ?? 0, combined = mine.payroll + tax, w = perWin(combined, r.wins, r.wins + r.losses, c.endYear)!, b = seasonBusiness(c)
  return {
    season: c.season, end: c.endYear, abbr, team: c.team, payroll: mine.payroll, tax, combined, now: toNow(combined, c.endYear)!, rank: all.indexOf(mine) + 1, teams: all.length, wins: r.wins, losses: r.losses, playoffs: `${r.playoffWins}-${r.playoffLosses}`, finals: `Beat the ${r.finalsOpponent} ${r.finalsScore}`,
    perWin: w.each, capPerWin: w.capShare!, capMultiple: combined / SALARY_CAP[c.season], revenue: b.revenue, operating: b.operatingIncome, payrollSource: mine.source, taxSource: t?.source ?? null, low: mine.low, short: r.wins + r.losses < 82 ? `${r.wins + r.losses}-game season` : null,
  }
})
