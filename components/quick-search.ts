'use client'
// One index for the header search and Ask ABO's Quick Search.
import { useCallback, useMemo, useState } from 'react'
import { championSeasons } from '@/lib/champions'
import { FRANCHISES } from '@/lib/franchises'
import booksJson from '@/data/records/boards.json'
import { VIEWS } from '@/lib/ratings/views'
import { BASE, BOARDS, SECTIONS } from '@/lib/finhist/sections'
import { EVENTS } from '@/lib/finhist/events'
import { RULES } from '@/lib/finhist/regs'
import { positionLabel, prepare, searchPlayers } from '@/lib/players/search.mjs'

export type Result = { title: string; subtitle: string; href: string; kind: 'Season' | 'Team' | 'Player' | 'Page' | 'Ask'; playerId?:string; team?:string }

const BOOKS = booksJson as [string, string, string][]
const PAGES: Result[] = [
  { title: 'Ask ABO', subtitle: 'Ask a basketball question and get a calculated answer', href: '/ask', kind: 'Page' },
  { title: 'ABO Value Index', subtitle: 'Performance against pay, contract value, tiers and your own weights', href: '/value-index', kind: 'Page' },
  { title: 'Trade Watch', subtitle: 'Player situations, destinations, trade ideas and the tracker', href: '/trades', kind: 'Page' },
  { title: 'Trade Simulator', subtitle: 'Build a trade with two to four teams and check the rules', href: '/trades/simulator', kind: 'Page' },
  { title: 'Net Rating', subtitle: 'Offensive, defensive, net and on/off ratings for players, teams and lineups', href: '/net-rating', kind: 'Page' },
  ...VIEWS.map((v): Result => ({ title: `Net Rating: ${v.title}`, subtitle: v.detail, href: `/net-rating/${v.id}`, kind: 'Page' })),
  { title: 'Records and milestones', subtitle: 'History in the Making: records broken, milestones, what is close', href: '/records', kind: 'Page' },
  { title: 'Record and award races', subtitle: 'Will he get there by the end of the season? Records, MVP and more', href: '/records?view=races', kind: 'Page' },
  { title: 'One of a kind seasons', subtitle: 'Seasons only one player has ever had', href: '/records?view=unique', kind: 'Page' },
  { title: 'All-time top 50 lists', subtitle: 'Points, assists, rebounds, steals, blocks, threes and more, with playoffs', href: '/records?view=leaders', kind: 'Page' },
  { title: 'On this day in NBA history', subtitle: 'Records, big games and birthdays on this date', href: '/records?view=day', kind: 'Page' },
  ...BOOKS.map(([id, title, group]): Result => ({ title, subtitle: `Record Books: ${group}`, href: `/record-books?board=${id}`, kind: 'Page' })),
  { title: 'NBA Record Books', subtitle: 'All-time lists for careers, seasons, games, playoffs and awards', href: '/record-books', kind: 'Page' },
  { title: 'All-time leaders', subtitle: 'Career and season leaderboards by era, team and position', href: '/leaders', kind: 'Page' },
  { title: 'Player directory', subtitle: 'Browse every NBA player', href: '/directory', kind: 'Page' },
  { title: 'Staff earnings', subtitle: 'Coach and executive compensation', href: '/champions#staff-earnings', kind: 'Page' },
  { title: 'Player contracts and salaries', subtitle: 'Compare historical player contracts', href: '/champions#compare-players', kind: 'Page' },
  { title: 'Home — Explore categories', subtitle: 'All ABO categories', href: '/', kind: 'Page' },
  { title: 'NBA Champions', subtitle: 'Championship rosters, salaries and history', href: '/champions', kind: 'Page' },
  { title: 'NBA Player Model', subtitle: '2026–27 rankings, salaries, cap manager, injuries, trade machine and trade block', href: '/nba-model', kind: 'Page' },
  { title: 'NBA Analytics Lab', subtitle: 'Player rankings, comparison, awards and custom statistical weights', href: '/analytics-lab', kind: 'Page' },
  { title: 'Player Salary', subtitle: 'Salaries ranked, value for money, contract steals', href: '/player-salary', kind: 'Page' },
  { title: 'Team Salary', subtitle: 'Payrolls, cost per win, price of a championship', href: '/team-salary', kind: 'Page' },
  { title: 'Payrolls since 1990', subtitle: 'Every team’s payroll then and in today’s dollars', href: '/team-salary?view=history', kind: 'Page' },
  { title: 'NBA Financial History', subtitle: 'Salary cap, luxury tax, owners, lockouts, title costs and calculators', href: BASE, kind: 'Page' },
  ...SECTIONS.map((s): Result => ({ title: s.name, subtitle: s.detail, href: `${BASE}/${s.id}`, kind: 'Page' })),
  ...BOARDS.map((b): Result => ({ title: b.title, subtitle: 'NBA financial records', href: `${BASE}/records?board=${b.id}`, kind: 'Page' })),
  ...RULES.map((r): Result => ({ title: r.name, subtitle: 'NBA money rules, explained', href: `${BASE}/rules#${r.id}`, kind: 'Page' })),
  ...EVENTS.map((e): Result => ({ title: e.title, subtitle: `Financial history, ${e.year}`, href: `${BASE}/timeline#${e.slug}`, kind: 'Page' })),
  { title: 'Salary Dumps', subtitle: 'Trades made to move salary, and what they cost in picks', href: '/salary-dumps', kind: 'Page' },
  { title: 'Unfulfilling Salaries', subtitle: 'Worst contract returns, Finesse Index, player stories', href: '/unfulfilling-salaries', kind: 'Page' },
  { title: 'What Is This Player Worth?', subtitle: 'Estimated fair salary and a fair new contract', href: '/player-worth', kind: 'Page' },
  { title: 'Build Your Own Roster', subtitle: 'Salary Cap Challenge and Realistic GM mode', href: '/roster-builder', kind: 'Page' },
  { title: 'Contracts and salary cap', subtitle: 'Cap history, max and rookie deals, extensions, career earnings', href: '/contracts', kind: 'Page' },
  { title: 'Team finances', subtitle: 'Revenue, expenses, statements, valuation', href: '/finances', kind: 'Page' },
  { title: 'Compare champions', subtitle: 'Side-by-side championship economics', href: '/compare', kind: 'Page' },
  { title: 'Financial simulator', subtitle: 'Model revenue, costs and profit', href: '/simulator', kind: 'Page' },
  { title: 'Inflation calculator', subtitle: 'CPI-U adjusted dollars', href: '/champions#inflation-tools', kind: 'Page' },
  { title: 'The Analytic Breakers', subtitle: 'Cinematic player banners and verified feats', href: '/analytic-breakers', kind: 'Page' },
  { title: 'NBA stats center', subtitle: 'Live scores, box scores, schedule, leaders', href: '/stats', kind: 'Page' },
  { title: 'NBA awards', subtitle: 'Voting history, races, fan vote', href: '/awards', kind: 'Page' },
  { title: '50–40–90 Club', subtitle: 'Members, near misses, current-season race', href: '/fifty-forty-ninety', kind: 'Page' },
  { title: 'Player financial database', subtitle: 'Salaries and career periods', href: '/players', kind: 'Page' },
  { title: 'News Center', subtitle: 'Official, reported and rumored NBA news', href: '/news', kind: 'Page' },
  { title: 'Data status', subtitle: 'What is live, delayed or unavailable', href: '/data-status', kind: 'Page' },
  { title: 'Methodology & sources', subtitle: 'Data labels, CPI, Forbes definitions', href: '/methodology', kind: 'Page' },
  { title: 'About the creator', subtitle: 'Arafat Norman', href: '/about', kind: 'Page' },
]

function buildIndex(): Result[] {
  const seasons: Result[] = championSeasons.map((s) => ({
    title: `${s.season} ${s.team}`,
    subtitle: `Champion · coach ${s.coach}`,
    href: `/champions?season=${encodeURIComponent(s.season)}`,
    kind: 'Season',
  }))
  const teams: Result[] = FRANCHISES.map((t) => ({
    title: t.name,
    subtitle: `Franchise finances · ${t.abbr}`,
    href: `/finances?team=${t.abbr}`,
    kind: 'Team',
  }))
  return [...PAGES, ...teams, ...seasons]
}

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[–—]/g, '-').toLowerCase()

type Row = [number | string, string, 0 | 1, string, string, string[], number, string, string]
type Prepared = ReturnType<typeof prepare>
let loading: Promise<Prepared> | null = null
/** The player list is fetched once, the first time someone uses search. */
const loadPlayers = () => (loading ??= fetch('/search/players.json').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() }).then((j: { players: Row[] }) => prepare(j.players)).catch((e) => { loading = null; throw e }))


export function useQuickSearch(q: string) {
  const [players, setPlayers] = useState<Prepared | null>(null)
  const [failed, setFailed] = useState(false)
  const index = useMemo(buildIndex, [])
  const load = useCallback(() => { setFailed(false); loadPlayers().then(setPlayers).catch(() => setFailed(true)) }, [])
  const results = useMemo(() => {
    const terms = normalize(q).split(/\s+/).filter(Boolean)
    if (!terms.length) return []
    const other = index.filter((r) => terms.every((t) => normalize(`${r.title} ${r.subtitle}`).includes(t)))
    const people: Result[] = players ? searchPlayers(players, q, 8).map((p) => ({ title: p.name, subtitle: [p.team || p.teams.slice(0, 3).join(', '), positionLabel(p.pos), p.years, p.active ? 'Active' : ''].filter(Boolean).join(' · ') || 'Career profile', href: `/player/${p.id}`, kind: 'Player', playerId: `nba-${p.id}`, team: p.team || p.teams[0] || undefined })) : []
    // A search that names a team, season or page exactly still finds it first.
    const exact = other.filter((r) => normalize(r.title) === normalize(q.trim()))
    return [...exact, ...people, ...other.filter((r) => !exact.includes(r)).slice(0, people.length ? 4 : 12)].slice(0, 12)
  }, [q, index, players])
  return { results, load, failed, waiting: !players && !failed }
}
/** Four or more words, a question mark or a question word reads as a question. */
export const isQuestion = (q: string) => /\?/.test(q) || q.trim().split(/\s+/).length >= 4 || /^(who|what|which|how|compare|best|most|highest|lowest|build)\b/i.test(q.trim())
