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

// Forbes publishes each list with the PRIOR season's financials (e.g. the Jan 2016 list uses
// 2014–15 revenue and operating income). Figures below are matched to the season they describe;
// the value is the one published in that same list. Sources are news reports of each Forbes list.
const src = (label: string, url: string): Source => ({ label, url })
const F_JAN2012 = src('CBS News / AP — Forbes NBA values (Jan 2012)', 'https://www.cbsnews.com/losangeles/news/lakers-back-on-top-of-forbes-nba-value-rankings')
const F_JAN2013 = src('NBC Miami — Forbes: Heat worth $625M (Jan 2013)', 'https://nbcmiami.com/news/sports/forbes-miami-heat-worth-625-million/1925724')
const F_JAN2014 = src('theScore — Forbes NBA values (Jan 2014)', 'https://www.thescore.com/nba/news/414437')
const F_JAN2015 = src('NBC Sports — Forbes 2015 NBA valuations', 'https://www.nbcsports.com/nba/news/forbes-releases-2015-nba-franchise-valuations-lakers-at-2-6-billion-top-the-list')
const F_JAN2016 = src('Basketball Insiders — Forbes 2016 NBA valuations', 'https://www.basketballinsiders.com/?p=34523')
const F_FEB2017 = src('FanSided — Forbes 2017 NBA valuations', 'https://fansided.com/2017/02/16/knicks-forbes-most-valuable-nba-teams')
const F_FEB2017_LOSS = src('RealGM — Forbes: Cavaliers 2015–16 operating loss', 'https://basketball.realgm.com/news/wiretap/tags/69/B_Ball_IQ/archive/2017/1')
const F_FEB2018 = src('Eurohoops — Forbes 2018 NBA valuations', 'https://www.eurohoops.net/en/nba-news/611969/nba-franchises-valued-one-billion-us-dollars/')
const F_FEB2018_OI = src('ESPN (via ABC7) — Forbes 2018 valuations', 'https://abc7.com/post/knicks-top-forbes-nba-valuations-at-$36-billion/3047995/')
const F_FEB2019 = src('NBC Sports Bay Area — Forbes 2019 valuations', 'https://www.nbcsportsbayarea.com/bayarea/warriors/warriors-franchise-value-increases-400m-35b-latest-forbes-report')
const F_FEB2020 = src('Yahoo Sports — Forbes 2020: Raptors', 'https://ca.sports.yahoo.com/news/raptors-among-top-10-most-valuable-franchises-in-nba-according-to-forbes-002718577.html')
const F_FEB2021 = src('Audacy — Forbes 2021 NBA valuations', 'https://www.audacy.com/wqam/sports/2021-nba-most-valuable-franchises-according-to-forbes')
const F_OCT2021 = src('Inquirer / Reuters — Forbes Oct 2021 NBA values', 'https://sports.inquirer.net/?p=439302')
const F_OCT2023 = src('Boardroom — Forbes Oct 2023 NBA values', 'https://boardroom.tv/?p=80114')
const F_OCT2023_REV = src('Statista (Forbes data) — Denver Nuggets revenue', 'https://fr.statista.com/statistics/196712/revenue-of-the-denver-nuggets-since-2006/')
const F_OCT2024 = src('Bleacher Report — Forbes 2024 NBA values', 'https://bleacherreport.com/articles/10140783-warriors-knicks-lakers-celtics-top-forbes-2024-list-of-most-valuable-nba-teams')
const F_OCT2024_OI = src('Statista (Forbes data) — Celtics operating income', 'https://statista.com/statistics/286033/operating-income-of-the-boston-celtics-national-basketball-association')
const F_JAN2011 = src('Bleacher Report — Forbes Jan 2011 NBA values', 'https://bleacherreport.com/articles/587553-new-york-knicks-top-forbes-list-of-nbas-most-valuable-teams')

const M = 1_000_000
const EST = 'Forbes estimate'

/** Season-specific figures that are not covered by the Forbes lists in lib/franchises.ts. */
const MANUAL: Record<string, SeasonBusiness> = {
  '1997–98': {
    revenue: reported(112.2 * M, src('Deseret News / Forbes (Nov 1998)', 'https://www.deseret.com/1998/11/30/19415039/jazz-wallop-bulls-in-pocketbook/'), '1997–98 season', EST),
    operatingIncome: reported(8.6 * M, src('Deseret News / Forbes (Nov 1998)', 'https://www.deseret.com/1998/11/30/19415039/jazz-wallop-bulls-in-pocketbook/'), '1997–98 season', `${EST} of operating income`),
    franchiseValue: reported(303 * M, src('Deseret News / Forbes (Nov 1998)', 'https://www.deseret.com/1998/11/30/19415039/jazz-wallop-bulls-in-pocketbook/'), 'December 1998 Forbes list', 'Forbes enterprise value'),
  },
  '1999–00': {
    revenue: reported(133.2 * M, src('Forbes December 2000 valuations', 'https://www.forbes.com/legacy/forbes/2000/1211/6615132tab2_table.shtml'), '1999–00 season', EST),
    operatingIncome: reported(36.6 * M, src('Forbes December 2000 valuations', 'https://www.forbes.com/legacy/forbes/2000/1211/6615132tab2_table.shtml'), '1999–00 season', `${EST} of operating income`),
    franchiseValue: reported(360 * M, src('Forbes December 2000 valuations', 'https://www.forbes.com/legacy/forbes/2000/1211/6615132tab2_table.shtml'), 'December 2000 Forbes list', 'Forbes enterprise value'),
  },
  '2000–01': {
    revenue: reported(144 * M, src('Forbes February 2002 valuations', 'https://tollbit.forbes.com/forbes/2002/0204/062tab2.html'), '2000–01 season', EST),
    operatingIncome: reported(31.1 * M, src('Forbes February 2002 valuations', 'https://tollbit.forbes.com/forbes/2002/0204/062tab2.html'), '2000–01 season', `${EST} of operating income`),
    franchiseValue: reported(403 * M, src('Forbes February 2002 valuations', 'https://tollbit.forbes.com/forbes/2002/0204/062tab2.html'), 'February 2002 Forbes list', 'Forbes enterprise value'),
  },
  '2001–02': {
    revenue: reported(152 * M, src('Forbes February 2003 valuations', 'https://tollbit.forbes.com/forbes/2003/0217/nba.html'), '2001–02 season', EST),
    operatingIncome: reported(44.1 * M, src('Forbes February 2003 valuations', 'https://tollbit.forbes.com/forbes/2003/0217/nba.html'), '2001–02 season', `${EST} of operating income`),
    franchiseValue: reported(426 * M, src('Forbes February 2003 valuations', 'https://tollbit.forbes.com/forbes/2003/0217/nba.html'), 'February 2003 Forbes list', 'Forbes enterprise value'),
  },
  '2004–05': {
    revenue: reported(121 * M, src('Forbes January 2006 valuations', 'https://tollbit.forbes.com/forbes/2006/0109/128.html'), '2004–05 season', EST),
    operatingIncome: reported(23.7 * M, src('Forbes January 2006 valuations', 'https://tollbit.forbes.com/forbes/2006/0109/128.html'), '2004–05 season', `${EST} of operating income`),
    franchiseValue: reported(350 * M, src('Forbes January 2006 valuations', 'https://tollbit.forbes.com/forbes/2006/0109/128.html'), 'January 2006 Forbes list', 'Forbes enterprise value'),
  },
  '2003–04': {
    franchiseValue: reported(363 * M, src('Las Vegas Sun / Forbes December 2004 valuations','https://lasvegassun.com/news/2004/dec/10/sports-briefs-for-december-10-2004/'), 'December 2004 Forbes list', 'Forbes enterprise value'),
  },
  '2002–03': {
    revenue: reported(105 * M, src('Forbes February 2004 valuations','https://tollbit.forbes.com/forbes/2004/0216/064tab.html'), '2002–03 season', EST),
    operatingIncome: reported(18.5 * M, src('Forbes February 2004 valuations','https://tollbit.forbes.com/forbes/2004/0216/064tab.html'), '2002–03 season', 'Forbes estimate including luxury tax payments'),
    franchiseValue: reported(283 * M, src('Forbes February 2004 valuations','https://tollbit.forbes.com/forbes/2004/0216/064tab.html'), 'February 2004 Forbes list', 'Forbes enterprise value'),
  },
  '2008–09': {
    revenue: reported(209 * M, src('Los Angeles Times / Forbes','https://www.latimes.com/archives/la-xpm-2009-dec-10-la-sp-lakers-fyi10-2009dec10-story.html'), '2008–09 season', EST),
    operatingIncome: reported(51.1 * M, src('Los Angeles Times / Forbes','https://www.latimes.com/archives/la-xpm-2009-dec-10-la-sp-lakers-fyi10-2009dec10-story.html'), '2008–09 season', `${EST} of EBITDA`),
    franchiseValue: reported(607 * M, src('Los Angeles Times / Forbes','https://www.latimes.com/archives/la-xpm-2009-dec-10-la-sp-lakers-fyi10-2009dec10-story.html'), 'December 2009 Forbes list', 'Forbes enterprise value'),
  },
  '2007–08': {
    revenue: reported(149 * M, src('CelticsBlog / Forbes 2008 valuations','https://www.celticsblog.com/2008/12/4/681854/how-much-is-a-championship'), '2007–08 season', EST),
    operatingIncome: reported(20.1 * M, src('CelticsBlog / Forbes 2008 valuations','https://www.celticsblog.com/2008/12/4/681854/how-much-is-a-championship'), '2007–08 season', `${EST} of EBITDA`),
    franchiseValue: reported(447 * M, src('CelticsBlog / Forbes 2008 valuations','https://www.celticsblog.com/2008/12/4/681854/how-much-is-a-championship'), 'December 2008 Forbes list', 'Forbes enterprise value'),
  },
  '2023–24': {
    revenue: reported(457 * M, src('Forbes Celtics profile','https://tollbit.forbes.com/teams/boston-celtics/?list=nba-valuations'), '2023–24 season', 'Forbes revenue estimate, net of revenue sharing'),
    operatingIncome: reported(121 * M, F_OCT2024_OI, '2023–24 season', `${EST} of EBITDA`),
    franchiseValue: reported(6_000 * M, F_OCT2024, 'Forbes list, Oct 2024', 'Forbes enterprise value'),
  },
  '2022–23': {
    operatingIncome: reported(71 * M, src('Forbes Nuggets profile','https://tollbit.forbes.com/teams/denver-nuggets/'), '2022–23 season', `${EST} of EBITDA`),
    revenue: reported(348 * M, F_OCT2023_REV, '2022–23 season', `${EST}, net of revenue sharing`),
    franchiseValue: reported(3_370 * M, F_OCT2023, 'Forbes list, Oct 2023', 'Forbes enterprise value'),
  },
  '2020–21': {
    revenue: reported(212 * M, src('Forbes Bucks profile','https://tollbit.forbes.com/teams/milwaukee-bucks/'), '2020–21 season', EST),
    operatingIncome: reported(11 * M, src('Forbes Oct 2021 valuation list','https://tollbit.forbes.com/sites/mikeozanian/2021/10/18/the-nbas-most-valuable-teams-2021-22-new-york-knicks-lead-a-trio-now-worth-over-5-billion-each/'), '2020–21 season', `${EST} of EBITDA`),
    franchiseValue: reported(1_900 * M, F_OCT2021, 'Forbes list, Oct 2021', 'Forbes enterprise value'),
  },
  '2019–20': {
    revenue: reported(400 * M, src('Forbes Lakers profile','https://tollbit.forbes.com/teams/los-angeles-lakers/?list=nba-valuations'), '2019–20 season', EST),
    operatingIncome: reported(155 * M, F_FEB2021, '2019–20 season', `${EST} of EBITDA`),
    franchiseValue: reported(4_600 * M, F_FEB2021, 'Forbes list, Feb 2021', 'Forbes enterprise value'),
  },
  '2018–19': {
    operatingIncome: reported(79 * M, src('Forbes Raptors profile','https://tollbit.forbes.com/teams/toronto-raptors/'), '2018–19 season', `${EST} of EBITDA`),
    revenue: reported(334 * M, F_FEB2020, '2018–19 season', EST),
    franchiseValue: reported(2_100 * M, F_FEB2020, 'Forbes list, Feb 2020', 'Forbes enterprise value'),
  },
  '2017–18': {
    revenue: reported(401 * M, src('Forbes 2019 valuations release','https://tollbit.forbes.com/sites/forbespr/2019/02/06/forbes-releases-21st-annual-nba-team-valuations/'), '2017–18 season', EST),
    operatingIncome: reported(103 * M, src('Forbes 2019 valuations release','https://tollbit.forbes.com/sites/forbespr/2019/02/06/forbes-releases-21st-annual-nba-team-valuations/'), '2017–18 season', `${EST} of EBITDA`),
    franchiseValue: reported(3_500 * M, F_FEB2019, 'Forbes list, Feb 2019', 'Forbes enterprise value'),
  },
  '2016–17': {
    revenue: reported(359 * M, F_FEB2018, '2016–17 season', EST),
    operatingIncome: reported(91.9 * M, F_FEB2018_OI, '2016–17 season', `${EST}, as summarized by ESPN`),
    franchiseValue: reported(3_100 * M, F_FEB2018, 'Forbes list, Feb 2018', 'Forbes enterprise value'),
  },
  '2015–16': {
    revenue: reported(233 * M, F_FEB2017, '2015–16 season', EST),
    operatingIncome: reported(-40 * M, F_FEB2017_LOSS, '2015–16 season', `${EST}: operating loss driven by a $54M luxury tax`),
    franchiseValue: reported(1_200 * M, F_FEB2017, 'Forbes list, Feb 2017', 'Forbes enterprise value'),
  },
  '2014–15': {
    revenue: reported(201 * M, F_JAN2016, '2014–15 season', EST),
    operatingIncome: reported(57.6 * M, F_JAN2016, '2014–15 season', `${EST} of EBITDA`),
    franchiseValue: reported(1_900 * M, F_JAN2016, 'Forbes list, Jan 2016', 'Forbes enterprise value'),
  },
  '2013–14': {
    revenue: reported(172 * M, F_JAN2015, '2013–14 season', EST),
    operatingIncome: reported(40.9 * M, F_JAN2015, '2013–14 season', `${EST} of EBITDA`),
    franchiseValue: reported(1_000 * M, F_JAN2015, 'Forbes list, Jan 2015', 'Forbes enterprise value'),
  },
  '2012–13': {
    revenue: reported(188 * M, src('Forbes January 2014 valuations release','https://tollbit.forbes.com/sites/forbespr/2014/01/22/forbes-releases-16th-annual-nba-team-valuations'), '2012–13 season', EST),
    operatingIncome: reported(29.2 * M, src('Forbes January 2014 valuations release','https://tollbit.forbes.com/sites/forbespr/2014/01/22/forbes-releases-16th-annual-nba-team-valuations'), '2012–13 season', `${EST} of operating income`),
    franchiseValue: reported(770 * M, F_JAN2014, 'Forbes list, Jan 2014', 'Forbes enterprise value'),
  },
  '2011–12': {
    revenue: reported(150 * M, src('Forbes January 2013 valuations release','https://tollbit.forbes.com/sites/forbespr/2013/01/23/forbes-releases-2013-nba-team-valuations/'), '2011–12 season', `${EST} (lockout-shortened season)`),
    operatingIncome: reported(14.9 * M, src('Forbes January 2013 valuations release','https://tollbit.forbes.com/sites/forbespr/2013/01/23/forbes-releases-2013-nba-team-valuations/'), '2011–12 season', `${EST} (lockout-shortened season)`),
    franchiseValue: reported(625 * M, F_JAN2013, 'Forbes list, Jan 2013', 'Forbes enterprise value'),
  },
  '2010–11': {
    revenue: reported(166 * M, F_JAN2012, '2010–11 season', EST),
    operatingIncome: reported(-3.9 * M, F_JAN2012, '2010–11 season', `${EST}: operating loss`),
    franchiseValue: reported(497 * M, F_JAN2012, 'Forbes list, Jan 2012', 'Forbes enterprise value'),
  },
  '2009–10': {
    franchiseValue: reported(643 * M, F_JAN2011, 'Forbes list, Jan 2011', 'Forbes enterprise value'),
  },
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

const SKY_TAX: Source = {
  label: 'Sky Sport Italia — luxury tax by champion (Mark Deeks data)',
  url: 'https://sport.sky.it/nba/2022/10/16/nba-luxury-tax-storia-classifica',
}
const SHAM_HISTORY: Source = { label: 'ShamSports — A Brief History of Luxury Tax', url: 'https://www.shamsports.com/?p=660' }
const NO_TAX = 'No NBA luxury tax existed yet; it was introduced with the escrow system in 2001'

const BR_TAX: Source = {
  label: 'Bleacher Report (Spotrac data)',
  url: 'https://bleacherreport.com/articles/10052518-is-the-nba-really-rigged-for-richest-teams-the-numbers-may-surprise-you',
}

/** Reported luxury-tax bills or expenses by championship teams; see basis per source. */
const LUXURY_TAX: Record<string, Figure> = {
  '2025–26': reported(44_437_000, src('MSG Sports FY2026 Form 10-K (SEC)','https://www.sec.gov/Archives/edgar/data/1636519/000162828026056812/msgs-20260630.htm'), '2025–26 season / FY2026', 'Recorded estimated luxury-tax expense (accrual), not final cash payment.'),
  '2024–25': reported(0, src('Front Office Sports','https://frontofficesports.com/article/pacers-thunder-is-lowest-payroll-nba-finals-in-years/'), '2024–25 season', 'Reported below the luxury-tax threshold; true zero.'),
  '2023–24': reported(43_800_000, src('Sports Illustrated','https://www.si.com/nba/suns/onsi/news/phoenix-suns-luxury-tax-bill-revealed'), '2023–24 season', 'Reported rounded, unofficial tax figure; not an audited payment.'),
  '2022–23': reported(17_300_000, src('Yahoo Sports','https://sports.yahoo.com/ranking-nba-teams-time-luxury-213405710.html'), '2022–23 season', 'Reported rounded tax figure.'),
  '2004–05': reported(0, SHAM_HISTORY, '2004–05 season', 'No team paid the luxury tax this season.'),
  '2001–02': reported(0, SHAM_HISTORY, '2001–02 season', 'Escrow system existed but no luxury tax was triggered league-wide.'),

  '2021–22': reported(170_331_194, BR_TAX, '2021–22 season', 'NBA record at the time; repeater rates applied'),
  '2020–21': reported(794_721, BR_TAX, '2020–21 season'),
  '2019–20': reported(0, BR_TAX, '2019–20 season', 'Reported $0: the Lakers were under the tax line (a true zero, not missing data)'),
  '2018–19': reported(25_190_963, BR_TAX, '2018–19 season'),
  '2017–18': reported(32_263_299, BR_TAX, '2017–18 season'),
  '2016–17': reported(0, { label: 'Sky Sport Italia (luxury tax history)', url: 'https://sport.sky.it/nba/2022/10/16/nba-luxury-tax-storia-classifica' }, '2016–17 season', 'Reported $0: under the tax line'),
  '2015–16': reported(54_009_724, SKY_TAX, '2015–16 season'),
  '2014–15': reported(0, SKY_TAX, '2014–15 season', 'Reported $0: under the tax line'),
  '2013–14': reported(0, SKY_TAX, '2013–14 season', 'Reported $0: under the tax line'),
  '2012–13': reported(13_346_242, { label: 'RealGM / ESPN — official 2012–13 tax bills', url: 'https://basketball.realgm.com/wiretap/228789/Lakers-Heat-Nets-Knicks-Bulls-Celtics-Receive-Tax-Bill' }, '2012–13 season'),
  '2011–12': reported(6_129_340, SKY_TAX, '2011–12 season'),
  '2010–11': reported(18_917_836, SKY_TAX, '2010–11 season'),
  '2009–10': reported(21_430_778, SKY_TAX, '2009–10 season', 'Highest tax bill in the league that season'),
  '2008–09': reported(7_185_631, SHAM_HISTORY, '2008–09 season'),
  '2007–08': reported(8_218_368, SHAM_HISTORY, '2007–08 season'),
  '2006–07': reported(196_082, SHAM_HISTORY, '2006–07 season'),
  '2005–06': reported(0, SKY_TAX, '2005–06 season', 'Reported $0'),
  '2003–04': reported(756_627, SKY_TAX, '2003–04 season'),
  '2002–03': reported(187_000, SKY_TAX, '2002–03 season'),
  '2000–01': reported(0, SHAM_HISTORY, '2000–01 season', NO_TAX),
  '1999–00': reported(0, SHAM_HISTORY, '1999–00 season', NO_TAX),
  '1998–99': reported(0, SHAM_HISTORY, '1998–99 season', NO_TAX),
  '1997–98': reported(0, SHAM_HISTORY, '1997–98 season', NO_TAX),
  '1996–97': reported(0, SHAM_HISTORY, '1996–97 season', NO_TAX),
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

