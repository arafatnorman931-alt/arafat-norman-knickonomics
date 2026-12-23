import { NextResponse } from 'next/server'
import { ask } from '@/lib/ask/answer'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const LIMIT = 40, WINDOW = 60_000, hits = new Map<string, { n: number; since: number }>()
/** Per visitor, per server instance: enough to stop a runaway script. */
function tooMany(key: string) {
  const now = Date.now(), h = hits.get(key)
  if (hits.size > 5000) hits.clear()
  if (!h || now - h.since > WINDOW) { hits.set(key, { n: 1, since: now }); return false }
  return ++h.n > LIMIT
}
/** Read-only. The question is matched against fixed rules; nothing from it is ever run as code or a query. */
export async function POST(req: Request) {
  if (tooMany(req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown')) return NextResponse.json({ error: 'Too many questions at once. Wait a minute and try again.' }, { status: 429, headers: { 'Retry-After': '60' } })
  const raw = await req.text()
  if (raw.length > 8000) return NextResponse.json({ error: 'That question is too long.' }, { status: 413 })
  let body: { q?: unknown; context?: unknown }
  try { body = JSON.parse(raw) } catch { return NextResponse.json({ error: 'The question could not be read.' }, { status: 400 }) }
  if (!body || typeof body.q !== 'string') return NextResponse.json({ error: 'Type a question first.' }, { status: 400 })
  try { return NextResponse.json(ask(body.q, body.context), { headers: { 'Cache-Control': 'no-store' } }) } catch (e) { console.error('ask failed', e); return NextResponse.json({ error: 'That question broke something here. Try wording it another way.' }, { status: 500 }) }
}
