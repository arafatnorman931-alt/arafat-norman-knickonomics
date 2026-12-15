import { NextResponse } from 'next/server'
import { LIVE_SOURCES, normalizeSchedule } from '@/lib/live/nba'

export const dynamic = 'force-dynamic'

// The full-season schedule file is large, so it is not put in the data cache; the filtered week
// is cached at the edge for an hour instead.
export async function GET() {
  try {
    const res = await fetch(LIVE_SOURCES.schedule, { cache: 'no-store', headers: { Accept: 'application/json', Referer: 'https://www.nba.com/' }, signal: AbortSignal.timeout(20_000) })
    if (!res.ok) throw new Error(`NBA responded ${res.status}`)
    const today = new Date()
    today.setUTCHours(0, 0, 0, 0)
    const data = normalizeSchedule(await res.json(), today.toISOString(), 7)
    return NextResponse.json({ data, fetchedAt: new Date().toISOString(), source: LIVE_SOURCES.schedule, stale: false }, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=21600' } })
  } catch (err) {
    return NextResponse.json({ data: null, fetchedAt: null, source: LIVE_SOURCES.schedule, stale: true, error: (err as Error).message }, { status: 503 })
  }
}
