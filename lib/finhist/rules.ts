// Luxury-tax rules for every season since the tax began. Pure functions, safe in the browser and in tests.
import { CAP_SEASONS, type CapSeason } from '@/lib/contracts'
import { REPEATER_RATES, REPEATER_RATES_2017_CBA, STANDARD_RATES, STANDARD_RATES_2017_CBA, luxuryTax, rateFor } from '@/lib/luxury-tax'
import { SALARY_CAP, seasonForEndYear } from '@/lib/salary-cap'

export const FIRST_TAX_END = 2003 // 2002–03
export const lineOf = (end: number): CapSeason | null => CAP_SEASONS.find((s) => s.end === end) ?? null
/** Seasons the tax calculator covers, newest first. */
export const TAX_SEASONS = CAP_SEASONS.filter((s) => s.end >= FIRST_TAX_END && s.tax !== null)

export type TaxRules = { kind: 'flat' | 'brackets' | 'none'; bracket: number; standard: number[]; repeater: number[] | null; summary: string }
const CAP_2024 = SALARY_CAP['2023–24']
/** Brackets were $5M wide through 2023–24. Since then they grow with the cap, rounded to $1,000. */
export const bracketOf = (end: number) => (end <= 2024 ? 5_000_000 : Math.round((5_000_000 * SALARY_CAP[seasonForEndYear(end)]) / CAP_2024 / 1000) * 1000)

export function taxRules(end: number): TaxRules {
  if (end < FIRST_TAX_END) return { kind: 'none', bracket: 0, standard: [], repeater: null, summary: 'No luxury tax was charged.' }
  if (end === 2005) return { kind: 'none', bracket: 0, standard: [], repeater: null, summary: 'The tax was not triggered in 2004–05, so no team paid.' }
  if (end <= 2013) return { kind: 'flat', bracket: 0, standard: [1], repeater: null, summary: '$1 of tax for every $1 over the line.' }
  if (end === 2014) return { kind: 'brackets', bracket: 5_000_000, standard: STANDARD_RATES_2017_CBA, repeater: null, summary: 'First season of rising rates. The repeater rate had not started.' }
  if (end <= 2025) return { kind: 'brackets', bracket: bracketOf(end), standard: STANDARD_RATES_2017_CBA, repeater: REPEATER_RATES_2017_CBA, summary: 'Rates start at $1.50 per $1 and rise with each bracket. Repeaters pay $1 more at every step.' }
  return { kind: 'brackets', bracket: bracketOf(end), standard: STANDARD_RATES, repeater: REPEATER_RATES, summary: 'Lower rates near the line, much higher ones far above it. Repeaters start at $3.00.' }
}
/** Tax on an amount over the line, under the rules of that season. */
export function taxOnOver(over: number, end: number, repeater = false): number {
  const r = taxRules(end)
  if (over <= 0 || r.kind === 'none') return 0
  if (r.kind === 'flat') return over
  return luxuryTax(over, { taxLevel: 0, bracket: r.bracket, repeater: repeater && r.repeater !== null, rates: repeater && r.repeater ? r.repeater : r.standard })
}
export const taxOnPayroll = (payroll: number, end: number, repeater = false) => { const t = lineOf(end)?.tax; return t == null ? null : taxOnOver(payroll - t, end, repeater) }
export type Slice = { from: number; to: number; amount: number; rate: number; tax: number }
export function slices(over: number, end: number, repeater = false): Slice[] {
  const r = taxRules(end)
  if (over <= 0 || r.kind === 'none') return []
  if (r.kind === 'flat') return [{ from: 0, to: over, amount: over, rate: 1, tax: over }]
  const table = repeater && r.repeater ? r.repeater : r.standard, out: Slice[] = []
  for (let i = 0, left = over; left > 0.5 && i < 60; i++) { const a = Math.min(left, r.bracket), rate = rateFor(i, false, table); out.push({ from: i * r.bracket, to: i * r.bracket + a, amount: a, rate, tax: a * rate }); left -= a }
  return out
}
/** The amount over the line that produces a given bill. Exact, because tax always rises with payroll. */
export function overFromTax(tax: number, end: number, repeater = false): number {
  const r = taxRules(end)
  if (tax <= 0 || r.kind === 'none') return 0
  if (r.kind === 'flat') return tax
  const table = repeater && r.repeater ? r.repeater : r.standard
  for (let i = 0, left = tax; ; i++) { const rate = rateFor(i, false, table), full = r.bracket * rate; if (left <= full) return i * r.bracket + left / rate; left -= full }
}
/** Repeaters paid in all three earlier seasons (2014–15) or in three of the last four (2015–16 on). */
export function isRepeater(end: number, paid: (end: number) => boolean): boolean {
  if (end < 2015) return false
  const years = end === 2015 ? [2012, 2013, 2014] : [1, 2, 3, 4].map((k) => end - k)
  return years.filter(paid).length >= 3
}
export type Standing = 'Under the cap' | 'Over the cap' | 'Luxury tax' | 'Over the first apron' | 'Over the second apron'
export function standing(payroll: number, end: number): Standing | null {
  const l = lineOf(end)
  if (!l) return null
  if (l.apron2 && payroll > l.apron2) return 'Over the second apron'
  if (l.apron1 && payroll > l.apron1) return 'Over the first apron'
  if (l.tax && taxRules(end).kind !== 'none' && payroll > l.tax) return 'Luxury tax'
  return payroll > l.cap ? 'Over the cap' : 'Under the cap'
}
/** Most salary a team may take back in a trade under the 2023 agreement, by where it stands after the deal. */
export function matching(outgoing: number, after: Standing | null): { max: number; rule: string } | null {
  if (!after || after === 'Under the cap') return null
  if (after === 'Over the first apron' || after === 'Over the second apron') return { max: outgoing, rule: '100% of outgoing salary above an apron' }
  return { max: outgoing * 1.25, rule: 'at least 125% of outgoing salary below the aprons' }
}
/** Payroll and tax for each win, with short seasons scaled to 82 games before the cap comparison. */
export function perWin(cost: number, wins: number, games: number, end: number) {
  if (!wins || !games) return null
  const cap = SALARY_CAP[seasonForEndYear(end)]
  return { each: cost / wins, capShare: cap ? cost / cap / ((wins / games) * 82) : null }
}
