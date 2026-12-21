import { NextResponse } from 'next/server'
import { feedConfig } from '@/lib/feeds/balldontlie.mjs'
import { scoreboard } from '@/lib/live/feed'
import { fetchFeed } from '@/lib/live/fetch'
import { easternDate } from '@/lib/live/nba'

export const dynamic = 'force-dynamic'

/** Really asks the feed (through the same shared cache as the scoreboard). Never returns the key. */
export async function GET() {
  const { configured, tier } = feedConfig()
  const today = easternDate()
  const { body } = await fetchFeed('games', { 'dates[]': [easternDate(new Date(Date.now() - 86_400_000)), today], per_page: 100 }, scoreboard(today), 30)
  return NextResponse.json({ checkedAt: new Date().toISOString(), configured, tier: configured ? tier : null, scores: { ok: !!body.data && !body.stale, games: body.data?.games.length ?? null, fetchedAt: body.fetchedAt, error: body.error ?? null } }, { headers: { 'Cache-Control': 'public, s-maxage=15' } })
}
