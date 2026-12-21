import { NextResponse } from 'next/server'
import { boxscore } from '@/lib/live/feed'
import { fetchFeed } from '@/lib/live/fetch'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params
  if (!/^\d{1,12}$/.test(gameId)) return NextResponse.json({ error: 'Invalid game id' }, { status: 400 })
  const { body, status } = await fetchFeed('stats', { 'game_ids[]': gameId, per_page: 100 }, boxscore, 30, 'all-star')
  return NextResponse.json(body, { status, headers: { 'Cache-Control': status === 200 ? 'public, s-maxage=15, stale-while-revalidate=30' : 'public, s-maxage=30' } })
}
