// What each franchise was called in a given season (by the year the season ended).
export const TEAM_NOW: Record<string, string> = {
  ATL: 'Atlanta Hawks', BOS: 'Boston Celtics', BKN: 'Brooklyn Nets', CHA: 'Charlotte Hornets', CHI: 'Chicago Bulls', CLE: 'Cleveland Cavaliers', DAL: 'Dallas Mavericks', DEN: 'Denver Nuggets', DET: 'Detroit Pistons', GSW: 'Golden State Warriors',
  HOU: 'Houston Rockets', IND: 'Indiana Pacers', LAC: 'Los Angeles Clippers', LAL: 'Los Angeles Lakers', MEM: 'Memphis Grizzlies', MIA: 'Miami Heat', MIL: 'Milwaukee Bucks', MIN: 'Minnesota Timberwolves', NOP: 'New Orleans Pelicans', NYK: 'New York Knicks',
  OKC: 'Oklahoma City Thunder', ORL: 'Orlando Magic', PHI: 'Philadelphia 76ers', PHX: 'Phoenix Suns', POR: 'Portland Trail Blazers', SAC: 'Sacramento Kings', SAS: 'San Antonio Spurs', TOR: 'Toronto Raptors', UTA: 'Utah Jazz', WAS: 'Washington Wizards',
}
export const FULL_NAME = Object.fromEntries(Object.entries(TEAM_NOW).map(([a, n]) => [n, a]))
/** [franchise, first end year, last end year, name then]. */
const THEN: [string, number, number, string][] = [
  ['BKN', 1978, 2012, 'New Jersey Nets'], ['OKC', 1968, 2008, 'Seattle SuperSonics'], ['MEM', 1996, 2001, 'Vancouver Grizzlies'], ['WAS', 1975, 1997, 'Washington Bullets'],
  ['CHA', 2005, 2014, 'Charlotte Bobcats'], ['NOP', 2003, 2005, 'New Orleans Hornets'], ['NOP', 2006, 2007, 'New Orleans/Oklahoma City Hornets'], ['NOP', 2008, 2013, 'New Orleans Hornets'],
]
export const teamThen = (abbr: string, end: number) => THEN.find(([a, from, to]) => a === abbr && end >= from && end <= to)?.[3] ?? TEAM_NOW[abbr] ?? abbr
for (const [a, , , n] of THEN) FULL_NAME[n] = a
