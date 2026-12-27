// Server-only: one day of games with their official NBA reels, ABO's record events and any written note.
import 'server-only'
import feedJson from '@/data/media/feed.json'
import reelsJson from '@/data/highlights/reels.json'
import lineupsJson from '@/data/highlights/lineups.json'
import { FEEDS, parseFeed, reelFor, reels } from '@/lib/media-feeds.mjs'
import { STORIES } from '@/lib/holiday/holidays'
import { nick, overlay, pair } from '@/lib/holiday/games'
import { STORED, toLiveGame } from '@/lib/live/feed'
import type { LiveGame } from '@/lib/live/nba'
import { franchiseAbbr, nbaPersonId } from '@/lib/media'
import { EVENTS, eventCard, NOW, varied } from '@/lib/records/store'
import { expected, toStar, type Star } from '@/lib/highlights/stars'
import { LEAGUE_ROWS } from '@/lib/league/store'
import type { Reel, ShowDay, ShowGame } from '@/lib/highlights/types'

type Item = { v: string; title: string; at: string; source: string }
const kept = new Map<string, Item>((reelsJson.items as Item[]).map((i) => [i.v, i]))
export const DAYS = [...new Set(STORED.games.map((g) => g.date))].sort()
export const isDay = (d: string) => /^\d{4}-\d\d-\d\d$/.test(d) && d >= DAYS[0] && d <= DAYS[DAYS.length - 1]

/** Reads the NBA channel's public feed, at most every five minutes for everyone together. What it has seen stays in memory. */
let rest = 0
export async function readChannel(): Promise<void> {
  if (Date.now() < rest) return
  try {
    const r = await fetch(FEEDS[0].url, { next: { revalidate: 300 }, signal: AbortSignal.timeout(6_000) })
    if (!r.ok) throw new Error(String(r.status))
    for (const i of parseFeed(await r.text(), FEEDS[0]) as Item[]) kept.set(i.v, i)
    rest = Date.now() + 30_000
  } catch { rest = Date.now() + 60_000 }
}
/** Every video the site knows of, the newest channel reading included. */
export const videos = (): Item[] => [...new Map([...(feedJson.items as Item[]), ...kept.values()].map((i) => [i.v, i])).values()]
const slim = (r: { v: string; title: string } | null): Reel | null => (r ? { id: r.v, title: r.title } : null)

const PICKED = lineupsJson.games as Record<string, { date: string; away: string | null; home: string | null }>
const BY_NBA = new Map(LEAGUE_ROWS.flatMap((r) => { const id = r.nbaId ?? nbaPersonId(r.id); return id ? [[String(id), r] as const] : [] }))
/** Each team's best player for this game: from its lineup once that is out, else the best one expected to play. */
export const starsFor = (g: LiveGame): (Star | null)[] => (['away', 'home'] as const).map((side) => {
  const named = BY_NBA.get(PICKED[g.gameId]?.[side] ?? ''), r = named ?? expected(LEAGUE_ROWS, g[side].tricode)
  return r ? toStar(r, !!named) : null
})

export function showDay(date: string, fresh: LiveGame[] = []): ShowDay {
  const stored = STORED.games.filter((g) => g.date === date).map(toLiveGame), mine = fresh.filter((g) => g.date === date)
  const games = [...overlay(stored, mine), ...mine.filter((g) => !stored.some((s) => s.gameId === g.gameId))].sort((a, b) => (a.startUtc ?? '9').localeCompare(b.startUtc ?? '9') || a.gameId.localeCompare(b.gameId))
  const list = reels([...kept.values()]), notes = STORIES[date] ?? {}, events = EVENTS.filter((e) => e.d === date && e.s >= 34 && e.p === 0)
  return {
    date,
    games: games.map((g): ShowGame => {
      const key = { date, away: nick(g.away), home: nick(g.home) }, after = notes[pair(g)], teams = [g.away.tricode, g.home.tricode]
      return {
        ...g, video: slim(reelFor(list, key)), extended: slim(reelFor(list, key, true)),
        note: g.status === 'final' && after ? { title: after.title, source: after.source } : null,
        records: g.status === 'final' ? varied(events.filter((e) => teams.includes(franchiseAbbr(e.t) ?? e.t)), 3).map((e) => ((c) => ({ id: e.id, title: c.title, href: c.href }))(eventCard(e))) : [],
        stars: g.statusText === 'Postponed' || (g.status === 'final' && date < NOW.through) ? [] : starsFor(g),
      }
    }),
  }
}
/** Today once the first game has started, otherwise the last day with a finished game. */
export function openingDay(today: string, now = Date.now()): string {
  if (STORED.games.some((g) => g.date === today && (g.state !== 'scheduled' || (g.startUtc && Date.parse(g.startUtc) <= now)))) return today
  return STORED.games.reduce((m, g) => (g.state === 'final' && g.date > m && g.date <= today ? g.date : m), '') || today
}
