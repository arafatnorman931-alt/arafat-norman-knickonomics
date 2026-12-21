import { NextResponse } from 'next/server'
import { schedule } from '@/lib/live/feed'
import { fetchFeed } from '@/lib/live/fetch'
import { easternDate } from '@/lib/live/nba'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { body, status } = await fetchFeed('games', { start_date: easternDate(), end_date: easternDate(new Date(Date.now() + 6 * 86_400_000)), per_page: 100 }, schedule, 3600)
  return NextResponse.json(body, { status, headers: { 'Cache-Control': status === 200 ? 'public, s-maxage=1800, stale-while-revalidate=3600' : 'public, s-maxage=60' } })
}
