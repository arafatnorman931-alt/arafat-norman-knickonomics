import type { ChampionSeason } from '@/lib/champions'
import { inflationFactor } from '@/lib/cpi'

export const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

/**
 * Compact dollars ($14B, $465.9M, $81.2K). Hand-rolled instead of Intl's compact notation, whose
 * output can differ between Node (server render) and browsers, causing hydration mismatches.
 */
export const usdCompact = {
  format(n: number): string {
    const sign = n < 0 ? '-' : ''
    const a = Math.abs(n)
    const units: [number, string][] = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]
    for (const [v, s] of units) {
      if (a >= v) return `${sign}$${trim((a / v).toFixed(1))}${s}`
    }
    return `${sign}$${Math.round(a)}`
  },
}
function trim(x: string) {
  return x.endsWith('.0') ? x.slice(0, -2) : x
}

export const num = new Intl.NumberFormat('en-US')

export type PayrollSummary = {
  /** Sum of every verified individual salary listed for the season. */
  itemized: number
  /** Payroll figure used for comparisons. */
  payroll: number
  /** Where `payroll` comes from, shown to visitors. */
  payrollLabel: string
  /** True when `payroll` is a published team total rather than a partial sum. */
  isFullTotal: boolean
  verifiedCount: number
  missingCount: number
  playerCount: number
  /** Two-way players listed but excluded from payroll. */
  twoWayCount: number
  factor: number
  payroll2026: number
}

export function summarize(season: ChampionSeason): PayrollSummary {
  // Two-way contracts are not CBA team salary, so they are shown per player but kept out of payroll.
  const standard = season.players.filter((p) => !p.twoWay)
  const verified = standard.filter((p) => p.salary !== null)
  const itemized = verified.reduce((sum, p) => sum + (p.salary ?? 0), 0)
  const missingCount = standard.length - verified.length
  const factor = inflationFactor(season.endYear)

  let payroll = itemized
  let payrollLabel = 'Sum of verified player salaries'
  let isFullTotal = missingCount === 0

  if (season.reportedPayroll) {
    payroll = season.reportedPayroll.amount
    payrollLabel = season.reportedPayroll.label
    isFullTotal = true
  } else if (missingCount > 0) {
    payrollLabel = `Partial: sum of ${verified.length} verified salaries`
  }

  return {
    itemized,
    payroll,
    payrollLabel,
    isFullTotal,
    verifiedCount: verified.length,
    missingCount,
    playerCount: season.players.length,
    twoWayCount: season.players.length - standard.length,
    factor,
    payroll2026: payroll * factor,
  }
}
