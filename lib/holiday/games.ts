// Small helpers the holiday page uses in the browser and in tests. No data files here.
import type { LiveGame, LiveTeam } from '@/lib/live/nba'

export const pair = (g: LiveGame) => `${g.away.tricode}-${g.home.tricode}`
export const nick = (t: LiveTeam) => (t.name.endsWith('Trail Blazers') ? 'Trail Blazers' : t.name.split(' ').at(-1) || t.tricode)
export const tip = (iso: string | null) => (iso ? `${new Date(iso).toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' })} ET` : 'Time not set')
/** Newer answers replace stored games. A finished game never goes back to live because of an older answer. */
export function overlay(stored: LiveGame[], fresh: LiveGame[]): LiveGame[] {
  const by = new Map(fresh.map((g) => [g.gameId, g]))
  return stored.map((g) => { const n = by.get(g.gameId); return n && !(g.status === 'final' && n.status !== 'final') ? n : g })
}
/** Everything a scoreboard answer knows. `games` drops last night's finished games at midnight; `recent` keeps them. */
export const answered = (data: { games?: LiveGame[]; recent?: LiveGame[] } | null | undefined): LiveGame[] => data?.recent ?? data?.games ?? []
/** The one on now, else the next to start, else the first of the day. */
export const leadOf = (l: LiveGame[]): LiveGame | undefined => l.find((g) => g.status === 'live') ?? l.find((g) => g.status === 'scheduled' && g.startUtc) ?? l[0]
/** A plain sentence from the score alone, for games nobody has written up. */
export function recap(g: LiveGame): string | null {
  if (g.status !== 'final' || g.home.score === null || g.away.score === null || g.home.score === g.away.score) return null
  const [w, l] = g.home.score > g.away.score ? [g.home, g.away] : [g.away, g.home]
  const by = w.score! - l.score!, extra = Math.max(w.periods.length, l.periods.length) - 4
  const best = w.periods.slice(0, 4).map((p, i) => ({ q: i, a: p ?? 0, b: l.periods[i] ?? 0 })).sort((x, y) => (y.a - y.b) - (x.a - x.b))[0]
  return `The ${nick(w)} won by ${by}${extra > 0 ? ' in overtime' : ''}.${best && best.a > best.b ? ` Their best quarter was the ${['first', 'second', 'third', 'fourth'][best.q]}, ${best.a}–${best.b}.` : ''}`
}
