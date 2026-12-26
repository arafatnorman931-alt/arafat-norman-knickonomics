// The holiday home page. Each entry shows by itself from its first day through its last (New York dates), then goes away.
// Written lines are only for things a linked report says. Scores come from the live feed, never from here.
export type Note = { title: string; lines: string[]; source: { label: string; url: string } }
export type Holiday = {
  key: 'christmas' | 'new-year'; from: string; to: string; /** The day whose games lead the page. */ day: string
  kicker: string; title: string; intro: string; more: string
  /** Page colours. */ theme: { primary: string; secondary: string; accent: string }
  /** By 'AWAY-HOME'. `star` picks the two portraits, away first; otherwise each team's leading scorer. */
  games: Record<string, { star?: [string, string]; before?: Note; after?: Note }>
}
const NBA = { label: 'NBA.com', url: 'https://www.nba.com/news/nba-christmas-day-2026-live-updates-scores-highlights' }
const WEMBY = { label: 'NBA.com', url: 'https://www.nba.com/news/victor-wembanyama-uses-another-huge-game-on-christmas-day-to-make-sure-the-spurs-finish-the-knicks-this-time' }
const BR = { label: 'Bleacher Report', url: 'https://bleacherreport.com/articles/25549031-lebron-76ers-beat-lakers-luka-out-injured-box-score-stats-highlights-christmas' }
export const HOLIDAYS: Holiday[] = [
  {
    key: 'christmas', from: '2026-12-25', to: '2026-12-28', day: '2026-12-25', kicker: 'December 25, 2026', title: 'Christmas Day Games', intro: 'Five games, from noon into the night. Live scores and what happened in each one.', more: 'The rest of the holiday weekend',
    theme: { primary: '#2a6a99', secondary: '#c4161f', accent: '#cfe8ff' },
    games: {
      'SAS-NYK': { star: ['1641705', '1628973'], after: { title: 'Wembanyama is the 5th player ever with multiple 40-point Christmas games', lines: ['He had 41 points, 13 rebounds, 2 steals and 2 blocks, with 18 points in the fourth quarter. At Madison Square Garden two years ago he had 42 points and 18 rebounds on Christmas.', 'He is the youngest player to do it. His two Christmas games with 40 points and 10 rebounds tie Wilt Chamberlain and Nikola Jokić for the most.', 'Jalen Brunson led the Knicks with 32 points. Karl-Anthony Towns had 15 points and 11 rebounds before fouling out.'], source: WEMBY } },
      'MIA-BOS': { star: ['203507', '1628369'], after: { title: 'Boston wins by 46, its 11th straight', lines: ['Jayson Tatum had 30 points, 10 assists and 7 rebounds. Derrick White added 20 points, and the Celtics made 21 threes.', 'Giannis Antetokounmpo led Miami with 21 points.'], source: NBA } },
      'PHI-LAL': { star: ['2544', '1630559'], before: { title: 'LeBron James is back in Los Angeles, as a 76er', lines: ['He passed Oscar Robertson for the most assists in Christmas Day history. It is his 21st Christmas game, also a record.', 'Luka Dončić is out with a right quad contusion.'], source: NBA }, after: { title: 'LeBron James beats the Lakers and sets two Christmas records', lines: ['Back in Los Angeles as a 76er, he had 24 points, 12 rebounds and 6 assists. He now has the most assists and the most steals in Christmas Day history, passing Oscar Robertson and Russell Westbrook.', 'Tyrese Maxey led everyone with 29 points. Austin Reaves had 25 for the Lakers, who were without Luka Dončić (right quad contusion).'], source: BR } },
      'OKC-MIN': { star: ['1628983', '1630162'], before: { title: 'Minnesota’s first Christmas home game', lines: ['The Timberwolves are playing on Christmas for the third straight season, and hosting for the first time.'], source: NBA } },
      'DEN-GSW': { star: ['203999', '201939'], before: { title: 'Jokić and Curry close the night', lines: ['Nikola Jokić had 56 points, 16 rebounds and 15 assists on Christmas last season.'], source: NBA } },
    },
  },
  {
    key: 'new-year', from: '2026-12-29', to: '2027-01-01', day: '2026-12-31', kicker: 'December 31, 2026', title: 'New Year’s Eve Games', intro: 'Nine games to close out 2026. Live scores from the first tip to the last.', more: 'Around New Year’s Eve',
    theme: { primary: '#1b2350', secondary: '#8a6a1f', accent: '#f3d27a' }, games: {},
  },
]
/** The holiday to show on a New York date, or none. */
export const holidayOn = (day: string): Holiday | null => HOLIDAYS.find((h) => day >= h.from && day <= h.to) ?? null
/** `/?look=new-year` previews one before its day. */
export const holidayFor = (day: string, look?: string): Holiday | null => HOLIDAYS.find((h) => h.key === look) ?? holidayOn(day)
