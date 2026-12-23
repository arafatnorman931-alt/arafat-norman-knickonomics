// Every salary the site holds, one record per player and season. Used by the Players page and Analytic Breakers.
import { championSeasons } from '@/lib/champions'
import { LEAGUE, LEAGUE_ROWS, LEAGUE_SEASON } from '@/lib/league/store'
import { franchiseAbbr } from '@/lib/media'
import { REVIEWED_CURRENT_CONTRACTS } from '@/lib/reviewed-facts'
import { seasonForEndYear } from '@/lib/salary-cap'
import { TWO_WAY, TWO_WAY_PAY } from '@/lib/salary/two-way'

// One salary record = one player-season. `verified` is true only when the amount links to a
// published salary source. Unverified rows are listed (labelled) but never added into totals.
export type SalaryRecord = {
  name: string
  /** Basketball-Reference id when known (used for headshots). */
  bref?: string
  /** NBA player ID, when the record comes from the open salary files. */
  nba?: string
  /** Franchise code. */
  abbr?: string
  year: number
  season: string
  team: string
  salary: number | null
  source: string
  verified: boolean
  note?: string
  corroboration?: string
}

const season = (endYear: number) => seasonForEndYear(endYear)

const championshipRecords: SalaryRecord[] = championSeasons.flatMap((s) =>
  s.players.map((p) => ({
    name: p.name,
    bref: p.id,
    year: s.endYear,
    season: s.season,
    team: s.team,
    salary: p.salary,
    source: p.salarySource?.url ?? s.salarySource.url,
    verified: p.salary !== null,
    note: p.salaryNote,
  })),
)

// Previously unverified examples, individually checked against published salary histories.
const reviewedHistories: SalaryRecord[] = [
  { name: 'Allen Iverson', bref: 'iversal01', start: 2000, salaries: [9000000, 10130000, 11250000, 12375000, 13500000, 14625000, 16453125, 17184375], team: 'Philadelphia 76ers', source: 'https://fanspo.com/nba/players/allen-iverson/947/contract', corroboration: 'https://www.abc.net.au/news/2003-09-24/iverson-to-get-us77m-extension-report/1483264' },
  { name: 'James Harden', bref: 'hardeja01', start: 2014, salaries: [13701250, 14728844, 15756438, 26540100, 28299399, 30421854, 38199000], team: 'Houston Rockets', source: 'https://www.salaryswish.com/players/james-harden', corroboration: 'https://salarysport.com/basketball/player/james-harden/' },
].flatMap(p=>p.salaries.map((salary,i)=>({
  name:p.name,bref:p.bref,year:p.start+i,season:season(p.start+i),
  team:p.bref==='iversal01'&&i===7?'Philadelphia 76ers / Denver Nuggets':p.team,
  salary,source:p.source,corroboration:p.corroboration,verified:true,
  note:p.bref==='hardeja01'&&i===6?'Scheduled contract salary before 2019–20 pay adjustments; not actual cash received.':'Reported full-season contract salary; not take-home earnings.',
})))
const reviewedCurrent: SalaryRecord[] = REVIEWED_CURRENT_CONTRACTS.map(c=>({
  name:c.name,bref:c.playerId,year:2027,season:c.season,team:c.teamName,
  salary:c.amount,source:c.source,corroboration:c.corroboration,verified:true,note:c.note,
}))

// Every current-season player with a listed contract. Individually checked records above take priority.
const leagueCurrent: SalaryRecord[] = LEAGUE_ROWS.filter((r) => r.salary !== null).map((r) => ({
  name: r.name, bref: r.id, year: Number(LEAGUE_SEASON.slice(0, 4)) + 1, season: LEAGUE_SEASON, team: franchiseAbbr(r.team) ?? r.team,
  salary: r.salary, source: LEAGUE.salaries.source.url, verified: true, note: `Listed season salary as of ${LEAGUE.salaries.asOf}; not cash received.`,
}))

// Two-way players: a flat amount set by the league, not counted against the cap.
const twoWay: SalaryRecord[] = TWO_WAY.map((r) => ({ name: r.name, bref: r.bref, year: Number(LEAGUE_SEASON.slice(0, 4)) + 1, season: LEAGUE_SEASON, team: r.team, salary: TWO_WAY_PAY.amount, source: TWO_WAY_PAY.source.url, verified: true, note: `Two-way contract, full-season amount, as of ${TWO_WAY_PAY.asOf}. A player who signed later earns less.` }))

const sourced: SalaryRecord[] = [
  { name: 'Chris Paul', bref: 'paulch01', start: 2014, salaries: [18668431, 20068563, 21468696, 22868827, 24599495, 35654150, 38506482, 41358814, 30800000], teams: ['Los Angeles Clippers', 'Los Angeles Clippers', 'Los Angeles Clippers', 'Los Angeles Clippers', 'Houston Rockets', 'Houston Rockets', 'Oklahoma City Thunder', 'Phoenix Suns', 'Phoenix Suns'], source: 'https://www.basketball-reference.com/players/p/paulch01.html' },
  { name: 'Damian Lillard', bref: 'lillada01', start: 2013, salaries: [3065040, 3202920, 3340920, 4236287, 24328425, 26153057, 27977689, 29802321, 31626953, 39344900], teams: ['Portland Trail Blazers'], source: 'https://www.basketball-reference.com/players/l/lillada01.html' },
  { name: 'Joel Embiid', bref: 'embiijo01', start: 2015, salaries: [4427640, 4626960, 4826160, 6100266, 25467250, 25785591, 29542010, 31579390, 33616770, 47607350, 51415938, 55224526], teams: ['Philadelphia 76ers'], source: 'https://salarysport.com/basketball/player/joel-embiid/' },
  { name: 'John Stockton', bref: 'stockjo01', start: 1985, salaries: [null, 150000, null, 278000, 300000, 1050000, 2000000, 2100000, 2200000, 2400000, 2600000, 2800000, 6000000, 5000000, 4000000, 11000000, 11000000, 7000000, 7875000], teams: ['Utah Jazz'], source: 'https://fanspo.com/nba/players/john-stockton/304/contract' },
  { name: 'Karl Malone', bref: 'malonka01', start: 1986, salaries: [225000, null, 835000, 1350000, 1800000, 2260000, 2556000, 2854000, 3081000, 3378800, 3676000, 4657000, 5118578, 6142000, 14000000, 15750000, 17500000, 19250000], teams: ['Utah Jazz'], source: 'https://www.basketball-reference.com/players/m/malonka01.html' },
].flatMap((p) =>
  p.salaries.map((salary, i) => ({
    name: p.name,
    bref: p.bref,
    year: p.start + i,
    season: season(p.start + i),
    team: p.teams[i] || p.teams[0],
    salary,
    source: p.name === 'Karl Malone' && p.start + i === 1997 ? 'https://groups.google.com/g/rec.sport.basketball.pro/c/7Jd9ggQPG7A' : p.name === 'Karl Malone' && p.start + i >= 1994 && p.start + i <= 2002 ? 'https://fanspo.com/nba/players/karl-malone/252/contract' : p.source,
    verified: salary !== null,
  })),
)

const featured = [
  ['Charles Barkley', 1985, 2000, 'barklch01'], ['Patrick Ewing', 1986, 2000, 'ewingpa01'], ['Reggie Miller', 1988, 2005, 'millere01'],
  ['Carmelo Anthony', 2004, 2017, 'anthoca01'], ['Russell Westbrook', 2009, 2019, 'westbru01'], ['Steve Nash', 1997, 2012, 'nashst01'],
  ['Tracy McGrady', 1998, 2009, 'mcgratr01'], ['Derrick Rose', 2009, 2016, 'rosede01'], ['Vince Carter', 1999, 2010, 'cartevi01'],
  ['Dwight Howard', 2005, 2012, 'howardw01'], ['Jimmy Butler', 2020, 2024, 'butleji01'], ['Paul George', 2011, 2024, 'georgpa01'],
] as const
// Reported salaries, looked up player by player on 23 Dec 2026. A zero marks a season with no figure, or with
// sources that disagree: Steve Nash's published histories differ by millions, so only one season is used.
const from = (start: number, ...pay: number[]) => Object.fromEntries(pay.map((p, i) => [start + i, p]).filter(([, p]) => p)) as Record<number, number>
const swish = (slug: string) => `https://www.salaryswish.com/players/${slug}`
const fanspo = (path: string) => `https://fanspo.com/nba/players/${path}`
const checked: Record<string, { source: string; pay: Record<number, number> }> = {
  'Patrick Ewing': { source: fanspo('patrick-ewing/121/contract'), pay: from(1986, 1250000, 1500000, 2750000, 3250000, 3750000, 4250000, 3139000, 3300000, 3825000, 4486700, 18724000, 3000000, 20500000, 18500000, 15000000) },
  'Reggie Miller': { source: fanspo('reggie-miller/397/contract'), pay: from(1988, 254000, 404000, 0, 654000, 3211000, 3211000, 3011000, 3210500, 3211000, 11250000, 9031850, 6781000, 9031850, 10670000, 12045075, 12046473, 5000000, 5500000) },
  'Carmelo Anthony': { source: swish('carmelo-anthony'), pay: from(2004, 3229200, 3471360, 3713640, 4694041, 13041250, 14410581, 15779912, 17149243, 18518574, 19444504, 21388953, 22458401, 22875000, 24559380) },
  'Russell Westbrook': { source: swish('russell-westbrook'), pay: from(2009, 3493680, 3755640, 4017720, 5082416, 13668750, 14693906, 15719062, 16744218, 26540100, 28530608, 35654150) },
  'Dwight Howard': { source: swish('dwight-howard'), pay: from(2005, 4179720, 4493160, 4806720, 6061274, 13758000, 15202590, 16647180, 18091770) },
  'Derrick Rose': { source: swish('derrick-rose'), pay: from(2009, 4822800, 5184480, 5546160, 6993708, 16402500, 17632688, 18862876, 20093064) },
  'Vince Carter': { source: swish('vince-carter'), pay: from(1999, 1760000, 2267280, 2425440, 3073032, 10067750, 11326219, 12584688, 13843156, 15101625, 13320000, 14724125, 16123250) },
  'Tracy McGrady': { source: fanspo('tracy-mcgrady/1503/contract'), pay: from(1998, 1359360, 1563000, 1767120, 9660000, 10865250, 12072500, 13279750, 14487000, 15694250, 16901500, 19014187, 20370437) },
  'Paul George': { source: fanspo('paul-george/202331/earnings'), pay: from(2011, 2238360, 2406240, 2574120, 3282003, 15925680, 17120106, 18314532, 19508958, 30560700, 33005556, 35450412, 39344970, 42492492, 45640084) },
  'Jimmy Butler': { source: 'https://clutchpoints.com/nba/players/96180816/jimmy-butler/contract', pay: from(2020, 32742000, 34379100, 36016200, 37653300, 45183960) },
  'Charles Barkley': { source: 'https://fadeawayworld.net/nba/charles-barkleys-contract-breakdown-from-307000-as-a-rookie-to-9000000-in-his-last-season-with-the-rockets', pay: from(1985, 307000, 437500, 600000, 822500, 0, 0, 2900000, 3200000, 0, 0, 0, 0, 0, 0, 1000000, 9000000) },
  'Steve Nash': { source: 'https://www.basketball-reference.com/players/n/nashst01.html', pay: { 2010: 13125000 } },
}
/** Who he played for, by season end year. */
const clubs: Record<string, [number, string][]> = {
  barklch01: [[1985, 'Philadelphia 76ers'], [1993, 'Phoenix Suns'], [1997, 'Houston Rockets']], ewingpa01: [[1986, 'New York Knicks']], millere01: [[1988, 'Indiana Pacers']],
  anthoca01: [[2004, 'Denver Nuggets'], [2011, 'Denver Nuggets / New York Knicks'], [2012, 'New York Knicks']], westbru01: [[2009, 'Oklahoma City Thunder']],
  nashst01: [[1997, 'Phoenix Suns'], [1999, 'Dallas Mavericks'], [2005, 'Phoenix Suns']], mcgratr01: [[1998, 'Toronto Raptors'], [2001, 'Orlando Magic'], [2005, 'Houston Rockets']],
  rosede01: [[2009, 'Chicago Bulls']], cartevi01: [[1999, 'Toronto Raptors'], [2005, 'Toronto Raptors / New Jersey Nets'], [2006, 'New Jersey Nets'], [2010, 'Orlando Magic']],
  howardw01: [[2005, 'Orlando Magic']], butleji01: [[2020, 'Miami Heat']], georgpa01: [[2011, 'Indiana Pacers'], [2018, 'Oklahoma City Thunder'], [2020, 'Los Angeles Clippers']],
}
const clubOf = (slug: string, year: number) => clubs[slug].findLast(([y]) => y <= year)![1]
const featuredRecords: SalaryRecord[] = featured.flatMap(([name, start, end, slug]) =>
  Array.from({ length: end - start + 1 }, (_, i) => {
    const year = start + i
    const salary = checked[name]?.pay[year] ?? null
    return {
      name,
      bref: slug,
      year,
      season: season(year),
      team: clubOf(slug, year),
      salary,
      source: salary !== null ? checked[name].source : `https://www.basketball-reference.com/players/${slug[0]}/${slug}.html`,
      verified: salary !== null,
      note: salary !== null ? 'Reported full-season contract salary.' : undefined,
    }
  }),
)

// Verified records win over unverified ones for the same player-season.
const key = (r: SalaryRecord) => `${r.name}|${r.year}`
const merged = new Map<string, SalaryRecord>()
for (const r of [...featuredRecords, ...reviewedHistories, ...championshipRecords, ...sourced, ...reviewedCurrent, ...leagueCurrent, ...twoWay]) {
  const prev = merged.get(key(r))
  if (!prev || (r.verified && !prev.verified) || (prev.salary === null && r.salary !== null && r.verified === prev.verified)) merged.set(key(r), r)
}
export const records = [...merged.values()]
export const names = [...new Set(records.map((p) => p.name))].sort()
