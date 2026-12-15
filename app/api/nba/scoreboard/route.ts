import { NextResponse } from 'next/server'
import { fetchLive } from '@/lib/live/fetch'
import { LIVE_SOURCES, easternDate, normalizeScoreboard, scoreboardFromSchedule } from '@/lib/live/nba'

export const dynamic = 'force-dynamic'

export async function GET() {
  const live = await fetchLive(LIVE_SOURCES.scoreboard, normalizeScoreboard, 20)
  if (live.status === 200 && !live.body.stale) {
    return NextResponse.json(live.body, { headers: { 'Cache-Control': 'public, s-maxage=20, stale-while-revalidate=60' } })
  }
  // Live feed refused or down: fall back to today's games from the schedule feed, marked delayed.
  try {
    const res = await fetch(LIVE_SOURCES.schedule, { cache: 'no-store', headers: { Accept: 'application/json', Referer: 'https://www.nba.com/' }, signal: AbortSignal.timeout(20_000) })
    if (!res.ok) throw new Error(`schedule ${res.status}`)
    const data = scoreboardFromSchedule(await res.json(), easternDate())
    return NextResponse.json(
      { data, fetchedAt: new Date().toISOString(), source: LIVE_SOURCES.schedule, stale: true, error: `Live feed unavailable (${live.body.error}); scores from the schedule feed, which updates less often` },
      { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } },
    )
  } catch (err) {
    return NextResponse.json(live.body.data ? live.body : { ...live.body, error: `${live.body.error}; ${(err as Error).message}` }, { status: live.body.data ? 200 : 503 })
  }
}
