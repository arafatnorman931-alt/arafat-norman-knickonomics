import { NextResponse } from 'next/server'
import { cast, totals, validVote, validVoter, votesReady } from '@/lib/trades/votes'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const hits = new Map<string, { n: number; since: number }>()
/** Per visitor, per server instance. */
function tooMany(req: Request) {
  const key = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown', now = Date.now(), h = hits.get(key)
  if (hits.size > 5000) hits.clear()
  if (!h || now - h.since > 60_000) { hits.set(key, { n: 1, since: now }); return false }
  return ++h.n > 30
}
const say = (body: object, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const off = () => say({ connected: false })
export async function GET(req: Request) {
  if (!votesReady()) return off()
  const poll = new URL(req.url).searchParams.get('poll')
  if (!validVote(poll)) return say({ error: 'No such question.' }, 404)
  try { return say({ connected: true, totals: await totals(poll) }) } catch (e) { console.error('votes read failed', e instanceof Error ? e.message : e); return say({ error: 'Totals could not be loaded.' }, 502) }
}
export async function POST(req: Request) {
  if (!votesReady()) return off()
  if (tooMany(req)) return say({ error: 'Too many votes at once. Wait a minute.' }, 429)
  const raw = await req.text(); if (raw.length > 500) return say({ error: 'Too long.' }, 413)
  let b: { poll?: unknown; voter?: unknown; choice?: unknown }
  try { b = JSON.parse(raw) } catch { return say({ error: 'Could not be read.' }, 400) }
  const choice = b?.choice ?? null
  if (!b || !validVote(b.poll, choice) || !validVoter(b.voter)) return say({ error: 'That vote is not valid.' }, 400)
  try { await cast(b.poll, b.voter, choice as string | null); return say({ connected: true, totals: await totals(b.poll) }) } catch (e) { console.error('vote failed', e instanceof Error ? e.message : e); return say({ error: 'Your vote could not be saved.' }, 502) }
}
