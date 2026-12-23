// Consumer Price Index for All Urban Consumers (CPI-U), U.S. city average, all items,
// not seasonally adjusted, 1982–84 = 100. Source: U.S. Bureau of Labor Statistics.
//
// The numbers live in data/cpi.json. scripts/update-cpi.mjs adds each new month from the free BLS API.
// Annual figures are the BLS annual averages. BLS did not collect October 2025, so 2025 averages 11 months.
//
// Salary Now = original amount × latest monthly CPI ÷ CPI of the year the season ended.
import cpi from '@/data/cpi.json'
import { CURRENT_CAP_SEASON, seasonForEndYear } from '@/lib/salary-cap'

export const CPI_ANNUAL = cpi.annual as Record<string, number>
const MONTHS = cpi.months as Record<string, number>

/** The latest monthly index: the top of every calculation. */
export const CPI_NOW = cpi.latest.value
const [y, m] = cpi.latest.month.split('-').map(Number)
const long = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-US', { timeZone: 'UTC', ...o })
export const CPI_MONTH = long(new Date(Date.UTC(y, m - 1, 1)), { month: 'long', year: 'numeric' })
export const CPI_UPDATED_ISO = cpi.latest.updated
export const CPI_UPDATED = long(new Date(`${cpi.latest.updated}T00:00:00Z`), { month: 'long', day: 'numeric', year: 'numeric' })
export const CPI_SOURCE_URL = 'https://www.bls.gov/cpi/'

/** End year of the season being played. Its pay is already in today's dollars. */
export const CURRENT_END = Number(CURRENT_CAP_SEASON.slice(0, 4)) + 1

/** Average CPI for a year. A year still under way averages the months published so far. */
export function cpiFor(year: number): number | null {
  if (CPI_ANNUAL[year]) return CPI_ANNUAL[year]
  const l = Object.entries(MONTHS).filter(([k]) => k.startsWith(`${year}-`)).map(([, v]) => v)
  return l.length ? l.reduce((a, b) => a + b, 0) / l.length : null
}

/** Multiplier from the dollars of `year` to today's dollars, or null when BLS data is not on file. Never guessed. */
export function inflationFactor(year: number): number | null {
  if (year >= CURRENT_END) return year === CURRENT_END ? 1 : null
  const base = cpiFor(year)
  return base ? CPI_NOW / base : null
}

/** Salary Now: `amount` paid in the season (or year) ending in `year`, in today's dollars. */
export function toNow(amount: number, year: number): number | null {
  const f = inflationFactor(year)
  return f === null ? null : amount * f
}

/** Adjusts every season by its own factor, then adds. Null if any season cannot be adjusted. */
export function sumNow(rows: { amount: number; year: number }[]): number | null {
  let t = 0
  for (const r of rows) { const n = toNow(r.amount, r.year); if (n === null) return null; t += n }
  return t
}

export const endYearOf = (season: string) => Number(season.slice(0, 4)) + 1
export { seasonForEndYear }
