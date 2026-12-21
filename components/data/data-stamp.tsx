'use client'

import { useEffect, useState } from 'react'
import { StateBadge } from '@/components/data/state-badge'
import { categories, type LiveProbe } from '@/lib/feeds/registry'
import { LEAGUE_SEASON } from '@/lib/league/store'

export const fmtWhen = (iso: string | null) => {
  if (!iso) return '—'
  const dayOnly = iso.length === 10
  return new Date(dayOnly ? iso + 'T12:00:00Z' : iso).toLocaleString('en-US', dayOnly ? { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' } : { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York', timeZoneName: 'short' })
}
/** Really checks the live feed; null until the answer arrives or if the check fails. */
export function useProbe(enabled = true) {
  const [probe, setProbe] = useState<LiveProbe | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!enabled) return
    let alive = true
    fetch('/api/status').then((r) => r.json()).then((j) => alive && setProbe(j)).catch(() => alive && setFailed(true))
    return () => { alive = false }
  }, [enabled])
  return { probe, failed }
}

/** Status, date, source, next refresh and gaps for the data behind a page. */
export function DataStamp({ ids, className = '' }: { ids: string[]; className?: string }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => setNow(Date.now()), [])
  const { probe } = useProbe(ids.includes('scores'))
  const rows = categories(now ?? 0, probe).filter((c) => ids.includes(c.id))
  return (
    <details className={`group rounded-xl border border-white/15 bg-slate-950/80 text-sm ${className}`}>
      <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2">
        <span className="font-medium">Data status · {LEAGUE_SEASON}</span>
        {rows.map((r) => <span key={r.id} className="flex items-center gap-1.5 text-xs text-slate-300">{now === null ? null : <StateBadge state={r.state} />}{r.label}</span>)}
      </summary>
      <ul className="divide-y divide-white/10 border-t border-white/10 px-4">
        {rows.map((r) => (
          <li key={r.id} className="py-3">
            <p className="font-medium">{r.label}</p>
            <dl className="mt-1 grid gap-x-6 gap-y-1 text-xs text-slate-300 sm:grid-cols-2">
              <div><dt className="inline text-slate-400">Last update: </dt><dd className="inline">{fmtWhen(r.updated)}</dd></div>
              <div><dt className="inline text-slate-400">Next refresh: </dt><dd className="inline">{r.next}</dd></div>
              <div><dt className="inline text-slate-400">Source: </dt><dd className="inline">{r.source ? <a className="underline underline-offset-4" href={r.source.url}>{r.source.label}</a> : '—'}</dd></div>
              <div><dt className="inline text-slate-400">Covers: </dt><dd className="inline">{[r.players && `${r.players} players`, r.teams && `${r.teams} teams`].filter(Boolean).join(', ') || '—'}</dd></div>
              <div className="sm:col-span-2"><dt className="inline text-slate-400">Not covered: </dt><dd className="inline">{r.missing}</dd></div>
            </dl>
          </li>
        ))}
        <li className="py-3 text-xs"><a className="underline underline-offset-4" href="/data-status">See every feed on the Data Status page</a></li>
      </ul>
    </details>
  )
}
