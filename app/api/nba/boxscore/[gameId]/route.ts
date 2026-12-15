import { NextResponse } from 'next/server'
import { fetchLive } from '@/lib/live/fetch'
import { LIVE_SOURCES, normalizeBoxscore } from '@/lib/live/nba'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params
  if (!/^\d{10}$/.test(gameId)) return NextResponse.json({ error: 'Invalid game id' }, { status: 400 })
  const { body, status } = await fetchLive(LIVE_SOURCES.boxscore(gameId), normalizeBoxscore, 20)
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'public, s-maxage=20, stale-while-revalidate=60' } })
}
