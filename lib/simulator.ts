// Hypothetical NBA team P&L model used by the interactive simulator.
// Every input is an ASSUMPTION the user can change. Defaults are anchored to one reported
// number — the team's Forbes 2025–26 revenue — plus documented league benchmarks, and an
// "other revenue" line balances the default revenue mix back to that reported total.

import { luxuryTax, TAX_LEVEL_2025_26, DEFAULT_BRACKET } from '@/lib/luxury-tax'

export type SimInputs = {
  avgTicketPrice: number
  attendancePerGame: number
  homeGames: number
  nationalMedia: number
  localMedia: number
  sponsorship: number
  premiumAndConcessions: number
  merchandise: number
  parking: number
  playoffRevenue: number
  otherRevenue: number
  playerSalaries: number
  staffCompensation: number
  arenaOperations: number
  travel: number
  marketing: number
  administrative: number
  otherExpenses: number
  repeaterTaxpayer: boolean
  taxLevel: number
  taxBracket: number
}

/**
 * National media per team (Estimated): the league's 11-year, $76B media package averages
 * ~$6.9B a year; divided evenly across 30 teams ≈ $230M. Actual distributions differ by season
 * (the deal escalates) and the league retains some revenue, so this is an approximation.
 */
export const NATIONAL_MEDIA_PER_TEAM = Math.round(76_000_000_000 / 11 / 30)

export function defaultInputs(reportedRevenue: number | null): SimInputs {
  const base: SimInputs = {
    avgTicketPrice: 110,
    attendancePerGame: 18_000,
    homeGames: 41,
    nationalMedia: NATIONAL_MEDIA_PER_TEAM,
    localMedia: 15_000_000,
    sponsorship: 55_000_000,
    premiumAndConcessions: 40_000_000,
    merchandise: 8_000_000,
    parking: 4_000_000,
    playoffRevenue: 0,
    otherRevenue: 0,
    playerSalaries: 175_000_000,
    staffCompensation: 30_000_000,
    arenaOperations: 45_000_000,
    travel: 12_000_000,
    marketing: 15_000_000,
    administrative: 30_000_000,
    otherExpenses: 20_000_000,
    repeaterTaxpayer: false,
    taxLevel: TAX_LEVEL_2025_26,
    taxBracket: DEFAULT_BRACKET,
  }
  if (reportedRevenue != null) {
    const subtotal = revenueLines(base).reduce((s, l) => s + l.value, 0)
    base.otherRevenue = Math.max(0, reportedRevenue - subtotal)
  }
  return base
}

export type Line = { key: string; label: string; value: number; group: 'revenue' | 'basketball' | 'business' }

export function revenueLines(i: SimInputs): Line[] {
  return [
    { key: 'tickets', label: 'Ticket sales', value: i.avgTicketPrice * i.attendancePerGame * i.homeGames, group: 'revenue' },
    { key: 'nationalMedia', label: 'National media', value: i.nationalMedia, group: 'revenue' },
    { key: 'localMedia', label: 'Local media', value: i.localMedia, group: 'revenue' },
    { key: 'sponsorship', label: 'Sponsorship', value: i.sponsorship, group: 'revenue' },
    { key: 'premium', label: 'Premium seating & concessions', value: i.premiumAndConcessions, group: 'revenue' },
    { key: 'merch', label: 'Merchandise', value: i.merchandise, group: 'revenue' },
    { key: 'parking', label: 'Parking', value: i.parking, group: 'revenue' },
    { key: 'playoffs', label: 'Playoff revenue', value: i.playoffRevenue, group: 'revenue' },
    { key: 'other', label: 'Other operating revenue', value: i.otherRevenue, group: 'revenue' },
  ]
}

export function expenseLines(i: SimInputs): Line[] {
  const tax = luxuryTax(i.playerSalaries, { taxLevel: i.taxLevel, bracket: i.taxBracket, repeater: i.repeaterTaxpayer })
  return [
    { key: 'players', label: 'Player salaries', value: i.playerSalaries, group: 'basketball' },
    { key: 'tax', label: 'Luxury tax', value: tax, group: 'basketball' },
    { key: 'staff', label: 'Coaching & staff compensation', value: i.staffCompensation, group: 'basketball' },
    { key: 'travel', label: 'Team travel', value: i.travel, group: 'basketball' },
    { key: 'arena', label: 'Arena operations', value: i.arenaOperations, group: 'business' },
    { key: 'marketing', label: 'Marketing', value: i.marketing, group: 'business' },
    { key: 'admin', label: 'General & administrative', value: i.administrative, group: 'business' },
    { key: 'otherExp', label: 'Other operating costs', value: i.otherExpenses, group: 'business' },
  ]
}

export function simulate(i: SimInputs) {
  const revenue = revenueLines(i)
  const expenses = expenseLines(i)
  const totalRevenue = revenue.reduce((s, l) => s + l.value, 0)
  const totalExpenses = expenses.reduce((s, l) => s + l.value, 0)
  const basketballOps = expenses.filter((l) => l.group === 'basketball').reduce((s, l) => s + l.value, 0)
  const businessOps = totalExpenses - basketballOps
  const operatingIncome = totalRevenue - totalExpenses
  return {
    revenue,
    expenses,
    totalRevenue,
    totalExpenses,
    basketballOps,
    businessOps,
    operatingIncome,
    operatingMargin: totalRevenue > 0 ? operatingIncome / totalRevenue : null,
    payrollToRevenue: totalRevenue > 0 ? i.playerSalaries / totalRevenue : null,
    luxuryTax: expenses.find((l) => l.key === 'tax')!.value,
  }
}
