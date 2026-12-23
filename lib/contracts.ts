// League salary rules and reported contracts. Every table names its source and check date.
// Reported = printed by the linked source. Estimated = worked out here from the rule shown.
import type { Source } from '@/lib/data-labels'
import { SALARY_CAP, capFor } from '@/lib/salary-cap'

export const CONTRACTS_CHECKED = '23 Dec 2026'
const swish: Source = { label: 'SalarySwish salary-cap history', url: 'https://salaryswish.com/salary-cap' }
export const LINES_SOURCE = swish
export const LINES_NOW_SOURCE: Source = { label: 'NBA: 2026–27 salary cap', url: 'https://www.nba.com/news/nba-salary-cap-2026-27-season' }

/** Season → [tax line, first apron, second apron, minimum team salary]. null = did not exist or not printed by the source. */
const LINES: Record<string, [number | null, number | null, number | null, number | null]> = {
  '2026–27': [200_428_000, 209_015_000, 221_686_000, 148_465_000], '2025–26': [187_895_000, 195_945_000, 207_824_000, 139_182_100],
  '2024–25': [170_814_000, 178_132_000, 188_931_000, 126_529_200], '2023–24': [165_294_000, 172_346_000, 182_794_000, 122_418_000],
  '2022–23': [150_267_000, 157_302_000, null, 111_289_500], '2021–22': [136_606_000, 143_002_000, null, 101_172_600],
  '2020–21': [132_627_000, 138_928_000, null, 98_226_000], '2019–20': [132_627_000, 138_928_000, null, 98_226_000],
  '2018–19': [123_733_000, 129_817_000, null, 91_682_000], '2017–18': [119_266_000, 125_266_000, null, 89_184_000],
  '2016–17': [113_287_000, null, null, 84_729_000], '2015–16': [84_740_000, null, null, 63_000_000],
  '2014–15': [76_830_000, null, null, 56_759_000], '2013–14': [71_748_000, null, null, 52_811_000],
  '2012–13': [70_307_000, null, null, 49_337_000], '2011–12': [70_307_000, null, null, 46_435_000],
  '2010–11': [70_307_000, null, null, 43_533_000], '2009–10': [69_920_000, null, null, 43_275_000],
  '2008–09': [71_150_000, null, null, null], '2007–08': [67_865_000, null, null, 41_723_000],
  '2006–07': [65_420_000, null, null, null], '2005–06': [61_700_000, null, null, null],
  '2004–05': [54_600_000, null, null, 32_900_000], '2003–04': [54_556_722, null, null, null], '2002–03': [52_880_000, null, null, null],
}
export type CapSeason = { season: string; end: number; cap: number; tax: number | null; apron1: number | null; apron2: number | null; floor: number | null }
export const CAP_SEASONS: CapSeason[] = Object.entries(SALARY_CAP).map(([season, cap]) => {
  const [tax, apron1, apron2, floor] = LINES[season] ?? [null, null, null, null]
  return { season, end: Number(season.slice(0, 4)) + 1, cap, tax, apron1, apron2, floor }
}).sort((a, b) => b.end - a.end)
export const NOW = CAP_SEASONS[0]

// ——— Maximum salaries ———
export const MAX_SOURCE: Source = { label: 'Hoops Rumors via Yardbarker: 2026/27 maximum salaries', url: 'https://www.yardbarker.com/nba/articles/nba_maximum_salaries_for_202627/s1_14822_44013796' }
export const MAX_RULE_SOURCE: Source = { label: 'SalarySwish: maximum salary rules', url: 'https://salaryswish.com/maximum-salary-faq' }
export const MAX_TIERS = [
  { id: '0-6', label: '0 to 6 years', share: 0.25 },
  { id: '7-9', label: '7 to 9 years', share: 0.3 },
  { id: '10+', label: '10 or more years', share: 0.35 },
] as const
/** First-season maximum: a fixed share of the cap since the 2017 agreement. */
export const maxSalary = (season: string, share: number) => { const c = capFor(season); return c === null || Number(season.slice(0, 4)) < 2017 ? null : Math.round(c * share) }
/** Yearly pay when every raise is `raise` of the FIRST year's salary (8% with the player's own team, 5% with a new one). */
export const contractYears = (first: number, years: number, raise: number) => Array.from({ length: years }, (_, i) => Math.round(first * (1 + raise * i)))
export const sumOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

// ——— Rookie contracts ———
export const ROOKIE_SOURCE: Source = { label: 'Hoops Rumors: 2025 rookie scale salaries', url: 'https://www.hoopsrumors.com/2025/07/rookie-scale-salaries-for-2025-nba-first-round-picks.html' }
export const DRAFT_2026_SOURCE: Source = { label: 'Hoops Rumors via Yardbarker: 2026 draft pick signings', url: 'https://www.yardbarker.com/nba/articles/2026_nba_draft_pick_signings/s1_14822_44026934' }
/** 2025 first round at 120% of scale: [player, year 1, year 2, year 3 (team option), year 4 (team option), total]. */
export const ROOKIE_SCALE_2025: [string, number, number, number, number, number][] = [
  ['Cooper Flagg', 13825920, 14517480, 15208680, 19178145, 62730225], ['Dylan Harper', 12370320, 12989040, 13607760, 17172993, 56140113],
  ['VJ Edgecombe', 11108880, 11663880, 12219840, 15445878, 50438478], ['Kon Knueppel', 10015680, 10516560, 11017560, 13937213, 45487013],
  ['Ace Bailey', 9069840, 9523080, 9976560, 12640302, 41209782], ['Tre Johnson', 8237640, 8649600, 9061680, 11490210, 37439130],
  ['Jeremiah Fears', 7520040, 7896240, 8271960, 10505389, 34193629], ['Egor Demin', 6889200, 7233720, 7578240, 9639521, 31340681],
  ['Collin Murray-Boyles', 6332520, 6649560, 6966000, 8874684, 28822764], ['Khaman Maluach', 6016080, 6316680, 6617160, 8436879, 27386799],
  ['Cedric Coward', 5715120, 6001080, 6286920, 8342743, 26345863], ['Noa Essengue', 5429520, 5701200, 5972760, 8230463, 25333943],
  ['Derik Queen', 5157960, 5416080, 5673840, 8107917, 24355797], ['Carter Bryant', 4900320, 5145360, 5390640, 7983538, 23419858],
  ['Thomas Sorber', 4655040, 4887720, 5120400, 7849573, 22512733], ['Yang Hansen', 4422360, 4643520, 4864920, 7462787, 21393587],
  ['Joan Beringer', 4201080, 4411200, 4621200, 7098163, 20331643], ['Walter Clayton Jr.', 3991320, 4190520, 4390320, 6752312, 19324472],
  ['Nolan Traore', 3811560, 4002000, 4193040, 6457282, 18463882], ['Kasparas Jakucionis', 3658800, 3841680, 4024440, 6205686, 17730606],
  ['Will Riley', 3512520, 3688320, 3864000, 6155352, 17220192], ['Drake Powell', 3372240, 3540600, 3709320, 6101831, 16723991],
  ['Asa Newell', 3237480, 3399480, 3560880, 6042813, 16240653], ['Nique Clifford', 3108120, 3263400, 3418800, 5979481, 15769801],
  ['Jase Richardson', 2983320, 3132360, 3282000, 5910882, 15308562], ['Ben Saraf', 2884560, 3028560, 3172920, 5720775, 14806815],
  ['Danny Wolf', 2801280, 2941440, 3081840, 5559639, 14384199], ['Hugo Gonzalez', 2783880, 2923560, 3062640, 5528065, 14298145],
  ['Liam McNeeley', 2763960, 2902080, 3040320, 5487778, 14194138], ['Yanic Konan Niederhauser', 2743800, 2880960, 3018480, 5448356, 14091596],
]
/** 2026 first round in pick order. This season's salary comes from the contract list on file. */
export const FIRST_ROUND_2026 = ['AJ Dybantsa', 'Darryn Peterson', 'Cameron Boozer', 'Caleb Wilson', 'Keaton Wagler', 'Mikel Brown Jr.', 'Darius Acuff Jr.', 'Kingston Flemings', 'Morez Johnson Jr.', 'Brayden Burries', 'Yaxel Lendeborg', 'Aday Mara', 'Nate Ament', 'Hannes Steinbach', 'Dailyn Swain', 'Bennett Stirtz', 'Ebuka Okorie', 'Christian Anderson Jr.', 'Allen Graves', 'Jayden Quaintance', 'Karim Lopez', 'Labaron Philon Jr.', 'Zuby Ejiofor', 'Cameron Carr', 'Sergio de Larrea', 'Tarris Reed Jr.', 'Chris Cenac Jr.', 'Joshua Jefferson', 'Alex Karaban', 'Koa Peat']

// ——— Extensions ———
const T24: Source = { label: 'Hoops Rumors 2024/25 extension tracker', url: 'https://www.hoopsrumors.com/2024/07/2024-25-nba-contract-extension-tracker.html' }
const T25: Source = { label: 'Hoops Rumors 2025/26 extension tracker', url: 'https://www.hoopsrumors.com/2025/07/2025-26-nba-contract-extension-tracker.html' }
const T26: Source = { label: 'Hoops Rumors 2026/27 extension tracker, via Yardbarker', url: 'https://www.yardbarker.com/nba/articles/202627_nba_contract_extension_tracker/s1_14822_44064440' }
export const TRACKERS = [T26, T25, T24]

export type Extension = {
  name: string; team: string; kind: 'Rookie-scale extension' | 'Veteran extension'
  years: number; /** Season end-year of the first season covered. */ start: number
  /** Total printed by the source. */ reported: number
  /** True when the source calls the total a projection because the future cap was not set. */ projected: boolean
  /** Share of the cap for a maximum deal, when known. */ share: number | null
  note: string; source: Source
  /** Total used on the page, and how it was reached. */ total: number; basis: 'Reported' | 'Estimated' | 'Projected'
}
type Row = [string, string, 'R' | 'V', number, number, number, string, number?, 'p'?]
// name, team at signing, kind, years, start, reported total, note, max share, projected
const OPT = 'Player option on the last year', TEAM_OPT = 'Team option on the last year'
const rows24: Row[] = [
  ['Scottie Barnes', 'TOR', 'R', 5, 2026, 224238150, '', 0.25, 'p'], ['Cade Cunningham', 'DET', 'R', 5, 2026, 269085780, 'Award honors raised it from 25% to 30% of the cap', 0.3, 'p'],
  ['Evan Mobley', 'CLE', 'R', 5, 2026, 269085780, 'Award honors raised it from 25% to 30% of the cap', 0.3, 'p'], ['Franz Wagner', 'ORL', 'R', 5, 2026, 224238150, '', 0.25, 'p'],
  ['Alperen Şengün', 'HOU', 'R', 5, 2026, 185000000, OPT], ['Jalen Suggs', 'ORL', 'R', 5, 2026, 150500000, ''], ['Jalen Johnson', 'ATL', 'R', 5, 2026, 150000000, ''],
  ['Trey Murphy III', 'NOP', 'R', 4, 2026, 112000000, ''], ['Jalen Green', 'HOU', 'R', 3, 2026, 105333333, OPT], ['Corey Kispert', 'WAS', 'R', 4, 2026, 54050000, TEAM_OPT], ['Moses Moody', 'GSW', 'R', 3, 2026, 37500000, 'Includes $1.5M in incentives'],
  ['Jayson Tatum', 'BOS', 'V', 5, 2026, 313933410, OPT, 0.35, 'p'], ['Lauri Markkanen', 'UTA', 'V', 4, 2026, 195868144, ''], ['Jamal Murray', 'DEN', 'V', 4, 2026, 207845568, '', 0.3, 'p'],
  ['Joel Embiid', 'PHI', 'V', 3, 2027, 192907008, OPT, 0.35, 'p'], ['Bam Adebayo', 'MIA', 'V', 3, 2027, 165348864, OPT, 0.3, 'p'], ['Jalen Brunson', 'NYK', 'V', 4, 2026, 156549124, OPT],
  ['Donovan Mitchell', 'CLE', 'V', 3, 2026, 150316884, OPT, 0.3, 'p'], ['Brandon Ingram', 'TOR', 'V', 3, 2026, 120000000, OPT], ['Derrick White', 'BOS', 'V', 4, 2026, 118048000, `${OPT}. Includes $7.84M in incentives`],
  ['Jimmy Butler', 'GSW', 'V', 2, 2026, 110959223, 'Maximum deal'], ['Rudy Gobert', 'MIN', 'V', 3, 2026, 109500000, OPT], ['Aaron Gordon', 'DEN', 'V', 3, 2027, 103608840, `${OPT}. Includes $5.4M in incentives`],
  ['Jarrett Allen', 'CLE', 'V', 3, 2027, 90720000, ''], ['Alex Caruso', 'OKC', 'V', 4, 2026, 81096960, ''], ['Stephen Curry', 'GSW', 'V', 1, 2027, 62587158, ''], ['Wendell Carter Jr.', 'ORL', 'V', 3, 2027, 58650480, TEAM_OPT],
  ['Andrew Nembhard', 'IND', 'V', 3, 2026, 58650480, ''], ['Ivica Zubac', 'LAC', 'V', 3, 2026, 58650480, ''], ['Terance Mann', 'LAC', 'V', 3, 2026, 47000000, ''], ['Sam Hauser', 'BOS', 'V', 4, 2026, 45000000, ''],
  ['T.J. McConnell', 'IND', 'V', 4, 2026, 44800000, `${TEAM_OPT}. Third year partly guaranteed`], ['Steven Adams', 'HOU', 'V', 3, 2026, 39000000, ''], ['Jaylin Williams', 'OKC', 'V', 3, 2026, 24000000, TEAM_OPT],
]
const rows25: Row[] = [
  ['Paolo Banchero', 'ORL', 'R', 5, 2027, 239250000, OPT, 0.25, 'p'], ['Jalen Williams', 'OKC', 'R', 5, 2027, 239250000, '', 0.25, 'p'], ['Chet Holmgren', 'OKC', 'R', 5, 2027, 239250000, '', 0.25, 'p'],
  ['Keegan Murray', 'SAC', 'R', 5, 2027, 140000000, ''], ['Christian Braun', 'DEN', 'R', 5, 2027, 125000000, ''], ['Jabari Smith Jr.', 'HOU', 'R', 5, 2027, 122000000, ''], ['Dyson Daniels', 'ATL', 'R', 4, 2027, 100000000, ''],
  ['Shaedon Sharpe', 'POR', 'R', 4, 2027, 90000000, ''], ['Nikola Jović', 'MIA', 'R', 4, 2027, 62400000, ''],
  ['Shai Gilgeous-Alexander', 'OKC', 'V', 4, 2028, 284592000, OPT, undefined, 'p'], ["De'Aaron Fox", 'SAS', 'V', 4, 2027, 221760000, '', 0.3, 'p'], ['Jaren Jackson Jr.', 'MEM', 'V', 4, 2027, 205000000, OPT],
  ['Luka Dončić', 'LAL', 'V', 3, 2027, 160380000, OPT, 0.3, 'p'], ['Mikal Bridges', 'NYK', 'V', 4, 2027, 150000000, OPT], ['Devin Booker', 'PHX', 'V', 2, 2029, 145345200, OPT, undefined, 'p'], ['Kevin Durant', 'HOU', 'V', 2, 2027, 90000000, OPT],
  ['P.J. Washington', 'DAL', 'V', 4, 2027, 88762440, ''], ['Toumani Camara', 'POR', 'V', 4, 2027, 81000000, ''], ['Herbert Jones', 'NOP', 'V', 3, 2028, 67580892, OPT], ['Daniel Gafford', 'DAL', 'V', 3, 2027, 54380289, ''],
  ['Julian Champagnie', 'SAS', 'V', 3, 2027, 45000000, ''], ['A.J. Green', 'MIL', 'V', 4, 2027, 45000000, ''], ['Robert Williams', 'POR', 'V', 3, 2027, 43500000, 'Second year partly guaranteed, third not guaranteed'], ['Aaron Nesmith', 'IND', 'V', 2, 2028, 40389440, ''],
  ['Kristaps Porziņģis', 'GSW', 'V', 2, 2027, 40000000, `${OPT}. Both years partly guaranteed`], ['CJ McCollum', 'ATL', 'V', 1, 2027, 21000000, ''], ['Zach Collins', 'CHI', 'V', 2, 2027, 17000000, TEAM_OPT], ['Gui Santos', 'GSW', 'V', 3, 2027, 15000000, OPT],
]
const rows26: Row[] = [
  ['Victor Wembanyama', 'SAS', 'R', 5, 2028, 252300000, OPT, undefined, 'p'], ['Donovan Mitchell', 'CLE', 'V', 4, 2028, 272832000, OPT, undefined, 'p'], ['Neemias Queta', 'BOS', 'V', 4, 2028, 56000000, ''], ['Andrew Wiggins', 'MIA', 'V', 2, 2028, 33830356, OPT],
]
const label = (end: number) => `${end - 1}–${String(end).slice(-2)}`
const build = (rows: Row[], source: Source): Extension[] => rows.map(([name, team, k, years, start, reported, note, share, p]) => {
  const first = share ? maxSalary(label(start), share) : null
  return {
    name, team, kind: k === 'R' ? 'Rookie-scale extension' : 'Veteran extension', years, start, reported, projected: p === 'p', share: share ?? null, note, source,
    // Once the starting season's cap is set, a maximum deal can be worked out exactly.
    total: first !== null ? sumOf(contractYears(first, years, 0.08)) : reported, basis: first !== null ? 'Estimated' : p ? 'Projected' : 'Reported',
  }
})
export const EXTENSIONS: Extension[] = [...build(rows26, T26), ...build(rows25, T25), ...build(rows24, T24)]
export const seasonEndLabel = label

// ——— Career earnings ———
export const EARNINGS_SOURCE: Source = { label: 'Spotrac: NBA career earnings', url: 'https://www.spotrac.com/nba/rankings/earnings-career' }
export const CAREER_EARNINGS: [string, number][] = [
  ['LeBron James', 585312576], ['Kevin Durant', 545038092], ['Stephen Curry', 532728665], ['Paul George', 460935341], ['James Harden', 442317690], ['Kawhi Leonard', 426072011], ['Jimmy Butler', 423007091], ['Anthony Davis', 422910850],
  ['Chris Paul', 404526572], ['Damian Lillard', 398936493], ['Giannis Antetokounmpo', 396463108], ['Kyrie Irving', 387252954], ['Joel Embiid', 379116102], ['Bradley Beal', 368674302], ['Nikola Jokić', 363798373],
]
