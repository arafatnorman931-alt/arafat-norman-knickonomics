// Every salary the site holds, one record per player and season. Used by the Players page and Analytic Breakers.
import { championSeasons } from '@/lib/champions'
import { LEAGUE, LEAGUE_ROWS, LEAGUE_SEASON } from '@/lib/league/store'
import { franchiseAbbr } from '@/lib/media'
import { REVIEWED_CURRENT_CONTRACTS } from '@/lib/reviewed-facts'
import { seasonForEndYear } from '@/lib/salary-cap'

// One salary record = one player-season. `verified` is true only when the amount links to a
// published salary source. Unverified rows are listed (labelled) but never added into totals.
export type SalaryRecord = {
  name: string
  /** Basketball-Reference id when known (used for headshots). */
  bref?: string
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
// Individually checked historical figures; other years stay unavailable.
const checkedFigures: Record<string, Record<number, number>> = { 'Patrick Ewing': { 1996: 18724000, 1998: 20500000, 1999: 18500000 }, 'Reggie Miller': { 1997: 11250000 } }
const featuredRecords: SalaryRecord[] = featured.flatMap(([name, start, end, slug]) =>
  Array.from({ length: end - start + 1 }, (_, i) => {
    const year = start + i
    const salary = checkedFigures[name]?.[year] ?? null
    return {
      name,
      bref: slug,
      year,
      season: season(year),
      team: name==='Patrick Ewing'?'New York Knicks':name==='Reggie Miller'?'Indiana Pacers':'Team not recorded',
      salary,
      source: salary!==null?(name==='Patrick Ewing'?'https://fanspo.com/nba/players/patrick-ewing/121/contract':'https://fanspo.com/nba/players/reggie-miller/397/contract'):`https://www.basketball-reference.com/players/${slug[0]}/${slug}.html`,
      verified: salary !== null,
      note: salary !== null ? 'Reported full-season contract salary.' : undefined,
    }
  }),
)

// Verified records win over unverified ones for the same player-season.
const key = (r: SalaryRecord) => `${r.name}|${r.year}`
const merged = new Map<string, SalaryRecord>()
for (const r of [...featuredRecords, ...reviewedHistories, ...championshipRecords, ...sourced, ...reviewedCurrent, ...leagueCurrent]) {
  const prev = merged.get(key(r))
  if (!prev || (r.verified && !prev.verified) || (prev.salary === null && r.salary !== null && r.verified === prev.verified)) merged.set(key(r), r)
}
export const records = [...merged.values()]
export const names = [...new Set(records.map((p) => p.name))].sort()
