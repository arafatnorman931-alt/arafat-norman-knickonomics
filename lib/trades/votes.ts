// Server-only: reads and writes Trade Watch votes. The key stays on the server and can only call two functions.
import { SITUATIONS, live } from '@/lib/trades/view'
import { clubs } from '@/lib/trades/data'

// Supabase's Connect screen copies the NEXT_PUBLIC_ names, so both spellings work.
const conf = () => { const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/(rest\/v1\/?)?$/, ''), key = (process.env.SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '').trim(); return /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) && key ? { url, key } : null }
export const votesReady = () => conf() !== null
const SOLUTIONS = new Set(['role-up', 'role-down', 'talk', 'scheme', 'hold', 'trade', 'buyout', 'extend'])
/** Only questions the site is asking right now, and only answers it could offer. */
export function validVote(poll: unknown, choice?: unknown): poll is string {
  const m = typeof poll === 'string' ? poll.match(/^(solution|trade)-(.+)$/) : null, s = m && SITUATIONS.find((x) => x.slug === m[2])
  if (!m || !s || !live(s)) return false
  if (choice === undefined || choice === null) return true
  return typeof choice === 'string' && (m[1] === 'solution' ? SOLUTIONS.has(choice) : choice === 'none' || (clubs.has(choice) && choice !== s.team))
}
export const validVoter = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v)
async function call(fn: string, body: object): Promise<Response> {
  const c = conf(); if (!c) throw new Error('not connected')
  const r = await fetch(`${c.url}/rest/v1/rpc/${fn}`, { method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(6000), headers: { apikey: c.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (!r.ok) throw new Error(`votes ${fn}: ${r.status}`)
  return r
}
export const cast = async (poll: string, voter: string, choice: string | null) => { await call('trade_vote_cast', { p_poll: poll, p_voter: voter, p_choice: choice }) }
export async function totals(poll: string): Promise<Record<string, number>> { const l = (await (await call('trade_vote_totals', { p_poll: poll })).json()) as { choice: string; votes: number }[]; return Object.fromEntries(l.map((x) => [x.choice, Number(x.votes)])) }
