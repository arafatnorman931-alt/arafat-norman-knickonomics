// Forbes estimates for all 30 teams since 2015–16, and franchise sales.
import json from '@/data/finance/forbes.json'
import { toNow } from '@/lib/cpi'
import type { Source } from '@/lib/data-labels'
import { FORBES_LISTS, FRANCHISES } from '@/lib/franchises'
import { seasonForEndYear } from '@/lib/salary-cap'
import attendance from '@/data/history/attendance.json'

const M = 1_000_000
export type ForbesRow = { end: number; season: string; list: string; value: number; revenue: number; operating: number }
const LISTS: Record<number, string> = { 2016: 'February 2017', 2017: 'February 2018', 2018: 'February 2019', 2019: 'February 2020', 2020: 'February 2021', 2021: 'October 2021', 2022: 'October 2022', 2023: 'October 2023', 2024: 'October 2024', 2025: 'October 2025', 2026: 'October 2026' }
export const FORBES_SOURCES: Source[] = [
  { label: 'Forbes NBA valuations', url: 'https://www.forbes.com/nba-valuations/list/' }, FORBES_LISTS['2025–26'].source,
  { label: 'Past lists collected by Zachary Keller', url: 'https://github.com/kellerzachary117/nba-franchise-valuation' },
]
export const FORBES: Record<string, ForbesRow[]> = Object.fromEntries(FRANCHISES.map((t) => {
  const past = (json.teams as unknown as Record<string, [number, number, number, number][]>)[t.abbr].map(([end, v, r, o]) => ({ end, season: seasonForEndYear(end), list: LISTS[end], value: v * M, revenue: r * M, operating: o * M })), now = t.forbes['2025–26']
  return [t.abbr, now ? [...past, { end: 2026, season: '2025–26', list: LISTS[2026], value: now.value, revenue: now.revenue, operating: now.operatingIncome }] : past]
}))
/** Home attendance by season, as published. Tickets counted, not ticket money. */
export const CROWDS: Record<string, { season: string; total: number; games: number; of: number }[]> = Object.fromEntries(Object.entries(attendance.teams as unknown as Record<string, Record<string, [number, number, number]>>).map(([t, l]) => [t, Object.entries(l).map(([y, [games, total, of]]) => ({ season: seasonForEndYear(Number(y)), total, games, of }))]))

const LIST: Source = { label: 'Central Oregon Daily: most expensive NBA sales', url: 'https://www.centraloregondaily.com/sports/the-most-expensive-sales-of-nba-teams-ever/article_3dcdeb32-e4f3-5362-b626-a0baba08d638.html' }
export type Sale = { abbr: string; year: number; buyer: string; price: number; now: number | null; basis: string; source: Source; pending?: boolean }
const more: [string, number, string, number, string, Source?][] = [
  ['LAL', 1979, 'Jerry Buss', 67.5, 'Lakers, NHL Kings, the Forum and a ranch together', { label: 'Wikipedia, citing the New York Times (1979)', url: 'https://en.wikipedia.org/wiki/Jerry_Buss' }],
  ['POR', 2026, 'Tom Dundon group', 4250, 'Approximate valuation; approved March 30, 2026', { label: 'Alux: most expensive team sales', url: 'https://www.alux.com/most-expensive-sports-team-sales/' }],
  ['PHX', 2004, 'Robert Sarver', 401, 'Reported price'], ['PHX', 1987, 'Jerry Colangelo', 44.5, 'Reported price'], ['CHA', 2010, 'Michael Jordan', 275, 'Reported price for a majority stake'], ['HOU', 1993, 'Leslie Alexander', 85, 'Reported price'],
  ['LAC', 1981, 'Donald Sterling', 12.5, 'Reported price'], ['UTA', 1986, 'Larry H. Miller', 14, 'Reported price'], ['MIN', 1994, 'Glen Taylor', 88, 'Reported price'], ['ATL', 2004, 'Atlanta Spirit', 250, 'Reported price'], ['MIL', 1985, 'Herb Kohl', 18, 'Reported price'],
  ['WAS', 1964, 'Abe Pollin', 1.1, 'Reported price'], ['SAC', 1998, 'Maloof family', 156, 'Reported price'], ['GSW', 1995, 'Chris Cohan', 119, 'Reported price'], ['CLE', 1983, 'Gordon Gund', 20, 'Reported price'], ['BOS', 1983, 'Don Gaston, Paul Dupee and Alan Cohen', 15, 'Reported price'],
  ['MEM', 2012, 'Robert Pera', 350, 'Reported price'], ['MEM', 2001, 'Michael Heisley', 160, 'Reported price'], ['OKC', 2001, 'Howard Schultz', 200, 'Reported price, when the team was in Seattle'], ['NOP', 2012, 'Tom Benson', 338, 'Reported price'], ['BKN', 2010, 'Mikhail Prokhorov', 200, 'Reported price for a controlling stake'],
]
const cpiYear = (y: number) => (y < 1984 ? null : y)
const row = (abbr: string, year: number, buyer: string, price: number, basis: string, source: Source): Sale => ({ abbr, year, buyer, price, basis, source, now: cpiYear(year) ? toNow(price, year) : null })
export const SALES: Sale[] = [...FRANCHISES.flatMap((t) => t.acquisitions.filter((a) => a.price && a.source).map((a) => row(t.abbr, a.year, a.buyer, a.price!, a.basis, a.source!))), ...more.map(([t, y, b, p, basis, s]) => row(t, y, b, p * M, basis, s ?? LIST))].sort((a, b) => b.price - a.price)
/** Agreed but not approved, so it is never ranked with finished sales. */
export const PENDING_SALE: Sale = { abbr: 'LAL', year: 2026, buyer: 'Josh Kushner and Bob Iger', price: 12.5e9, now: 12.5e9, basis: 'Agreed in August 2026. Still waiting for the NBA Board of Governors', source: { label: 'Yahoo Sports, December 25, 2026', url: 'https://sports.yahoo.com/nba/articles/josh-kushner-attends-christmas-day-003952873.html' }, pending: true }

export const OTHER_REVENUE: { label: string; text: string; source: Source }[] = [
  { label: 'Sponsorship', text: 'Golden State took in about $150M from arena sponsorship and advertising in 2021–22 (Forbes estimate).', source: { label: 'Forbes, October 2022', url: 'https://www.forbes.com/sites/mikeozanian/2022/10/27/nba-team-values-2022-for-the-first-time-in-two-decades-the-top-spot-goes-to-a-franchise-thats-not-the-knicks-or-lakers/' } },
  { label: 'Premium seats', text: 'The same Warriors season brought in over $250M from premium seating (Forbes estimate).', source: { label: 'Forbes, October 2022', url: 'https://www.forbes.com/sites/mikeozanian/2022/10/27/nba-team-values-2022-for-the-first-time-in-two-decades-the-top-spot-goes-to-a-franchise-thats-not-the-knicks-or-lakers/' } },
  { label: 'Local broadcasting', text: 'The Lakers’ Time Warner Cable deal was reported at $5B over 25 years. The company disputed an earlier $3B figure.', source: { label: 'West Hawaii Today, October 2012', url: 'https://westhawaiitoday.com/2012/10/28/sports/dollar-sign-language-for-lakers/' } },
  { label: 'National broadcasting', text: 'The league’s $24B national TV deal started in 2016–17 and is shared by all teams.', source: { label: 'NBA.com: Morning Tip, 2017', url: 'https://www.nba.com/news/morning-tip-unintended-consequences-cba-free-agency-2017' } },
  { label: 'Tickets', text: 'Forbes puts the Mavericks’ gate receipts at $78M on its team page, counting club seats.', source: { label: 'Forbes: Dallas Mavericks', url: 'https://www.forbes.com/teams/dallas-mavericks/?list=nba-valuations' } },
]
