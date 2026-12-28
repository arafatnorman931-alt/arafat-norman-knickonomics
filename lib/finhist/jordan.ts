// Michael Jordan's pay beside the salary cap and every team payroll of his era.
import { toNow } from '@/lib/cpi'
import type { DataLabel, Source } from '@/lib/data-labels'
import { capFor, seasonForEndYear, toCurrentCapDollars } from '@/lib/salary-cap'
import { PAYROLL_HISTORY } from '@/lib/salary/history'

export const JORDAN_ID = '893'
const SPOTRAC: Source = { label: 'Spotrac: Michael Jordan', url: 'https://www.spotrac.com/nba/player/_/id/8739/michael-jordan' }
const BREF: Source = { label: 'Basketball-Reference: Jordan salaries', url: 'https://www.basketball-reference.com/tools/share.fcgi?id=31v9z' }
type Raw = [number, string, number, Source, DataLabel, string?]
const RAW: Raw[] = [
  [1985, 'CHI', 555_000, SPOTRAC, 'Reported', 'Includes a $100,000 signing bonus.'], [1986, 'CHI', 630_000, BREF, 'Reported'], [1987, 'CHI', 737_500, SPOTRAC, 'Calculated', 'Worked out from Spotrac’s running career total.'],
  [1988, 'CHI', 845_000, BREF, 'Reported'], [1989, 'CHI', 2_050_000, SPOTRAC, 'Reported', 'Includes a $50,000 bonus. Basketball-Reference lists $2,000,000.'], [1990, 'CHI', 2_300_000, SPOTRAC, 'Calculated', 'Worked out from Spotrac’s running career total.'],
  [1991, 'CHI', 2_500_000, BREF, 'Reported'], [1992, 'CHI', 3_250_000, BREF, 'Reported'], [1993, 'CHI', 4_000_000, BREF, 'Reported'], [1994, 'CHI', 4_000_000, BREF, 'Reported', 'Retired, playing minor-league baseball. The Bulls kept paying his NBA contract.'],
  [1995, 'CHI', 3_850_000, BREF, 'Reported', 'Came back in March 1995.'], [1996, 'CHI', 3_850_000, BREF, 'Reported'], [1997, 'CHI', 30_140_000, BREF, 'Reported'], [1998, 'CHI', 33_140_000, BREF, 'Reported'],
  [2002, 'WAS', 1_000_000, BREF, 'Reported'], [2003, 'WAS', 1_030_000, BREF, 'Reported'],
]
const TITLES = new Set([1991, 1992, 1993, 1996, 1997, 1998])
export type JordanRow = { end: number; season: string; abbr: string; salary: number; now: number; cap: number; share: number; capNow: number; payroll: number | null; teamShare: number | null; /** Teams whose whole payroll was smaller than his salary. */ below: number | null; teams: number; title: boolean; source: Source; label: DataLabel; note?: string }
export const JORDAN: JordanRow[] = RAW.map(([end, abbr, salary, source, label, note]) => {
  const season = seasonForEndYear(end), cap = capFor(season)!, all = PAYROLL_HISTORY.filter((p) => p.year === end), mine = all.find((p) => p.abbr === abbr)
  return { end, season, abbr, salary, now: toNow(salary, end)!, cap, share: salary / cap, capNow: toCurrentCapDollars(salary, season)!, payroll: mine?.payroll ?? null, teamShare: mine ? salary / mine.payroll : null, below: all.length ? all.filter((p) => p.payroll < salary).length : null, teams: all.length, title: TITLES.has(end), source, label, note }
})
export const JORDAN_TOTAL = JORDAN.reduce((t, r) => t + r.salary, 0)
export const JORDAN_NOW = JORDAN.reduce((t, r) => t + r.now, 0)
/** Every team payroll on file for the seasons he played or was paid, 1990–91 to 1997–98. */
export const ERA = [1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998].map((end) => ({ end, season: seasonForEndYear(end), cap: capFor(seasonForEndYear(end))!, jordan: RAW.find((r) => r[0] === end)![2], teams: PAYROLL_HISTORY.filter((p) => p.year === end).sort((a, b) => b.payroll - a.payroll).map((p) => ({ abbr: p.abbr, team: p.team, payroll: p.payroll })) }))
