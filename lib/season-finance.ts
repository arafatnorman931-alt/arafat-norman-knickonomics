// Season-specific business figures for championship teams (revenue, operating income,
// franchise value, luxury tax). Every value carries a data label and source.
// Anything not listed here is shown as "Data unavailable" — never as zero.

import type { ChampionSeason } from '@/lib/champions'
import { reported, unavailable, type Figure, type Source } from '@/lib/data-labels'
import { FORBES_LISTS, franchise, type ForbesSeason } from '@/lib/franchises'

const FORBES_2022: Source = {
  label: 'Forbes (Oct 2022) — NBA team values 2022',
  url: 'https://www.forbes.com/sites/mikeozanian/2022/10/27/nba-team-values-2022-for-the-first-time-in-two-decades-the-top-spot-goes-to-a-franchise-thats-not-the-knicks-or-lakers/',
}

type SeasonBusiness = {
  revenue?: Figure
  operatingIncome?: Figure
  franchiseValue?: Figure
  extras?: { label: string; figure: Figure }[]
}

/** Season-specific figures that are not covered by the Forbes lists in lib/franchises.ts. */
const MANUAL: Record<string, SeasonBusiness> = {
  '2021–22': {
    revenue: reported(765_000_000, { label: 'Forbes, reported by CBS News', url: 'https://www.cbsnews.com/sanfrancisco/news/golden-state-warriors-most-valuable-nba-team' }, '2021–22 season', 'Forbes estimate, net of revenue sharing'),
    operatingIncome: reported(206_000_000, FORBES_2022, '2021–22 season', 'Forbes estimate of EBITDA'),
    franchiseValue: reported(7_000_000_000, FORBES_2022, 'October 2022', 'Forbes enterprise value'),
    extras: [
      { label: 'Arena sponsorship & advertising', figure: reported(150_000_000, FORBES_2022, '2021–22 season', 'Forbes estimate') },
      { label: 'Premium seating revenue', figure: reported(250_000_000, FORBES_2022, '2021–22 season', 'Forbes: “over $250 million”; shown as a floor') },
    ],
  },
}

const BR_TAX: Source = {
  label: 'Bleacher Report (Spotrac data)',
  url: 'https://bleacherreport.com/articles/10052518-is-the-nba-really-rigged-for-richest-teams-the-numbers-may-surprise-you',
}

/** Luxury-tax payments by championship teams, as reported. */
const LUXURY_TAX: Record<string, Figure> = {
  '2021–22': reported(170_331_194, BR_TAX, '2021–22 season', 'NBA record at the time; repeater rates applied'),
  '2020–21': reported(794_721, BR_TAX, '2020–21 season'),
  '2019–20': reported(0, BR_TAX, '2019–20 season', 'Reported $0: the Lakers were under the tax line (a true zero, not missing data)'),
  '2018–19': reported(25_190_963, BR_TAX, '2018–19 season'),
  '2017–18': reported(32_263_299, BR_TAX, '2017–18 season'),
  '2016–17': reported(0, { label: 'Sky Sport Italia (luxury tax history)', url: 'https://sport.sky.it/nba/2022/10/16/nba-luxury-tax-storia-classifica' }, '2016–17 season', 'Reported $0: under the tax line'),
  '2015–16': reported(54_000_000, { label: 'Yahoo Sports (HoopsHype)', url: 'https://ca.sports.yahoo.com/news/ranking-nba-teams-time-luxury-213405710.html' }, '2015–16 season', 'Reported as about $54 million (rounded)'),
}

export function forbesFigures(abbr: string, season: ForbesSeason) {
  const t = franchise(abbr)
  const row = t?.forbes[season]
  const meta = FORBES_LISTS[season]
  if (!row) return null
  return {
    revenue: reported(row.revenue, meta.source, `${season} season`, 'Forbes estimate, net of revenue sharing'),
    operatingIncome: reported(row.operatingIncome, meta.source, `${season} season`, 'Forbes estimate of EBITDA'),
    franchiseValue: reported(row.value, meta.source, meta.list, 'Forbes enterprise value'),
  }
}

export function seasonBusiness(s: ChampionSeason) {
  const manual = MANUAL[s.season] ?? {}
  const fromForbes = s.season in FORBES_LISTS ? forbesFigures(s.abbr, s.season as ForbesSeason) : null
  const period = `${s.season} season`
  return {
    revenue: manual.revenue ?? fromForbes?.revenue ?? unavailable('No season-specific revenue figure has been verified yet.', period),
    operatingIncome: manual.operatingIncome ?? fromForbes?.operatingIncome ?? unavailable('No season-specific operating income figure has been verified yet.', period),
    franchiseValue: manual.franchiseValue ?? fromForbes?.franchiseValue ?? unavailable('No valuation from this season has been verified yet.', period),
    luxuryTax: LUXURY_TAX[s.season] ?? unavailable('Tax payment for this season has not been verified yet.', period),
    extras: manual.extras ?? [],
  }
}
