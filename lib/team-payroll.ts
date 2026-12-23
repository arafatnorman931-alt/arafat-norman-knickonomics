// 2026–27 payrolls from the contract list on file, checked against a published tax tracker.
import { MAX_TIERS, NOW, maxSalary } from '@/lib/contracts'
import type { Source } from '@/lib/data-labels'
import { LEAGUE, LEAGUE_SEASON } from '@/lib/league/store'
import { luxuryTax } from '@/lib/luxury-tax'
import { franchiseAbbr } from '@/lib/media'

export const TAX_TRACKER_SOURCE: Source = { label: 'SalarySwish 2026–27 luxury tax tracker', url: 'https://www.salaryswish.com/luxury-tax/2027' }
export const TAX_BRACKET = 6_064_000
export const PAYROLL_META = { season: LEAGUE_SEASON, asOf: LEAGUE.salaries.asOf, source: LEAGUE.salaries.source as Source }

/** Published on 23 Dec 2026: [amount over the tax line, repeater, projected bill]. Teams not listed show no bill. */
export const TAX_TRACKER: Record<string, [number, boolean, number]> = {
  ATL: [652_502, false, 652_502], CLE: [6_722_518, false, 6_887_148], DEN: [11_175_905, true, 34_805_691], GSW: [20_410_431, true, 86_226_409],
  HOU: [1_805_360, false, 1_805_360], IND: [5_871_932, false, 5_871_932], LAL: [2_014_622, true, 6_043_866], MIA: [5_761_256, false, 5_761_256],
  MIN: [14_502_955, false, 21_956_343], NYK: [20_433_653, false, 45_515_852], OKC: [17_220_521, false, 31_467_824], ORL: [19_869_090, false, 42_834_178],
  PHI: [6_758_471, false, 6_932_089], PHX: [13_331_411, true, 44_518_761], SAC: [4_365_947, false, 4_365_947], TOR: [1_205_673, false, 1_205_673],
}
/** The site's own tax formula at this season's line and bracket. Used to check the published bills. */
export const taxOn = (over: number, repeater: boolean) => luxuryTax(NOW.tax! + over, { taxLevel: NOW.tax!, bracket: TAX_BRACKET, repeater })

// The list prints some maximum salaries at an early $166M cap projection. The final cap is $164.961M.
const EARLY_CAP = 166_000_000
export const finalAmount = (n: number) => { const t = MAX_TIERS.find((x) => n === EARLY_CAP * x.share); return t ? maxSalary(LEAGUE_SEASON, t.share)! : n }
export const CORRECTED = LEAGUE.salaries.rows.filter((r) => finalAmount(r.amount) !== r.amount).length

type Row = { id: string; name: string; amount: number }
export type TeamPayroll = {
  team: string
  /** Paid by this team alone. */ sure: Row[]
  /** Listed in full under two teams because both owe part of it. The split is not on file. */ shared: Row[]
  low: number; high: number
  /** Published tax payroll, only for teams over the line. */ published: number | null; bill: number; repeater: boolean
}
export const PAYROLLS: TeamPayroll[] = (() => {
  const once = new Map<string, Row & { team: string }>() // a player listed twice by the same team counts once
  for (const r of LEAGUE.salaries.rows as unknown as (Row & { team: string })[]) { const team = franchiseAbbr(r.team) ?? r.team; once.set(`${r.id}|${team}`, { id: r.id, name: r.name, amount: finalAmount(r.amount), team }) }
  const all = [...once.values()]
  const teamsOf = new Map<string, number>()
  for (const r of all) teamsOf.set(r.id, (teamsOf.get(r.id) ?? 0) + 1)
  return [...new Set(all.map((r) => r.team))].map((team) => {
    const mine = all.filter((r) => r.team === team).sort((a, b) => b.amount - a.amount)
    const sure = mine.filter((r) => teamsOf.get(r.id) === 1), shared = mine.filter((r) => teamsOf.get(r.id)! > 1)
    const low = sure.reduce((t, r) => t + r.amount, 0)
    const tax = TAX_TRACKER[team]
    return { team, sure, shared, low, high: low + shared.reduce((t, r) => t + r.amount, 0), published: tax ? NOW.tax! + tax[0] : null, bill: tax?.[2] ?? 0, repeater: tax?.[1] ?? false }
  }).sort((a, b) => b.high - a.high)
})()
export const payrollOf = (abbr: string) => PAYROLLS.find((p) => p.team === abbr) ?? null
