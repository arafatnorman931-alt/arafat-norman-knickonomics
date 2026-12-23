// Franchise-level finance for all 30 NBA teams.
//
// Revenue, operating income and value come from Forbes' annual NBA valuations:
//   • 2026 list (Oct 16, 2026) → 2025–26 season figures
//   • 2025 list (Oct 2025)     → 2024–25 season figures
// Forbes definitions: revenue is net of revenue sharing and arena debt service; operating income is
// earnings before interest, taxes, depreciation and amortization (EBITDA); value is enterprise value
// (equity plus net debt). These are Forbes ESTIMATES, not audited statements — NBA teams are private
// and do not publish financial statements. They are labelled "Reported" because they are published
// by a credible source, and always captioned as Forbes estimates.
//
// To add a new Forbes year: add a key to FORBES_LISTS and a matching entry to each team's `forbes`.

import type { Source } from '@/lib/data-labels'

export type ForbesYear = {
  /** Franchise (enterprise) value in USD. */
  value: number
  /** Season revenue in USD. */
  revenue: number
  /** Season operating income (EBITDA) in USD. Negative = operating loss. */
  operatingIncome: number
}

export const FORBES_LISTS: Record<'2025–26' | '2024–25', { list: string; source: Source }> = {
  '2025–26': {
    list: 'Forbes NBA team values, October 16, 2026',
    source: {
      label: 'Forbes — Most Valuable NBA Teams 2026',
      url: 'https://www.forbes.com/sites/justinteitelbaum/2026/10/16/the-most-valuable-nba-teams-2026/',
    },
  },
  '2024–25': {
    list: 'Forbes NBA team values, October 2025',
    source: {
      label: 'Forbes — The Most Valuable NBA Teams 2025',
      url: 'https://www.forbes.com.au/news/sport/ranked-the-richest-nba-teams-of-2025/',
    },
  },
}

export type ForbesSeason = keyof typeof FORBES_LISTS
export const FORBES_SEASONS: ForbesSeason[] = ['2024–25', '2025–26']

export type Acquisition = {
  year: number
  buyer: string
  /** Price or valuation in USD; null when no reliable figure was found. */
  price: number | null
  /** What the price represents (whole franchise, a controlling stake, a valuation). */
  basis: string
  source: Source | null
}

export type Franchise = {
  abbr: string
  name: string
  /** Controlling owner(s) as listed by Forbes (2025 list), updated for 2025 sales. */
  owners: string
  arena: string
  forbes: Partial<Record<ForbesSeason, ForbesYear>>
  /** Ownership transactions with a sourced price. Empty when none could be verified. */
  acquisitions: Acquisition[]
  /** Who owns the arena, where sourced. */
  arenaOwner?: { text: string; source: Source }
}

const M = 1_000_000
const B = 1_000_000_000
const f = (value: number, revenue: number, operatingIncome: number): ForbesYear => ({
  value,
  revenue: revenue * M,
  operatingIncome: operatingIncome * M,
})

export const FRANCHISES: Franchise[] = [
  {
    abbr: 'GSW', name: 'Golden State Warriors', owners: 'Joe Lacob, Peter Guber', arena: 'Chase Center',
    forbes: { '2025–26': f(13.5 * B, 942, 364), '2024–25': f(11 * B, 880, 409) },
    acquisitions: [
      { year: 2010, buyer: 'Joe Lacob & Peter Guber', price: 450 * M, basis: 'Purchase price, whole franchise (then an NBA record)', source: { label: 'CBS News San Francisco', url: 'https://www.cbsnews.com/sanfrancisco/news/warriors-sold/' } },
    ],
  },
  {
    abbr: 'NYK', name: 'New York Knicks', owners: 'Madison Square Garden Sports (Dolan family)', arena: 'Madison Square Garden',
    forbes: { '2025–26': f(12.6 * B, 640, 140), '2024–25': f(9.75 * B, 532, 98) },
    acquisitions: [{ year: 1997, buyer: 'Cablevision (Dolan family)', price: 300 * M, basis: 'Reported price', source: { label: 'ClutchPoints: NBA team owners', url: 'https://clutchpoints.com/nba/golden-state-warriors/ranking-nba-team-owners-from-worst-to-first-2' } }],
  },
  {
    abbr: 'LAL', name: 'Los Angeles Lakers', owners: 'Mark Walter (controlling), Jerry Buss Family Trusts, Todd Boehly', arena: 'Crypto.com Arena',
    forbes: { '2025–26': f(12.5 * B, 626, 248), '2024–25': f(10 * B, 551, 170) },
    acquisitions: [
      { year: 2025, buyer: 'Mark Walter', price: 10 * B, basis: 'Franchise valuation in the 2025 controlling-stake sale', source: { label: 'The Japan Times (AFP)', url: 'https://www.japantimes.co.jp/sports/2025/08/14/basketball/nba/boston-celtics-sale-approved' } },
    ],
  },
  { abbr: 'LAC', name: 'Los Angeles Clippers', owners: 'Steve Ballmer', arena: 'Intuit Dome', forbes: { '2025–26': f(7.8 * B, 602, 119), '2024–25': f(7.5 * B, 569, 154) }, acquisitions: [{ year: 2014, buyer: 'Steve Ballmer', price: 2 * B, basis: 'Reported purchase price', source: { label: 'Bleacher Report: most expensive NBA team sales', url: 'https://bleacherreport.com/articles/25173805-8-most-expensive-nba-teams-ever-sold' } }] },
  {
    abbr: 'BOS', name: 'Boston Celtics', owners: 'Bill Chisholm (controlling), Grousbeck family', arena: 'TD Garden',
    forbes: { '2025–26': f(7 * B, 511, 209), '2024–25': f(6.7 * B, 458, 116) },
    acquisitions: [
      { year: 2002, buyer: 'Wyc Grousbeck group', price: 360 * M, basis: 'Purchase price, whole franchise', source: { label: 'CBS News / AP', url: 'https://www.cbsnews.com/amp/boston/news/nba-approves-sale-boston-celtics-bill-chisholm' } },
      { year: 2025, buyer: 'Bill Chisholm group', price: 6.1 * B, basis: 'Franchise valuation for an initial 51%+ controlling stake', source: { label: 'PBS NewsHour / AP', url: 'https://www.pbs.org/newshour/nation/private-equity-mogul-bill-chisholm-officially-buys-the-boston-celtics-for-a-record-6-1-billion' } },
    ],
  },
  {
    abbr: 'CHI', name: 'Chicago Bulls', owners: 'Jerry Reinsdorf', arena: 'United Center',
    forbes: { '2025–26': f(6.7 * B, 482, 177), '2024–25': f(6 * B, 434, 160) },
    acquisitions: [
      { year: 1985, buyer: 'Jerry Reinsdorf group', price: 16 * M, basis: 'Implied whole-franchise value; the group paid $9.2M for a controlling stake', source: { label: 'Deseret News / AP (1997)', url: 'https://www.deseret.com/1997/6/10/19316906/bulls-owners-never-thought-they-d-have-such-success' } },
    ],
  },
  { abbr: 'HOU', name: 'Houston Rockets', owners: 'Tilman Fertitta', arena: 'Toyota Center', forbes: { '2025–26': f(6.6 * B, 523, 178), '2024–25': f(5.9 * B, 467, 191) }, acquisitions: [{ year: 2017, buyer: 'Tilman Fertitta', price: 2.2 * B, basis: 'Reported purchase price', source: { label: 'Bleacher Report: most expensive NBA team sales', url: 'https://bleacherreport.com/articles/25173805-8-most-expensive-nba-teams-ever-sold' } }] },
  { abbr: 'BKN', name: 'Brooklyn Nets', owners: 'Joseph Tsai', arena: 'Barclays Center', forbes: { '2025–26': f(6.5 * B, 467, 119), '2024–25': f(5.6 * B, 402, 50) }, acquisitions: [{ year: 2019, buyer: 'Joseph Tsai', price: 2.35 * B, basis: 'Reported price for the whole team; he already held 49%', source: { label: 'NBC Sports Bay Area: most expensive U.S. sports franchise sales', url: 'https://www.nbcsportsbayarea.com/news/sports/here-are-the-most-expensive-u-s-sports-franchise-sales-2/1642358/' } }] },
  { abbr: 'PHI', name: 'Philadelphia 76ers', owners: 'Josh Harris, David Blitzer', arena: 'Xfinity Mobile Arena', forbes: { '2025–26': f(6.4 * B, 529, 224), '2024–25': f(5.45 * B, 472, 204) }, acquisitions: [] },
  {
    abbr: 'MIA', name: 'Miami Heat', owners: 'Micky Arison', arena: 'Kaseya Center',
    forbes: { '2025–26': f(6.1 * B, 414, 97), '2024–25': f(5.7 * B, 417, 110) },
    acquisitions: [
      { year: 1988, buyer: 'Arison family', price: 33 * M, basis: 'Reported purchase price of the 1988 expansion franchise', source: { label: 'CBS News Miami', url: 'https://www.cbsnews.com/amp/miami/news/miami-heat-among-11-nba-teams-with-estimated-worth-of-over-1-billion' } },
    ],
  },
  { abbr: 'PHX', name: 'Phoenix Suns', owners: 'Mat Ishbia, Justin Ishbia', arena: 'Mortgage Matchup Center', forbes: { '2025–26': f(6 * B, 545, 231), '2024–25': f(5.425 * B, 455, -33) }, acquisitions: [{ year: 2023, buyer: 'Mat Ishbia', price: 4 * B, basis: 'Reported price, a valuation of the whole business', source: { label: 'Sports Illustrated: highest sale prices', url: 'https://www.si.com/more-sports/2022/12/22/highest-sale-prices-north-american-sports-franchises' } }] },
  {
    abbr: 'TOR', name: 'Toronto Raptors', owners: 'Rogers Communications, Larry Tanenbaum', arena: 'Scotiabank Arena',
    forbes: { '2025–26': f(5.9 * B, 423, 139), '2024–25': f(5.4 * B, 380, 136) },
    acquisitions: [
      { year: 1998, buyer: 'Maple Leaf Sports & Entertainment', price: 350 * M, basis: 'Most recent sale price as listed by Marquette University’s National Sports Law Institute (currency not stated)', source: { label: 'Marquette University Law School — franchise sales', url: 'https://law.marquette.edu/assets/sports-law/pdf/sports-facility-reports/franchisesales.2.1.pdf' } },
    ],
  },
  {
    abbr: 'DAL', name: 'Dallas Mavericks', owners: 'Dumont family (controlling), Mark Cuban', arena: 'American Airlines Center',
    forbes: { '2025–26': f(5.8 * B, 407, 44), '2024–25': f(5.1 * B, 407, 87) },
    acquisitions: [
      { year: 2000, buyer: 'Mark Cuban', price: 285 * M, basis: 'Purchase price, whole franchise', source: { label: 'Sports Illustrated', url: 'https://www.si.com/nba/2023/12/28/mark-cuban-majority-sale-mavericks-final-approval' } },
      { year: 2023, buyer: 'Adelson & Dumont families', price: 3.5 * B, basis: 'Approximate franchise valuation for a majority stake', source: { label: 'NBC News', url: 'https://www.nbcnews.com/news/amp/rcna131499' } },
    ],
  },
  { abbr: 'ATL', name: 'Atlanta Hawks', owners: 'Tony Ressler', arena: 'State Farm Arena', forbes: { '2025–26': f(5.7 * B, 528, 226), '2024–25': f(5 * B, 477, 203) }, acquisitions: [{ year: 2015, buyer: 'Tony Ressler group', price: 730 * M, basis: 'Reported purchase price; some reports say $850M', source: { label: 'The SportsRush: NBA team owners', url: 'https://thesportsrush.com/nba-news-list-of-all-nba-team-owners-showcasing-the-owners-of-the-30-franchises-and-how-much-they-bought-them-for/' } }] },
  {
    abbr: 'SAS', name: 'San Antonio Spurs', owners: 'Peter J. Holt, Sixth Street', arena: 'Frost Bank Center',
    forbes: { '2025–26': f(5.6 * B, 474, 171), '2024–25': f(4.4 * B, 401, 151) },
    acquisitions: [
      { year: 1996, buyer: 'Holt family', price: 76 * M, basis: 'Approximate valuation when the Holts took control (Sportico, via Bleacher Report)', source: { label: 'Bleacher Report', url: 'https://bleacherreport.com/articles/2889595-report-spurs-selling-minority-ownership-stake-100-committed-to-san-antonio' } },
    ],
  },
  {
    abbr: 'CLE', name: 'Cleveland Cavaliers', owners: 'Dan Gilbert', arena: 'Rocket Arena',
    forbes: { '2025–26': f(5.5 * B, 512, 48), '2024–25': f(4.8 * B, 440, 127) },
    acquisitions: [
      { year: 2005, buyer: 'Dan Gilbert', price: 375 * M, basis: 'Reported purchase price', source: { label: 'NBA.com / AP', url: 'https://www.nba.com/news/cavs-gilbert-acquires-minority-share-of-former-owner-gund' } },
    ],
  },
  { abbr: 'WAS', name: 'Washington Wizards', owners: 'Ted Leonsis', arena: 'Capital One Arena', forbes: { '2025–26': f(5.2 * B, 447, 167), '2024–25': f(4.7 * B, 389, 135) }, acquisitions: [{ year: 2010, buyer: 'Ted Leonsis', price: 551 * M, basis: 'Reported price', source: { label: 'Fadeaway World: last sale of every NBA team', url: 'https://fadeawayworld.net/nba-media/how-much-every-nba-team-was-last-sold-for-from-10-billion-to-just-11-million' } }] },
  {
    abbr: 'DEN', name: 'Denver Nuggets', owners: 'E. Stanley Kroenke', arena: 'Ball Arena',
    arenaOwner: { text: 'Kroenke Sports & Entertainment (same ownership as the team)', source: { label: 'Wikipedia — Stan Kroenke', url: 'https://en.wikipedia.org/wiki/Stan_Kroenke' } },
    forbes: { '2025–26': f(5.15 * B, 408, 124), '2024–25': f(4.6 * B, 364, 67) },
    acquisitions: [
      { year: 2000, buyer: 'Stan Kroenke', price: 450 * M, basis: 'Package price for the Nuggets, NHL Avalanche and Pepsi Center (now Ball Arena) together', source: { label: 'CBS News / AP', url: 'https://www.cbsnews.com/news/wal-mart-heir-buys-avs-nugs' } },
    ],
  },
  {
    abbr: 'OKC', name: 'Oklahoma City Thunder', owners: 'Clay Bennett, George Kaiser, Aubrey McClendon estate', arena: 'Paycom Center',
    forbes: { '2025–26': f(4.9 * B, 392, 112), '2024–25': f(4.35 * B, 357, 114) },
    acquisitions: [
      { year: 2006, buyer: 'Clay Bennett group', price: 350 * M, basis: 'Purchase price for the Seattle SuperSonics and WNBA Storm together', source: { label: 'Al Jazeera', url: 'https://www.aljazeera.com/news/2006/10/25/sold-supersonics-to-stay-in-seattle' } },
    ],
  },
  { abbr: 'UTA', name: 'Utah Jazz', owners: 'Ryan and Ashley Smith', arena: 'Delta Center', forbes: { '2025–26': f(4.75 * B, 394, 141), '2024–25': f(4.1 * B, 340, 103) }, acquisitions: [{ year: 2020, buyer: 'Ryan Smith', price: 1.66 * B, basis: 'Reported purchase price', source: { label: 'Sportskeeda: most expensive team purchases', url: 'https://www.sportskeeda.com/basketball/5-most-expensive-team-purchases-nba-history' } }] },
  { abbr: 'SAC', name: 'Sacramento Kings', owners: 'Vivek Ranadivé', arena: 'Golden 1 Center', forbes: { '2025–26': f(4.7 * B, 413, 102), '2024–25': f(4.45 * B, 354, 76) }, acquisitions: [{ year: 2013, buyer: 'Vivek Ranadivé group', price: 534 * M, basis: 'Reported price, a valuation of the whole team', source: { label: 'ClutchPoints: NBA team owners', url: 'https://clutchpoints.com/nba/golden-state-warriors/ranking-nba-team-owners-from-worst-to-first-2' } }] },
  {
    abbr: 'MIL', name: 'Milwaukee Bucks', owners: 'Wes Edens, Jimmy and Dee Haslam', arena: 'Fiserv Forum',
    forbes: { '2025–26': f(4.6 * B, 385, 55), '2024–25': f(4.3 * B, 355, 26) },
    acquisitions: [
      { year: 2014, buyer: 'Wes Edens & Marc Lasry', price: 550 * M, basis: 'Reported purchase price (about $550M)', source: { label: 'ABC7 / ESPN', url: 'https://abc7.com/post/bucks-announce-sale-of-team/28835/' } },
    ],
  },
  { abbr: 'IND', name: 'Indiana Pacers', owners: 'Herb Simon, Stephen Simon, Steven Rales', arena: 'Gainbridge Fieldhouse', forbes: { '2025–26': f(4.55 * B, 369, 85), '2024–25': f(4.2 * B, 342, 89) }, acquisitions: [] },
  { abbr: 'ORL', name: 'Orlando Magic', owners: 'DeVos family', arena: 'Kia Center', forbes: { '2025–26': f(4.5 * B, 365, 86), '2024–25': f(3.9 * B, 318, 94) }, acquisitions: [] },
  { abbr: 'CHA', name: 'Charlotte Hornets', owners: 'Rick Schnall, Gabe Plotkin, Chris Shumway', arena: 'Spectrum Center', forbes: { '2025–26': f(4.4 * B, 367, 90), '2024–25': f(3.8 * B, 328, 82) }, acquisitions: [{ year: 2023, buyer: 'Gabe Plotkin and Rick Schnall group', price: 3 * B, basis: 'Reported price, a valuation of the whole team', source: { label: 'Bleacher Report: most expensive NBA team sales', url: 'https://bleacherreport.com/articles/25173805-8-most-expensive-nba-teams-ever-sold' } }] },
  { abbr: 'POR', name: 'Portland Trail Blazers', owners: 'Paul G. Allen Trust', arena: 'Moda Center', forbes: { '2025–26': f(4.3 * B, 412, 122), '2024–25': f(4.25 * B, 361, 111) }, acquisitions: [] },
  {
    abbr: 'DET', name: 'Detroit Pistons', owners: 'Tom Gores', arena: 'Little Caesars Arena',
    forbes: { '2025–26': f(4.2 * B, 362, 104), '2024–25': f(3.65 * B, 321, 106) },
    acquisitions: [
      { year: 2011, buyer: 'Tom Gores (Platinum Equity)', price: 325 * M, basis: 'Reported purchase price', source: { label: 'Fortune', url: 'https://fortune.com/2014/04/16/sorry-milwaukee-bucks-fans-private-equity-owners-arent-much-help/' } },
    ],
  },
  { abbr: 'MIN', name: 'Minnesota Timberwolves', owners: 'Marc Lore, Alex Rodriguez', arena: 'Target Center', forbes: { '2025–26': f(4.1 * B, 358, 71), '2024–25': f(3.6 * B, 320, -41) }, acquisitions: [{ year: 2021, buyer: 'Marc Lore and Alex Rodriguez', price: 1.5 * B, basis: 'Reported price agreed in 2021; the sale closed in stages', source: { label: 'Fadeaway World: last sale of every NBA team', url: 'https://fadeawayworld.net/nba-media/how-much-every-nba-team-was-last-sold-for-from-10-billion-to-just-11-million' } }] },
  { abbr: 'NOP', name: 'New Orleans Pelicans', owners: 'Gayle Benson', arena: 'Smoothie King Center', forbes: { '2025–26': f(4.1 * B, 348, 87), '2024–25': f(3.55 * B, 302, 78) }, acquisitions: [] },
  { abbr: 'MEM', name: 'Memphis Grizzlies', owners: 'Robert Pera', arena: 'FedExForum', forbes: { '2025–26': f(4 * B, 332, 59), '2024–25': f(3.5 * B, 306, 28) }, acquisitions: [] },
]

export function franchise(abbr: string): Franchise | null {
  return FRANCHISES.find((t) => t.abbr === abbr) ?? null
}

/** League totals and averages across all teams that have a figure for `season`. */
export function leagueStats(season: ForbesSeason) {
  const rows = FRANCHISES.map((t) => t.forbes[season]).filter((x): x is ForbesYear => !!x)
  const sum = (k: keyof ForbesYear) => rows.reduce((s, r) => s + r[k], 0)
  return {
    teams: rows.length,
    totalRevenue: sum('revenue'),
    totalOperatingIncome: sum('operatingIncome'),
    avgRevenue: sum('revenue') / rows.length,
    avgOperatingIncome: sum('operatingIncome') / rows.length,
    avgValue: sum('value') / rows.length,
  }
}
