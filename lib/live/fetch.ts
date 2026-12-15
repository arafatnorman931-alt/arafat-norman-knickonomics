// Server-side fetch with a short shared cache and a last-good fallback held in memory.
const lastGood = new Map<string, { data: unknown; fetchedAt: string }>()

export async function fetchLive<T>(url: string, normalize: (json: any) => T, revalidateSeconds: number) {
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', Referer: 'https://www.nba.com/', 'User-Agent': 'Champonomics/1.0 (+https://github.com/arafatnorman931-alt/arafat-norman-knickonomics)' },
      next: { revalidate: revalidateSeconds },
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) throw new Error(`NBA responded ${res.status}`)
    const data = normalize(await res.json())
    const fetchedAt = new Date().toISOString()
    lastGood.set(url, { data, fetchedAt })
    return { body: { data, fetchedAt, source: url, stale: false }, status: 200 }
  } catch (err) {
    const prev = lastGood.get(url)
    if (prev) return { body: { data: prev.data as T, fetchedAt: prev.fetchedAt, source: url, stale: true, error: (err as Error).message }, status: 200 }
    return { body: { data: null, fetchedAt: null, source: url, stale: true, error: (err as Error).message }, status: 503 }
  }
}
