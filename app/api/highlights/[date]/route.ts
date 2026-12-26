import { NextResponse } from 'next/server'
import { isDay, readChannel, showDay } from '@/lib/highlights/store'
import { scoreboard } from '@/lib/live/feed'
import { fetchFeed } from '@/lib/live/fetch'
import { easternDate } from '@/lib/live/nba'

export const dynamic = 'force-dynamic'

export async function GET(_: Request, { params }: { params: Promise<{ date: string }> }) {
  const { date } = await params
  if (!isDay(date)) return NextResponse.json({ error: 'No games are on file for that date.' }, { status: 404 })
  const today = easternDate(), yesterday = easternDate(new Date(Date.now() - 86_400_000)), recent = date === today || date === yesterday
  if (!recent) return NextResponse.json(showDay(date), { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=86400' } })
  // The same request as /api/nba/scoreboard, so both share one cached answer and the free limit holds.
  const [scores] = await Promise.all([fetchFeed('games', { 'dates[]': [yesterday, today], per_page: 100 }, scoreboard(today), 30), readChannel()])
  return NextResponse.json({ ...showDay(date, scores.body.data?.recent), stale: scores.body.stale }, { headers: { 'Cache-Control': `public, s-maxage=${scores.body.stale ? 1 : 15}` } })
}
