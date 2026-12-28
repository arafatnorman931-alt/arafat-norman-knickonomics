// What each category of the site is really running on. States are worked out from the stored data
// and its dates, never typed in by hand, so a category cannot claim to be live when it is not.
import { RACES_THROUGH } from '@/lib/awards/live'
import ratings from '@/data/ratings/today.json'
import statusJson from '@/data/feeds/status.json'
import standingsJson from '@/data/feeds/standings.json'
import formJson from '@/data/feeds/form.json'
import { AWARD_VOTES } from '@/lib/awards/history'
import { communityConfigured } from '@/lib/community'
import { CURRENT } from '@/lib/shooting/data'
import { LEAGUE, LEAGUE_ROWS, type Src } from '@/lib/league/store'
import { NEWS_UPDATED, STORIES } from '@/lib/news/store'
import careersJson from '@/data/careers/manifest.json'
import archiveReport from '@/data/careers/archive-report.json'
import { CPI_SOURCE_URL, CPI_UPDATED_ISO } from '@/lib/cpi'
import recordsJson from '@/data/records/summary.json'
import salaryReport from '@/data/salaries/report.json'
import { TWO_WAY } from '@/lib/salary/two-way'
import playersReport from '@/data/players/report.json'

export type State = 'live' | 'delayed' | 'historical' | 'estimated' | 'unavailable'
export type LiveProbe = { checkedAt: string; configured: boolean; tier: string | null; scores: { ok: boolean; games: number | null; fetchedAt: string | null; error: string | null } }
export type Category = {
  id: string; label: string; page: string; state: State; updated: string | null; source: Src | null
  target: string; next: string; players?: number; teams?: number; missing: string; permission: string
}
export type LogEntry = { at: string; feed: string; ok: boolean; note: string }
type FeedState = { ok: boolean; lastSuccess?: string; lastAttempt?: string; error?: string }
const status = statusJson as unknown as { feeds: Record<string, FeedState>; log: LogEntry[] }
export const UPDATE_LOG = status.log
export const FAILED = Object.entries(status.feeds).filter(([, f]) => !f.ok).map(([id, f]) => ({ id, ...f }))

const PAID = new Set(TWO_WAY.flatMap((t) => (t.bref ? [t.bref] : [])))
const NO_PAY = LEAGUE_ROWS.filter((r) => r.salary === null && !PAID.has(r.id)).length
const HOUR = 3_600_000
/** Live = the automatic job refreshed it within its window. Otherwise the snapshot is delayed. */
export function stateOf(feedId: string, now: number, hours = 30, hasData = true): State {
  if (!hasData) return 'unavailable'
  const f = status.feeds[feedId]
  return f?.ok && f.lastSuccess && now - Date.parse(f.lastSuccess) < hours * HOUR ? 'live' : 'delayed'
}
const OPEN = 'Feed terms allow public display and storage'
const SR = 'Source linked. Sports Reference limits bulk reuse; automatic collection stays off without permission'
const OFF = 'Not scheduled: automatic refresh is off until the live feed is connected'
const perm = (s: Src) => (/BALLDONTLIE/.test(s.label) ? OPEN : /CC BY/.test(s.label) ? 'CC BY 4.0, reuse with credit' : /^ABO/.test(s.label) ? 'Original ABO calculation' : SR)
const teamsIn = (rows: { team: string }[]) => new Set(rows.map((r) => r.team)).size

export function categories(now: number, probe: LiveProbe | null = null): Category[] {
  const on = status.feeds
  const auto = (id: string, when: string) => (on[id]?.ok ? when : OFF)
  const afterGames = 'Every morning, with the games of the night before'
  const scores: State = !probe || !probe.configured ? 'unavailable' : probe.scores.ok ? 'live' : probe.scores.fetchedAt ? 'delayed' : 'unavailable'
  const plan = (needs: string) => (probe?.configured && (probe.tier === 'goat' || probe.tier === needs) ? scores : 'unavailable') as State
  const feedSrc = { label: 'BALLDONTLIE NBA API', url: 'https://nba.balldontlie.io/' }
  // Refreshed once a day, so never called live.
  const box = { state: 'delayed' as State, updated: CURRENT.updatedAt, source: CURRENT.source, players: LEAGUE_ROWS.length, teams: teamsIn(LEAGUE_ROWS), permission: perm(CURRENT.source) }
  const salaried = LEAGUE_ROWS.filter((r) => r.salary !== null).length
  const live = { updated: probe?.scores.fetchedAt ?? null, source: feedSrc, permission: OPEN }
  return [
    { id: 'scores', label: 'Live scores and schedule', page: '/stats', state: scores, ...live, target: '30 seconds', next: scores === 'live' ? 'Within 30 seconds of a visit' : 'When the feed key is added', teams: scores === 'live' ? 30 : undefined, missing: scores === 'live' ? 'Arena names' : 'All live scores' },
    { id: 'highlights', label: 'Official game highlights', page: '/#hl-h', state: 'delayed', updated: null, source: { label: 'NBA on YouTube (public feed)', url: 'https://www.youtube.com/@NBA' }, permission: 'Embedded with YouTube’s own player', target: 'Minutes after the NBA uploads', next: 'Checked while people use the page', missing: 'Reels from before December 23, 2026' },
    { id: 'boxscores', label: 'Live box scores', page: '/stats', state: plan('all-star'), ...live, target: '30 seconds', next: 'With the ALL-STAR plan', missing: 'Starters' },
    { id: 'plays', label: 'Play-by-play', page: '/stats', state: plan('goat'), ...live, target: '30 seconds', next: 'With the GOAT plan', missing: 'All plays until connected' },
    { id: 'standings', label: 'Standings', page: '/stats', state: stateOf('results', now, 30, standingsJson.rows.length > 0), updated: standingsJson.updatedAt, source: feedSrc, permission: OPEN, teams: standingsJson.rows.length, target: 'After completed games', next: auto('results', afterGames), missing: 'League tiebreak rules; every record until connected' },
    { id: 'season-stats', label: 'Season statistics and leaderboards', page: '/stats', ...box, target: 'After completed games', next: auto('player-stats', afterGames), missing: formJson.rows.length ? 'Win shares per 48' : 'Last 5/10/20 games, double-doubles, usage and ratings' },
    { id: 'shooting', label: '50–40–90 and other shooting races', page: '/fifty-forty-ninety', ...box, target: 'After completed games', next: auto('player-stats', afterGames), missing: 'None for the current season' },
    { id: 'advanced', label: 'Impact metrics (BPM, VORP, PER)', page: '/analytics-lab', state: 'delayed', updated: LEAGUE.advanced.asOf, source: LEAGUE.advanced.source, permission: perm(LEAGUE.advanced.source), players: LEAGUE.advanced.rows.length, teams: 30, target: 'After completed games', next: auto('player-stats', afterGames), missing: 'Win shares per 48' },
    { id: 'awards', label: 'ABO Player of the Year and award predictions', page: '/awards', state: 'estimated', updated: RACES_THROUGH, source: { label: 'ABO model', url: '/methodology' }, permission: 'Original ABO formulas', players: LEAGUE_ROWS.length, target: 'After completed games', next: auto('player-stats', afterGames), missing: 'Media rankings other than the MVP ladder; matchup defense' },
    { id: 'net-rating', label: 'Net Rating: players, teams and lineups', page: '/net-rating', state: 'delayed', updated: ratings.through, source: { label: 'SportsDataverse play-by-play and box scores; DatabaseBasketball before 2002–03', url: 'https://github.com/sportsdataverse/sportsdataverse-data' }, permission: 'CC BY 4.0; archive reused with credit; ratings calculated by ABO', players: ratings.rows.length, teams: 30, target: 'After completed games', next: auto('player-stats', afterGames), missing: 'On/off, lineups and playoff ratings before 2002–03; player ratings before 1977–78' },
    { id: 'award-winners', label: 'Award winners', page: '/awards', state: 'historical', updated: null, source: { label: 'NBA.com award history', url: 'https://www.nba.com/news/history-all-time-awards' }, permission: 'Published facts, credited and linked', target: 'Once a year', next: 'When the NBA announces 2026–27 winners', missing: 'Off-court awards' },
    { id: 'award-votes', label: 'Official award voting', page: '/awards', state: 'historical', updated: null, source: { label: 'Basketball-Reference award voting', url: 'https://www.basketball-reference.com/awards/' }, permission: SR, target: 'Once a year', next: 'When the NBA publishes 2026–27 results', missing: 'Votes for other awards, and before 1996–97. Four published tables are a few points short, so they show no percentages' },
    { id: 'value-index', label: 'ABO Value Index', page: '/value-index', state: 'estimated', updated: LEAGUE.advanced.asOf, source: { label: 'ABO model', url: '/value-index#method' }, permission: 'Original ABO formulas', players: salaried, target: 'After completed games', next: 'When stats and salaries refresh', missing: 'Consistency and playoffs in the season view; contract years, options and guarantees' },
    { id: 'value', label: 'ABO Index and contract efficiency', page: '/analytics-lab', state: 'estimated', updated: LEAGUE.salaries.asOf, source: { label: 'ABO model', url: '/methodology' }, permission: 'Original ABO formulas', players: salaried, target: 'After completed games', next: auto('player-stats', afterGames), missing: `${NO_PAY} players have no listed salary or two-way deal` },
    { id: 'contracts', label: 'Current salaries', page: '/nba-model', state: stateOf('contracts', now, 24 * 8), updated: LEAGUE.salaries.asOf, source: LEAGUE.salaries.source, permission: perm(LEAGUE.salaries.source), players: new Set(LEAGUE.salaries.rows.map((r) => r.id)).size, teams: teamsIn(LEAGUE.salaries.rows), target: 'As confirmed', next: auto('contracts', 'Daily'), missing: 'Guarantees and options for most players, full career earnings beyond the top 15, dead money' },
    { id: 'injuries', label: 'Injury report', page: '/nba-model', state: stateOf('injuries', now), updated: LEAGUE.injuries.asOf, source: LEAGUE.injuries.source, permission: perm(LEAGUE.injuries.source), players: LEAGUE.injuries.rows.length, teams: teamsIn(LEAGUE.injuries.rows), target: 'As verified updates arrive', next: auto('injuries', 'After completed games and daily'), missing: 'Updates since the date shown' },
    { id: 'salary-value', label: 'Salary value estimates (ABO ROI)', page: '/player-salary', state: 'estimated', updated: LEAGUE.advanced.asOf, source: { label: 'ABO model', url: '/methodology#salary-value' }, permission: 'Original ABO formulas', players: salaried, target: 'After completed games', next: 'When stats and salaries refresh', missing: 'Past seasons, playoffs, guarantees and pay for released players' },
    { id: 'records', label: 'Records, milestones and record books', page: '/records', state: 'delayed', updated: recordsJson.through, source: { label: 'SportsDataverse box scores; DatabaseBasketball before 2010–11', url: 'https://github.com/sportsdataverse/hoopR-nba-data' }, permission: 'CC BY 4.0; archive reused with credit; records found by ABO', players: recordsJson.players, teams: 30, target: 'After completed games', next: auto('player-stats', afterGames), missing: 'Game-by-game records before 2001–02, points by quarter, Olympic medals' },
    { id: 'cpi', label: 'Inflation (Salary Now)', page: '/methodology#inflation', state: 'delayed', updated: CPI_UPDATED_ISO, source: { label: 'U.S. Bureau of Labor Statistics CPI-U', url: CPI_SOURCE_URL }, permission: 'Public domain', target: 'Every month', next: 'When BLS publishes, around the middle of each month', missing: 'October 2025, which BLS did not collect' },
    { id: 'salary-history', label: 'Past salaries and payrolls', page: '/team-salary?view=history', state: 'historical', updated: salaryReport.built, source: { label: 'Open copies of Basketball-Reference, ESPN and HoopsHype lists; SalarySwish', url: '/methodology#inflation' }, permission: 'MIT and CC0 collections; SalarySwish facts with links', players: salaryReport.people, teams: 30, target: 'Once a year', next: 'When a season ends', missing: 'Seasons before 1990–91 except for some stars; about one in eight player seasons after that' },
    { id: 'player-worth', label: 'Fair salary estimates', page: '/player-worth', state: 'estimated', updated: LEAGUE.advanced.asOf, source: { label: 'ABO model', url: '/methodology#player-worth' }, permission: 'Original ABO formulas', target: 'After completed games', next: 'When stats and salaries refresh', missing: 'Players with few games, years in the league' },
    { id: 'roster-builder', label: 'Roster win projections', page: '/roster-builder', state: 'estimated', updated: LEAGUE.advanced.asOf, source: { label: 'ABO model', url: '/methodology#roster' }, permission: 'Original ABO formulas', players: salaried, teams: 30, target: 'After completed games', next: 'When stats and salaries refresh', missing: 'Past seasons, two-way players, draft picks' },
    { id: 'salary-dumps', label: 'Salary-dump trades', page: '/salary-dumps', state: 'historical', updated: '2026-12-25', source: { label: 'ESPN, NBA.com and linked reports', url: '/salary-dumps' }, permission: 'Facts with links', target: 'As trades are researched', next: 'By hand', missing: 'Trades not yet researched; anything before 2007' },
    { id: 'financial-history', label: 'NBA Financial History', page: '/financial-history', state: 'historical', updated: '2026-12-28', source: { label: 'Forbes, ShamSports, Sports Business Classroom, NBA and linked reports', url: '/financial-history/luxury-tax' }, permission: 'Individual facts, each linked; photos from Wikimedia Commons with their licenses', teams: 30, target: 'When a season’s tax bills or a new Forbes list are published', next: 'By hand', missing: 'Ticket, TV and sponsor income by team; Forbes figures before 2015–16; full terms of the 1970, 1973 and 1980 labor deals; many free-agent contract totals' },
    { id: 'finessors', label: 'Researched past contracts (ABO Finesse Index)', page: '/unfulfilling-salaries', state: 'estimated', updated: '2026-12-23', source: { label: 'Wikipedia and linked articles', url: '/unfulfilling-salaries' }, permission: 'Facts with links; original ABO formulas', target: 'As contracts are researched', next: 'By hand', missing: 'Contracts not yet researched, buyout amounts, guarantees' },
    { id: 'contract-values', label: 'Cap history, maximum deals and extensions', page: '/contracts', state: 'historical', updated: '2026-12-23', source: { label: 'NBA.com, SalarySwish, Hoops Rumors and Spotrac', url: '/contracts' }, permission: 'Individual facts, each linked', target: 'When deals or limits are announced', next: 'Manual review', missing: 'Free-agent contract totals, guarantees, 2026 rookie totals and maximum salaries before 2017–18' },
    { id: 'trades', label: 'Trades and roster changes', page: '/nba-model', state: 'delayed', updated: LEAGUE.salaries.asOf, source: LEAGUE.salaries.source, permission: SR, target: 'As confirmed', next: 'Not scheduled: no permitted transactions feed connected', missing: 'Transaction log; teams follow the contract list' },
    { id: 'search', label: 'Player search', page: '/', state: 'historical', updated: '2026-12-21', source: { label: 'nba_api player list (MIT)', url: 'https://github.com/swar/nba_api' }, permission: 'MIT license; names and NBA IDs only', players: playersReport.indexed, target: 'After each career import', next: careersJson.complete ? 'Weekly' : 'When careers are imported', missing: careersJson.complete ? `${playersReport.unmatched.length} players without a matched NBA ID` : 'Teams and positions for a few players who never got into a game' },
    { id: 'careers', label: 'Career profiles', page: '/directory', state: 'historical', updated: '2026-12-23', source: archiveReport.modern, permission: `${archiveReport.modern.license} after 2009–10; DatabaseBasketball, reuse with credit, before`, players: archiveReport.playersWithArchive, target: 'When verified data is available', next: careersJson.complete ? 'Licensed weekly import' : 'When this season ends', missing: `${(playersReport.indexed - archiveReport.playersWithArchive).toLocaleString('en-US')} players have no finished NBA season, mostly this season’s rookies. Game logs before 2001–02` },
    { id: 'leaders', label: 'All-time leaders and rare feats', page: '/leaders', state: 'historical', updated: '2026-12-23', source: archiveReport.modern, permission: `${archiveReport.modern.license} after 2009–10; DatabaseBasketball, reuse with credit, before`, players: archiveReport.playersWithArchive, target: 'After completed games', next: 'Career lists each morning; single-season and playoff lists when a season ends', missing: 'Single games before 2001–02; win shares, BPM and VORP' },
    { id: 'news', label: 'News Center', page: '/news', state: 'historical', updated: NEWS_UPDATED, source: { label: `${STORIES.length} hand-picked stories, each linked`, url: '/news' }, permission: 'Links to original posts; no copied text or clips', target: 'As news is confirmed', next: 'Manual. X and Instagram feeds need approved access', missing: 'Automatic posts, team accounts' },
    { id: 'finances', label: 'Championship and franchise finances', page: '/finances', state: 'historical', updated: '2026-12-20', source: { label: 'Forbes, SEC filings and linked reports', url: '/methodology' }, permission: 'Individual facts, each linked', teams: 30, target: 'When new disclosures are published', next: 'Manual review', missing: 'Private figures teams do not publish; six purchase prices; arena ownership for some teams' },
    { id: 'breakers', label: 'The Analytic Breakers', page: '/analytic-breakers', state: 'historical', updated: CURRENT.updatedAt, source: CURRENT.source, permission: perm(CURRENT.source), target: 'After completed games (active players)', next: auto('player-stats', afterGames), missing: 'Some salaries for Charles Barkley and Steve Nash' },
    { id: 'community', label: 'Community voting', page: '/awards', state: communityConfigured ? 'live' : 'unavailable', updated: null, source: communityConfigured ? { label: 'Supabase', url: 'https://supabase.com/' } : null, permission: 'Visitor votes', target: 'Real time', next: communityConfigured ? 'Real time' : 'When a Supabase project is connected', missing: communityConfigured ? 'None' : 'All votes: no database connected' },
  ]
}
