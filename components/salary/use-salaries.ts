'use client'
import { useEffect, useState } from 'react'

const cache = new Map<string, unknown>()
/** Loads one of the static salary lists when it is first needed. */
export function useSalaries<T>(key: string | null): { data: T | null; failed: boolean; retry: () => void } {
  const [state, set] = useState<{ key: string | null; data: T | null; failed: boolean }>({ key: null, data: null, failed: false })
  const [n, again] = useState(0)
  useEffect(() => {
    if (!key) return
    if (cache.has(key)) { set({ key, data: cache.get(key) as T, failed: false }); return }
    let on = true
    fetch(key).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() }).then((d: T) => { cache.set(key, d); if (on) set({ key, data: d, failed: false }) }).catch(() => on && set({ key, data: null, failed: true }))
    return () => { on = false }
  }, [key, n])
  const mine = state.key === key
  return { data: mine ? state.data : null, failed: mine && state.failed, retry: () => again((x) => x + 1) }
}
