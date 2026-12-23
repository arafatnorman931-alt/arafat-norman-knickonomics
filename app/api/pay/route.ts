// Read-only: every salary on file for one player name.
import { ALL } from '@/lib/salary/history'
import { fold } from '@/lib/players/search.mjs'

const by = new Map<string, typeof ALL>()
for (const r of ALL) { const k = fold(r.name), l = by.get(k); if (l) l.push(r); else by.set(k, [r]) }

export function GET(req: Request) {
  const name = (new URL(req.url).searchParams.get('name') ?? '').slice(0, 60)
  const rows = [...(by.get(fold(name.trim())) ?? [])].sort((a, b) => a.year - b.year)
  return Response.json(rows, { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=86400' } })
}
