import { FEEDS, parseFeed } from '@/lib/media-feeds.mjs'
export const revalidate = 900
export async function GET() {
  const out = await Promise.all(FEEDS.map(async (f) => { try { const r = await fetch(f.url, { signal: AbortSignal.timeout(8000), next: { revalidate: 900 } }); if (!r.ok) return { id: f.id, error: `HTTP ${r.status}` }; return { id: f.id, items: parseFeed(await r.text(), f).slice(0, 3) } } catch (e) { return { id: f.id, error: (e as Error).message.slice(0, 120) } } }))
  return Response.json(out)
}
