// Regular-season record and playoff results for each championship season.
// Source: Basketball-Reference team season pages (the `rosterSourceUrl` on each ChampionSeason),
// which list the regular-season record and every playoff series. 2025–26 was cross-checked
// against NBA.com and Land of Basketball (53-29, 16-3 in the playoffs, Finals 4-1 over San Antonio).
//
// To add a season: append one entry keyed by the season string used in lib/champions.ts.

export type SeasonResult = {
  wins: number
  losses: number
  /** Playoff wins-losses across all four rounds. */
  playoffWins: number
  playoffLosses: number
  finalsOpponent: string
  /** Champion's series score in the Finals, e.g. "4-2". */
  finalsScore: string
  note?: string
}

export const SEASON_RESULTS: Record<string, SeasonResult> = {
  '2025–26': { wins: 53, losses: 29, playoffWins: 16, playoffLosses: 3, finalsOpponent: 'San Antonio Spurs', finalsScore: '4-1' },
  '2024–25': { wins: 68, losses: 14, playoffWins: 16, playoffLosses: 7, finalsOpponent: 'Indiana Pacers', finalsScore: '4-3' },
  '2023–24': { wins: 64, losses: 18, playoffWins: 16, playoffLosses: 3, finalsOpponent: 'Dallas Mavericks', finalsScore: '4-1' },
  '2022–23': { wins: 53, losses: 29, playoffWins: 16, playoffLosses: 4, finalsOpponent: 'Miami Heat', finalsScore: '4-1' },
  '2021–22': { wins: 53, losses: 29, playoffWins: 16, playoffLosses: 6, finalsOpponent: 'Boston Celtics', finalsScore: '4-2' },
  '2020–21': { wins: 46, losses: 26, playoffWins: 16, playoffLosses: 7, finalsOpponent: 'Phoenix Suns', finalsScore: '4-2', note: '72-game season' },
  '2019–20': { wins: 52, losses: 19, playoffWins: 16, playoffLosses: 5, finalsOpponent: 'Miami Heat', finalsScore: '4-2', note: 'Season shortened by COVID-19; playoffs in the Orlando bubble' },
  '2018–19': { wins: 58, losses: 24, playoffWins: 16, playoffLosses: 8, finalsOpponent: 'Golden State Warriors', finalsScore: '4-2' },
  '2017–18': { wins: 58, losses: 24, playoffWins: 16, playoffLosses: 5, finalsOpponent: 'Cleveland Cavaliers', finalsScore: '4-0' },
  '2016–17': { wins: 67, losses: 15, playoffWins: 16, playoffLosses: 1, finalsOpponent: 'Cleveland Cavaliers', finalsScore: '4-1' },
  '2015–16': { wins: 57, losses: 25, playoffWins: 16, playoffLosses: 5, finalsOpponent: 'Golden State Warriors', finalsScore: '4-3' },
  '2014–15': { wins: 67, losses: 15, playoffWins: 16, playoffLosses: 5, finalsOpponent: 'Cleveland Cavaliers', finalsScore: '4-2' },
  '2013–14': { wins: 62, losses: 20, playoffWins: 16, playoffLosses: 7, finalsOpponent: 'Miami Heat', finalsScore: '4-1' },
  '2012–13': { wins: 66, losses: 16, playoffWins: 16, playoffLosses: 7, finalsOpponent: 'San Antonio Spurs', finalsScore: '4-3' },
  '2011–12': { wins: 46, losses: 20, playoffWins: 16, playoffLosses: 7, finalsOpponent: 'Oklahoma City Thunder', finalsScore: '4-1', note: '66-game lockout season' },
  '2010–11': { wins: 57, losses: 25, playoffWins: 16, playoffLosses: 5, finalsOpponent: 'Miami Heat', finalsScore: '4-2' },
  '2009–10': { wins: 57, losses: 25, playoffWins: 16, playoffLosses: 7, finalsOpponent: 'Boston Celtics', finalsScore: '4-3' },
  '2008–09': { wins: 65, losses: 17, playoffWins: 16, playoffLosses: 7, finalsOpponent: 'Orlando Magic', finalsScore: '4-1' },
  '2007–08': { wins: 66, losses: 16, playoffWins: 16, playoffLosses: 10, finalsOpponent: 'Los Angeles Lakers', finalsScore: '4-2' },
  '2006–07': { wins: 58, losses: 24, playoffWins: 16, playoffLosses: 4, finalsOpponent: 'Cleveland Cavaliers', finalsScore: '4-0' },
  '2005–06': { wins: 52, losses: 30, playoffWins: 16, playoffLosses: 7, finalsOpponent: 'Dallas Mavericks', finalsScore: '4-2' },
  '2004–05': { wins: 59, losses: 23, playoffWins: 16, playoffLosses: 7, finalsOpponent: 'Detroit Pistons', finalsScore: '4-3' },
  '2003–04': { wins: 54, losses: 28, playoffWins: 16, playoffLosses: 7, finalsOpponent: 'Los Angeles Lakers', finalsScore: '4-1' },
  '2002–03': { wins: 60, losses: 22, playoffWins: 16, playoffLosses: 8, finalsOpponent: 'New Jersey Nets', finalsScore: '4-2' },
  '2001–02': { wins: 58, losses: 24, playoffWins: 15, playoffLosses: 4, finalsOpponent: 'New Jersey Nets', finalsScore: '4-0', note: 'First round was best-of-five' },
  '2000–01': { wins: 56, losses: 26, playoffWins: 15, playoffLosses: 1, finalsOpponent: 'Philadelphia 76ers', finalsScore: '4-1', note: 'First round was best-of-five' },
  '1999–00': { wins: 67, losses: 15, playoffWins: 15, playoffLosses: 8, finalsOpponent: 'Indiana Pacers', finalsScore: '4-2', note: 'First round was best-of-five' },
  '1998–99': { wins: 37, losses: 13, playoffWins: 15, playoffLosses: 2, finalsOpponent: 'New York Knicks', finalsScore: '4-1', note: '50-game lockout season; first round best-of-five' },
  '1997–98': { wins: 62, losses: 20, playoffWins: 15, playoffLosses: 6, finalsOpponent: 'Utah Jazz', finalsScore: '4-2', note: 'First round was best-of-five' },
  '1996–97': { wins: 69, losses: 13, playoffWins: 15, playoffLosses: 4, finalsOpponent: 'Utah Jazz', finalsScore: '4-2', note: 'First round was best-of-five' },
}

export function seasonResult(season: string): SeasonResult | null {
  return SEASON_RESULTS[season] ?? null
}

export function winPct(r: SeasonResult): number {
  return r.wins / (r.wins + r.losses)
}
