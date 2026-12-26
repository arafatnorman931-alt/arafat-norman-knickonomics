import { NextResponse } from 'next/server'
import { STORED, scoreboard, toLiveGame } from '@/lib/live/feed'
import { fetchFeed } from '@/lib/live/fetch'
import { easternDate } from '@/lib/live/nba'

export const dynamic = 'force-dynamic'

export async function GET() {
  const today = easternDate()
  const yesterday = easternDate(new Date(Date.now() - 86_400_000))
  const { body, status } = await fetchFeed('games', { 'dates[]': [yesterday, today], per_page: 100 }, scoreboard(today), 30)
  if (!body.data && STORED.updatedAt) {
    // Feed down: show the last stored results for today, clearly marked delayed.
    const games = STORED.games.filter((g) => g.date === today).map(toLiveGame)
    if (games.length) return NextResponse.json({ ...body, data: { gameDate: today, games }, fetchedAt: STORED.updatedAt }, { headers: { 'Cache-Control': 'public, s-maxage=30' } })
  }
  return NextResponse.json(body, { status, headers: { 'Cache-Control': status === 200 && body.stale ? 'public, s-maxage=1' : status === 200 ? 'public, s-maxage=15, stale-while-revalidate=30' : 'public, s-maxage=30' } })
}
