// Server-side reads of the live feed: one shared short cache for all visitors (so traffic never
// multiplies requests), a last-good copy in memory, and no request at all without an API key.
import 'server-only'
import { BDL_SOURCE, allows, explain, feedConfig, url } from '@/lib/feeds/balldontlie.mjs'
import type { Envelope } from '@/lib/live/nba'

type Tier = 'free' | 'all-star' | 'goat'
type Body<T> = Omit<Envelope<T | null>, 'fetchedAt'> & { fetchedAt: string | null }
const lastGood = new Map<string, { data: unknown; fetchedAt: string }>()

export async function fetchFeed<T>(path: string, params: Record<string, unknown>, normalize: (json: any) => T, revalidate: number, needs: Tier = 'free'): Promise<{ body: Body<T>; status: number }> {
  const cfg = feedConfig()
  const down = (error: string): { body: Body<T>; status: number } => ({ body: { data: null, fetchedAt: null, source: BDL_SOURCE.url, stale: true, error }, status: 503 })
  if (!cfg.configured) return down('live feed not connected yet')
  if (!allows(cfg.tier, needs)) return down(`needs the ${needs === 'goat' ? 'GOAT' : 'ALL-STAR'} plan of the live feed`)
  const target = url(path, params)
  try {
    const res = await fetch(target, { headers: { Authorization: cfg.key, Accept: 'application/json' }, next: { revalidate }, signal: AbortSignal.timeout(10_000) })
    if (!res.ok) throw new Error(explain(res.status))
    const data = normalize(await res.json())
    // A cached response keeps its original Date header, so the time shown is when the feed answered.
    const answered = Date.parse(res.headers.get('date') ?? '')
    const fetchedAt = new Date(Number.isFinite(answered) ? answered : Date.now()).toISOString()
    lastGood.set(target, { data, fetchedAt })
    // While the feed is failing the shared cache keeps serving its last answer: call that delayed.
    const stale = Date.now() - Date.parse(fetchedAt) > Math.max(120_000, revalidate * 3000)
    return { body: { data, fetchedAt, source: BDL_SOURCE.url, stale, ...(stale ? { error: 'the feed has not answered recently' } : {}) }, status: 200 }
  } catch (err) {
    const error = (err as Error).name === 'TimeoutError' ? 'the feed did not answer in time' : (err as Error).message
    const prev = lastGood.get(target)
    if (prev) return { body: { data: prev.data as T, fetchedAt: prev.fetchedAt, source: BDL_SOURCE.url, stale: true, error }, status: 200 }
    return down(error)
  }
}
