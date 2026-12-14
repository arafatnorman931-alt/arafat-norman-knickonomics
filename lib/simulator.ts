// Hypothetical NBA team P&L model used by the interactive simulator.
// Every input is an ASSUMPTION the user can change. Defaults are anchored to two reported numbers
// — the team's Forbes 2025–26 revenue and operating income — plus the Estimated national-media
// average. The split between line items uses the assumed REVENUE_MIX and COST_MIX shares.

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

/** Assumed split of non-national revenue and of non-payroll costs (illustrative, not reported). */
export const REVENUE_MIX = { tickets: 0.3, sponsorship: 0.2, premiumAndConcessions: 0.15, localMedia: 0.05, merchandise: 0.03, parking: 0.02 }
export const COST_MIX = { staffCompensation: 0.12, travel: 0.05, arenaOperations: 0.25, marketing: 0.08, administrative: 0.2 }
const DEFAULT_PAYROLL = 175_000_000
const DEFAULT_ATTENDANCE = 18_000
const HOME_GAMES = 41

export function defaultInputs(reportedRevenue: number | null, reportedOperatingIncome: number | null = null): SimInputs {
  const revenue = reportedRevenue ?? 450_000_000
  const local = Math.max(0, revenue - NATIONAL_MEDIA_PER_TEAM)
  const avgTicketPrice = Math.max(20, Math.round((local * REVENUE_MIX.tickets) / (DEFAULT_ATTENDANCE * HOME_GAMES)))
  const r = (k: keyof typeof REVENUE_MIX) => Math.round(local * REVENUE_MIX[k])
  const base: SimInputs = {
    avgTicketPrice,
    attendancePerGame: DEFAULT_ATTENDANCE,
    homeGames: HOME_GAMES,
    nationalMedia: NATIONAL_MEDIA_PER_TEAM,
    localMedia: r('localMedia'),
    sponsorship: r('sponsorship'),
    premiumAndConcessions: r('premiumAndConcessions'),
    merchandise: r('merchandise'),
    parking: r('parking'),
    playoffRevenue: 0,
    otherRevenue: 0,
    playerSalaries: DEFAULT_PAYROLL,
    staffCompensation: 0,
    arenaOperations: 0,
    travel: 0,
    marketing: 0,
    administrative: 0,
    otherExpenses: 0,
    repeaterTaxpayer: false,
    taxLevel: TAX_LEVEL_2025_26,
    taxBracket: DEFAULT_BRACKET,
  }
  // "Other operating revenue" absorbs the remainder so default revenue equals the reported total.
  const subtotal = revenueLines(base).reduce((sum, l) => sum + l.value, 0)
  base.otherRevenue = Math.max(0, revenue - subtotal)

  // Costs: payroll plus an assumed mix, balanced so default operating income equals the reported figure.
  const expenses = reportedOperatingIncome != null ? revenue - reportedOperatingIncome : revenue * 0.75
  const nonPayroll = Math.max(0, expenses - DEFAULT_PAYROLL)
  const c = (k: keyof typeof COST_MIX) => Math.round(nonPayroll * COST_MIX[k])
  base.staffCompensation = c('staffCompensation')
  base.travel = c('travel')
  base.arenaOperations = c('arenaOperations')
  base.marketing = c('marketing')
  base.administrative = c('administrative')
  const assigned = expenseLines(base).filter((l) => l.key !== 'otherExp').reduce((sum, l) => sum + l.value, 0)
  base.otherExpenses = Math.max(0, expenses - assigned)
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
