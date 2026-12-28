// Every luxury-tax bill since 2002–03, by team. data/finance/luxury-tax.json explains how precise each one is.
import json from '@/data/finance/luxury-tax.json'
import { championSeasons } from '@/lib/champions'
import { toNow } from '@/lib/cpi'
import type { Source } from '@/lib/data-labels'
import { lineOf, isRepeater, overFromTax, taxRules } from '@/lib/finhist/rules'
import { franchise } from '@/lib/franchises'
import { franchiseAbbr } from '@/lib/media'
import { seasonForEndYear } from '@/lib/salary-cap'
import { PAYROLL_HISTORY } from '@/lib/salary/history'
import { TEAM_NOW, teamThen } from '@/lib/salary/team-names'
import { SEASON_RESULTS } from '@/lib/season-results'

const TABLE: Source = { label: 'ShamSports tax records, via Wikipedia', url: 'https://en.wikipedia.org/wiki/Luxury_tax_(sports)' }
const DEEKS: Source = { label: 'Mark Deeks, Forbes: tax payments 2001 to 2022', url: 'https://www.forbes.com/sites/markdeeks/2022/07/01/a-complete-history-of-nba-luxury-tax-payments-20012022/' }
const SBC = (s: string): Source => ({ label: `Sports Business Classroom ${s} tax tracker`, url: `https://sportsbusinessclassroom.com/nba-${s}-luxury-tax-tracker/` })
export const TAX_SOURCES: Source[] = [DEEKS, TABLE, SBC('2022-23'), SBC('2023-24'), SBC('2024-25'), { label: 'Yahoo Sports: 2025–26 tax bills', url: 'https://sports.yahoo.com/articles/ranking-nba-franchises-luxury-tax-112000738.html' }]
export const RESULTS_SOURCE = DEEKS
const special: Record<string, { source: Source; note: string }> = {
  'BOS|2024': { source: { label: 'Hoops Rumors: 2023/24 taxpayers', url: 'https://www.hoopsrumors.com/2024/06/warriors-top-list-of-nbas-2023-24-taxpayers.html' }, note: 'A May tracker had $39.1M. The later June report, used here, had $43.8M.' },
  'NYK|2026': { source: { label: 'MSG Sports 10-K, SEC', url: 'https://www.sec.gov/Archives/edgar/data/1636519/000162828026056812/msgs-20260630.htm' }, note: 'The team’s own filing. It is an estimate the company recorded, not the final payment. Yahoo printed $45.1M.' },
}
const sourceFor = (end: number): Source => (end <= 2016 ? TABLE : end <= 2022 ? DEEKS : end === 2023 ? SBC('2022-23') : end === 2024 ? SBC('2023-24') : end === 2025 ? SBC('2024-25') : TAX_SOURCES[5])

export type Precision = 'Exact' | 'Rounded' | 'Worked out'
export type TaxRow = {
  end: number; season: string; abbr: string; team: string; payroll: number; low: boolean; cap: number; line: number | null
  /** Amount over the line, from the bill and that season's rates. */ over: number; tax: number; now: number; repeater: boolean; precision: Precision; combined: number; combinedNow: number | null
  title: boolean; result: string | null; owner: string; source: Source; note?: string
}
const bills = json.rows as unknown as [number, string, number, number][]
const key = (t: string, y: number) => `${t}|${y}`
const billOf = new Map(bills.map(([y, t, n, q]) => [key(t, y), { n, q }]))
export const paidTax = (abbr: string, end: number) => billOf.get(key(abbr, end))?.n ?? 0
export const repeaterIn = (abbr: string, end: number) => isRepeater(end, (y) => paidTax(abbr, y) > 0)
export const LAST_TAX_END = Math.max(...bills.map((b) => b[0]))
const champ = new Map(championSeasons.map((c) => [key(franchiseAbbr(c.abbr) ?? c.abbr, c.endYear), c.season]))
const runnerUp = (abbr: string, end: number) => SEASON_RESULTS[seasonForEndYear(end)]?.finalsOpponent === teamThen(abbr, end)

/** Every team in every season since the tax began, paying or not. */
export const TAX_ROWS: TaxRow[] = PAYROLL_HISTORY.filter((p) => p.year >= 2003 && p.year <= LAST_TAX_END).map((p) => {
  const bill = billOf.get(key(p.abbr, p.year)), line = lineOf(p.year)!, tax = bill?.n ?? 0, repeater = repeaterIn(p.abbr, p.year), won = champ.has(key(p.abbr, p.year)), s = special[key(p.abbr, p.year)], over = overFromTax(tax, p.year, repeater)
  // A team that paid tax was over the line. Where the salary list adds up to less, the bill shows the true taxed payroll.
  const short = tax > 0 && line.tax !== null && p.payroll < line.tax, payroll = short ? line.tax! + over : p.payroll
  return {
    end: p.year, season: p.season, abbr: p.abbr, team: p.team, payroll, low: p.low && !short, cap: line.cap, line: line.tax, over, tax, now: toNow(tax, p.year)!, repeater, precision: bill ? (['Exact', 'Rounded', 'Worked out'] as const)[bill.q] : 'Exact',
    combined: payroll + tax, combinedNow: toNow(payroll + tax, p.year), title: won, result: won ? 'Champion' : runnerUp(p.abbr, p.year) ? 'Lost in the Finals' : null, owner: franchise(p.abbr)?.owners ?? '', source: s?.source ?? sourceFor(p.year), note: s?.note ?? (short ? 'The salary list on file is incomplete, so payroll here is the tax line plus the taxed amount.' : undefined),
  }
})
export type SeasonTotal = { end: number; season: string; payers: number; teams: number; total: number; now: number; cap: number; line: number | null; most: string | null; mostTax: number; least: string | null; leastTax: number; /** Half the pool, shared by teams that did not pay. */ share: number | null; rule: string }
export const TAX_TOTALS: SeasonTotal[] = [...new Set(TAX_ROWS.map((r) => r.end))].sort((a, b) => b - a).map((end) => {
  const l = TAX_ROWS.filter((r) => r.end === end), paid = l.filter((r) => r.tax > 0).sort((a, b) => b.tax - a.tax), total = paid.reduce((t, r) => t + r.tax, 0), under = l.length - paid.length
  return { end, season: seasonForEndYear(end), payers: paid.length, teams: l.length, total, now: toNow(total, end)!, cap: lineOf(end)!.cap, line: lineOf(end)!.tax, most: paid[0]?.abbr ?? null, mostTax: paid[0]?.tax ?? 0, least: paid.at(-1)?.abbr ?? null, leastTax: paid.at(-1)?.tax ?? 0, share: end >= 2012 && paid.length ? total / 2 / under : null, rule: taxRules(end).summary }
})
export type TeamTotal = { abbr: string; name: string; total: number; now: number; seasons: number; titles: number; biggest: number; biggestSeason: string | null; repeats: number }
export const TAX_BY_TEAM: TeamTotal[] = Object.entries(TEAM_NOW).map(([abbr, name]) => {
  const l = TAX_ROWS.filter((r) => r.abbr === abbr && r.tax > 0), top = [...l].sort((a, b) => b.tax - a.tax)[0]
  return { abbr, name, total: l.reduce((t, r) => t + r.tax, 0), now: l.reduce((t, r) => t + r.now, 0), seasons: l.length, titles: l.filter((r) => r.title).length, biggest: top?.tax ?? 0, biggestSeason: top?.season ?? null, repeats: l.filter((r) => r.repeater).length }
}).sort((a, b) => b.total - a.total)
export const TAX_ALL = TAX_TOTALS.reduce((t, s) => t + s.total, 0)
export const PUBLISHED = { seasons: json.seasonTotals as Record<string, number>, teams: json.teamTotalsTo2022 as Record<string, number> }
