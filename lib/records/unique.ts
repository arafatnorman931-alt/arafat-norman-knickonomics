// Server-only: seasons only one player has ever had. Each entry is a rule, not a claim. It is checked against every
// regular season on file, and shows only while exactly one player meets it. The names and numbers come from the search.
import { LIVE_ROWS, ROWS, bioOf, nameOf, playerOf, type SeasonRowX } from '@/lib/records/unique-data'
import { franchiseAbbr } from '@/lib/media'
import { teamName } from '@/lib/history/store'
import { seasonLabel } from '@/lib/history/engine'

type S = SeasonRowX
type Rule = { id: string; title: string; what: string; test: (s: S) => boolean; show: (s: S) => [string, string][]; since?: string }
const f = (n: number) => n.toFixed(1), p = (n: number) => `${(100 * n).toFixed(1)}%`
const all90 = (s: S) => s.fgp >= 0.5 && s.tpp >= 0.4 && s.ftp >= 0.9 && s.tpaG >= 1
const PTS = (s: S): [string, string] => [f(s.ppg), 'points'], REB = (s: S): [string, string] => [f(s.rpg), 'rebounds'], AST = (s: S): [string, string] => [f(s.apg), 'assists'], BLK = (s: S): [string, string] => [f(s.bpg), 'blocks'], STL = (s: S): [string, string] => [f(s.spg), 'steals'], MIN = (s: S): [string, string] => [f(s.mpg), 'minutes'], FG = (s: S): [string, string] => [p(s.fgp), 'shooting'], TP = (s: S): [string, string] => [p(s.tpp), 'from three'], FT = (s: S): [string, string] => [p(s.ftp), 'at the line']
const THREE = '1979–80', BOX = '1973–74'
const RULES: Rule[] = [
  { id: 'fast50', title: 'A 50–40–90 scorer in under 30 minutes', what: 'averaged 25 or more points in fewer than 30 minutes, on 50% shooting, 40% from three and 90% at the line', test: (s) => s.ppg >= 25 && s.mpg < 30 && all90(s), show: (s) => [PTS(s), MIN(s), FG(s), TP(s), FT(s)], since: THREE },
  { id: 'big3', title: '30 points, 12 rebounds and 3.5 blocks', what: 'averaged at least 30 points, 12 rebounds and 3.5 blocks', test: (s) => s.ppg >= 30 && s.rpg >= 12 && s.bpg >= 3.5, show: (s) => [PTS(s), REB(s), BLK(s), MIN(s)], since: BOX },
  { id: 'block3', title: 'The shot blocker who shoots threes', what: 'averaged at least three blocks and two made threes', test: (s) => s.bpg >= 3 && s.tpm >= 2, show: (s) => [BLK(s), [f(s.tpm), 'threes made'], PTS(s), REB(s)], since: THREE },
  { id: 'thirty50', title: '30 points a game on 50–40–90', what: 'averaged 30 points with 50% shooting, 40% from three and 90% at the line', test: (s) => s.ppg >= 30 && s.games70 && all90(s), show: (s) => [PTS(s), FG(s), TP(s), FT(s)], since: THREE },
  { id: 'vol50', title: '50–40–90 on ten threes a game', what: 'shot 50–40–90 while taking at least ten threes a game', test: (s) => s.tpaG >= 10 && all90(s), show: (s) => [[f(s.tpaG), 'threes taken'], FG(s), TP(s), FT(s)], since: THREE },
  { id: 'tp400', title: '400 threes in one season', what: 'made 400 threes in a season', test: (s) => (s.tp ?? 0) >= 400, show: (s) => [[String(s.tp), 'threes made'], TP(s), PTS(s)], since: THREE },
  { id: 'td55', title: 'A 25-point triple-double average on 55% shooting', what: 'averaged 25 points, 10 rebounds and 10 assists and made 55% of his shots', test: (s) => s.ppg >= 25 && s.rpg >= 10 && s.apg >= 10 && s.fgp >= 0.55, show: (s) => [PTS(s), REB(s), AST(s), FG(s)], since: '1950–51' },
  { id: 'p30fg60', title: '30 points a game on 60% shooting', what: 'averaged 30 points and made 60% of his shots', test: (s) => s.ppg >= 30 && s.fgp >= 0.6 && s.games70, show: (s) => [PTS(s), FG(s), REB(s), AST(s)] },
  { id: 'old24', title: '24 points a game at 39', what: 'averaged 24 points at 39 or older', test: (s) => s.age >= 39 && s.ppg >= 24, show: (s) => [[String(Math.floor(s.age)), 'years old'], PTS(s), REB(s), AST(s)] },
  { id: 'p40', title: '40 points a game', what: 'averaged 40 points for a season', test: (s) => s.ppg >= 40, show: (s) => [PTS(s), REB(s), MIN(s)] },
  { id: 'min48', title: 'More minutes than a game has', what: 'averaged 48 minutes, the length of a game without overtime', test: (s) => s.mpg >= 48 && s.min !== null, show: (s) => [MIN(s), PTS(s), REB(s)], since: '1951–52' },
  { id: 'w247', title: '24 points, 20 rebounds and 7 assists', what: 'averaged at least 24 points, 20 rebounds and 7 assists', test: (s) => s.ppg >= 24 && s.rpg >= 20 && s.apg >= 7, show: (s) => [PTS(s), REB(s), AST(s), FG(s)], since: '1950–51' },
  { id: 'mj3', title: '30 points and three steals', what: 'averaged 30 points and three steals', test: (s) => s.ppg >= 30 && s.spg >= 3, show: (s) => [PTS(s), STL(s), FG(s)], since: BOX },
  { id: 'stl35', title: '3.5 steals a game', what: 'averaged 3.5 steals', test: (s) => s.spg >= 3.5, show: (s) => [STL(s), PTS(s)], since: BOX },
  { id: 'blk5', title: 'Five blocks a game', what: 'averaged five blocks', test: (s) => s.bpg >= 5, show: (s) => [BLK(s), REB(s), PTS(s)], since: BOX },
  { id: 'ast14', title: '14 assists a game', what: 'averaged 14 assists', test: (s) => s.apg >= 14, show: (s) => [AST(s), PTS(s), STL(s)] },
  { id: 'rod', title: '14 rebounds, under six points', what: 'averaged at least 14 rebounds and fewer than six points', test: (s) => s.rpg >= 14 && s.ppg < 6, show: (s) => [REB(s), PTS(s), MIN(s)], since: '1950–51' },
  { id: 'small10', title: 'Ten assists a game at 5 feet 3', what: 'averaged ten assists at 5 feet 5 or shorter', test: (s) => s.h <= 65 && s.apg >= 10, show: (s) => [[`${Math.floor(s.h / 12)}′${s.h % 12}″`, 'tall'], AST(s), STL(s)] },
]
/** The rule behind one entry, for its list. */
export function uniqueRule(id: string) { const r = RULES.find((x) => x.id === id); return r ? { title: r.title, what: r.what, since: r.since, seasons: () => [...ROWS, ...LIVE_ROWS].filter(r.test) } : null }
export type Unique = { id: string; title: string; text: string; pid: string; name: string; team: string; where: string; season: string; live: boolean; stats: [string, string][]; more: string[]; note: string }
let made: Unique[] | null = null
export function uniques(): Unique[] {
  if (made) return made
  const pool = [...ROWS, ...LIVE_ROWS]
  made = RULES.flatMap((r) => {
    const l = pool.filter(r.test); if (!l.length || new Set(l.map((s) => s.id)).size !== 1) return []
    const top = l.find((s) => s.live) ?? [...l].sort((a, b) => b.ppg - a.ppg)[0], name = nameOf(top.id), rest = l.filter((s) => s !== top).map((s) => s.end).sort()
    const team = top.team !== 'TOT' ? top.team : playerOf(top.id)?.team || bioOf(top.id)?.teams.at(-1) || ''
    return [{ id: r.id, title: r.title, text: top.live ? `${name} has ${r.what} so far this season. ${rest.length ? 'No other player ever has.' : 'Nobody has ever finished a season that way.'}` : `${name} is the only player who ever ${r.what}.`, pid: top.id, name, team: franchiseAbbr(team) ?? '', where: teamName(team), season: seasonLabel(top.end), live: top.live, stats: r.show(top), more: rest.map(seasonLabel), note: [r.since && r.since !== '1946–47' ? `Figures for this begin in ${r.since}.` : '', top.live ? `${top.g} games so far.` : `${top.g} games.`].filter(Boolean).join(' ') }]
  }).sort((a, b) => Number(b.live) - Number(a.live))
  return made
}
/** Regular seasons searched. */
export const SEARCHED = ROWS.length + LIVE_ROWS.length
