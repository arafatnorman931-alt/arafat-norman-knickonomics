/** The eleven sections of Net Rating. Plain data, safe for the browser. */
export const VIEWS = [
  { id: 'current-season', title: 'Current Season', detail: 'Every player and team this season, updated each morning' },
  { id: 'regular-season', title: 'Regular Season', detail: 'Careers and single seasons for every player' },
  { id: 'playoffs', title: 'Playoffs', detail: 'Player and team ratings when it counts most' },
  { id: 'by-year', title: 'By Year', detail: 'Pick any season and see every team ranked' },
  { id: 'by-player', title: 'By Player', detail: 'One player, season by season, on and off the court' },
  { id: 'by-team', title: 'By Team', detail: 'One franchise through every season, with its players' },
  { id: 'historical-rankings', title: 'Historical Rankings', detail: 'Twenty best and worst lists' },
  { id: 'historical-estimates', title: 'Historical Estimates', detail: 'Teams from 1946–47 to 1972–73, estimated' },
  { id: 'championship-teams', title: 'Championship Teams', detail: 'All title teams compared' },
  { id: 'lineup-ratings', title: 'Lineup Ratings', detail: 'Five-man units by team and season' },
  { id: 'league-relative', title: 'League-Relative Net Rating', detail: 'How far above or below that season’s league' },
] as const
export type ViewId = (typeof VIEWS)[number]['id']
