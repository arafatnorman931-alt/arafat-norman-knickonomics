// NBA salary cap by season, used to express historical salaries as a share of the cap and in
// "today's cap dollars" (what the same share of the 2026–27 cap would be).
//
// Source: SalarySwish salary-cap history (https://salaryswish.com/salary-cap), retrieved
// 14 Dec 2026. 2026–27 confirmed by the NBA's announcement ($164.961M, July 2026):
// https://www.nba.com/news/nba-salary-cap-2026-27-season
//
// Cap-adjusted ≠ inflation-adjusted. CPI answers "what is this money worth today?";
// the cap share answers "how big a slice of a team's spending power was this contract?".
// League revenue (and so the cap) grew far faster than consumer prices.

import type { Source } from '@/lib/data-labels'

export const SALARY_CAP: Record<string, number> = {
  '1984–85': 3_600_000, '1985–86': 4_233_000, '1986–87': 4_945_000, '1987–88': 6_164_000,
  '1988–89': 7_232_000, '1989–90': 9_802_000, '1990–91': 11_871_000, '1991–92': 12_500_000,
  '1992–93': 14_000_000, '1993–94': 15_175_000, '1994–95': 15_964_000, '1995–96': 23_000_000,
  '1996–97': 24_363_000, '1997–98': 26_900_000, '1998–99': 30_000_000, '1999–00': 34_000_000,
  '2000–01': 35_500_000, '2001–02': 42_500_000, '2002–03': 40_271_000, '2003–04': 43_840_000,
  '2004–05': 43_870_000, '2005–06': 49_500_000, '2006–07': 53_135_000, '2007–08': 55_630_000,
  '2008–09': 58_680_000, '2009–10': 57_700_000, '2010–11': 58_044_000, '2011–12': 58_044_000,
  '2012–13': 58_044_000, '2013–14': 58_679_000, '2014–15': 63_065_000, '2015–16': 70_000_000,
  '2016–17': 94_143_000, '2017–18': 99_093_000, '2018–19': 101_869_000, '2019–20': 109_140_000,
  '2020–21': 109_140_000, '2021–22': 112_414_000, '2022–23': 123_655_000, '2023–24': 136_021_000,
  '2024–25': 140_588_000, '2025–26': 154_647_000, '2026–27': 164_961_000,
}

export const CURRENT_CAP_SEASON = '2026–27'
export const CURRENT_CAP = SALARY_CAP[CURRENT_CAP_SEASON]

export const SALARY_CAP_SOURCE: Source = { label: 'SalarySwish salary-cap history', url: 'https://salaryswish.com/salary-cap' }
export const CURRENT_CAP_SOURCE: Source = { label: 'NBA: 2026–27 salary cap', url: 'https://www.nba.com/news/nba-salary-cap-2026-27-season' }

/** Season label for a season ending in `endYear` (2016 → "2015–16"). */
export function seasonForEndYear(endYear: number): string {
  return `${endYear - 1}–${String(endYear).slice(-2)}`
}

export function capFor(season: string): number | null {
  return SALARY_CAP[season] ?? null
}

/** Salary as a share of that season's cap (0.35 = 35%), or null when the cap is unknown. */
export function capShare(salary: number | null, season: string): number | null {
  const cap = capFor(season)
  return salary === null || cap === null ? null : salary / cap
}

/** The same cap share applied to the 2026–27 cap. Labelled Estimated wherever shown. */
export function toCurrentCapDollars(salary: number | null, season: string): number | null {
  const share = capShare(salary, season)
  return share === null ? null : share * CURRENT_CAP
}
