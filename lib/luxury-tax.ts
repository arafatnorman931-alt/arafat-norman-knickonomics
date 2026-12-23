// Luxury-tax calculator using the 2023 CBA rate schedule.
// Source for rates: Larry Coon / ShamSports CBA Glossary (Article VII summary),
// https://www.shamsports.com/cbaglossary/luxurytax.htm
// 2025–26 tax level ($187,895,000): Sheppard Mullin summary of the 2023 CBA.
//
// The bracket size grows with the salary cap each season; the default here is an ASSUMPTION
// for modelling. Results are ESTIMATES — the league's official tax uses "team salary" as defined
// in the CBA (cap holds, incentives, set-offs), which can differ from a simple payroll sum.

export const TAX_LEVEL_2025_26 = 187_895_000
export const DEFAULT_BRACKET = 6_000_000

// Rates per $1 over the tax level for each bracket (2025–26 onward).
export const STANDARD_RATES = [1.0, 1.25, 3.5, 4.75]
export const REPEATER_RATES = [3.0, 3.25, 5.5, 6.75]
const STEP_ABOVE_TOP = 0.5

// 2023–24 and 2024–25 rates (also the 2017 CBA schedule), kept for historical checks.
export const REPEATER_RATES_2017_CBA = [2.5, 2.75, 3.5, 4.25]
export const STANDARD_RATES_2017_CBA = [1.5, 1.75, 2.5, 3.25]

/** Rate for the n-th bracket (0-based). Beyond the table, +$0.50 per extra bracket. */
export function rateFor(bracketIndex: number, repeater: boolean, rates?: number[]): number {
  const table = rates ?? (repeater ? REPEATER_RATES : STANDARD_RATES)
  if (bracketIndex < table.length) return table[bracketIndex]
  return table[table.length - 1] + STEP_ABOVE_TOP * (bracketIndex - table.length + 1)
}

export function luxuryTax(
  teamSalary: number,
  opts: { taxLevel?: number; bracket?: number; repeater?: boolean; rates?: number[] } = {},
): number {
  const taxLevel = opts.taxLevel ?? TAX_LEVEL_2025_26
  const bracket = opts.bracket ?? DEFAULT_BRACKET
  const repeater = opts.repeater ?? false
  let over = Math.max(0, teamSalary - taxLevel)
  if (over === 0 || bracket <= 0) return 0
  let tax = 0
  let i = 0
  while (over > 0) {
    const slice = Math.min(over, bracket)
    tax += slice * rateFor(i, repeater, opts.rates)
    over -= slice
    i += 1
  }
  return tax
}

/** What each taxpayer owed for 2025–26. Every other team was under the line, a true zero. */
export const TAX_BILLS_2025_26: Record<string, number> = { CLE: 68_671_517, GSW: 67_909_145, NYK: 45_063_450, LAL: 22_266_323, HOU: 7_174_303, LAC: 6_665_742, MIN: 6_137_583 }
export const TAX_BILLS_SOURCE = { label: 'Yahoo Sports: 2025–26 luxury tax bills', url: 'https://sports.yahoo.com/articles/ranking-nba-franchises-luxury-tax-112000738.html' }
