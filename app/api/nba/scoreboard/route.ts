import { NextResponse } from 'next/server'
import { fetchLive } from '@/lib/live/fetch'
import { LIVE_SOURCES, normalizeScoreboard } from '@/lib/live/nba'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { body, status } = await fetchLive(LIVE_SOURCES.scoreboard, normalizeScoreboard, 20)
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'public, s-maxage=20, stale-while-revalidate=60' } })
}
