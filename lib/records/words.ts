// Shared by server and browser: names of statistics, kinds and sections.
import type { Mark } from '@/lib/records/links'
export const CAT: Record<string, string> = {
  pts: 'points', ast: 'assists', trb: 'rebounds', stl: 'steals', blk: 'blocks', tp: 'three-pointers', fg: 'field goals', ft: 'free throws', g: 'games', min: 'minutes',
  td: 'triple-doubles', dd: 'double-doubles', qd: 'quadruple-doubles', p20: '20-point games', p25: '25-point games', p30: '30-point games', p35: '35-point games', p40: '40-point games', p45: '45-point games', p50: '50-point games', p60: '60-point games', p70: '70-point games',
  t5: 'games with five or more threes', t10: 'games with ten or more threes', a10: 'games with ten or more assists', a15: 'games with 15 or more assists', a20: 'games with 20 or more assists', r20: 'games with 20 or more rebounds', b5: 'games with five or more blocks', b10: 'games with ten or more blocks', s5: 'games with five or more steals', pa: 'points and assists double-doubles', w: 'games won',
}
export const RUN: Record<string, string> = { x10: '10 or more points', x20: '20 or more points', x25: '25 or more points', x30: '30 or more points', xdd: 'a double-double', xtd: 'a triple-double', x3: 'a three-pointer' }
export const SECTIONS = [
  ['today', 'History Made Today'], ['close', 'Approaching History'], ['records', 'Recently Broken Records'], ['games', 'Historic Performances'], ['milestones', 'Career Milestones'], ['ranks', 'All-Time Ranking Changes'], ['franchise', 'Franchise History'], ['day', 'On This Day in NBA History'],
] as const
export type Section = (typeof SECTIONS)[number][0]
export const CAT_FILTERS: [string, string][] = [['pts', 'Points'], ['ast', 'Assists'], ['trb', 'Rebounds'], ['stl', 'Steals'], ['blk', 'Blocks'], ['tp', 'Three-pointers'], ['fg', 'Field goals'], ['ft', 'Free throws'], ['g', 'Games'], ['min', 'Minutes'], ['td', 'Triple-doubles'], ['dd', 'Double-doubles']]
export const TYPES: [string, string][] = [['record', 'League record'], ['rank', 'All-time ranking'], ['mile', 'Career milestone'], ['club', 'Exclusive club'], ['game', 'Single game'], ['streak', 'Streak'], ['season', 'Season total'], ['fran', 'Franchise ranking'], ['fgame', 'Franchise game high'], ['rook', 'Rookie game'], ['rseason', 'Rookie season'], ['age', 'Youngest or oldest'], ['mix', 'Combined statistics'], ['perf', 'Perfect shooting'], ['pos', 'Ranking by position'], ['first', 'Career first'], ['high', 'Career high']]
export const FINALS_NOTE = 'Finals games are counted from 2001–02 on.'

/** What a card needs. Everything is already worded on the server. */
export type Card = {
  key: string; id: string; name: string; team: string; type: string; cat: string; status: string; title: string; text: string; why: string
  facts: [string, string][]; peers: { id: string; name: string; note: string }[]
  date: string | null; season: string; score: number; board: string; phase: string
  /** The list this statement comes from, opened at him. */ href: string
  /** Phrases in the title, text or why that open a list of their own. */ marks: Mark[]
  progress?: { have: number; from: number; target: number; need: number; unit: string; games: number; next: { date: string; opp: string; home: boolean; startUtc: string | null } | null; field: string | null; injury: string | null }
}
export const longDay = (iso: string, o: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric', year: 'numeric' }) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o })
