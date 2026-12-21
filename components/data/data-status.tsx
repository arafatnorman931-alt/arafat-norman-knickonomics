'use client'

import { useEffect, useState } from 'react'
import { StateBadge } from '@/components/data/state-badge'
import { fmtWhen, useProbe } from '@/components/data/data-stamp'
import { FAILED, UPDATE_LOG, categories, type State } from '@/lib/feeds/registry'

const panel = 'rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6'
const STATES: State[] = ['live', 'delayed', 'estimated', 'historical', 'unavailable']

export function DataStatus() {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => setNow(Date.now()), [])
  const { probe, failed } = useProbe()
  const ready = now !== null && (probe !== null || failed)
  const rows = categories(now ?? 0, probe)
  return (
    <div className="flex flex-col gap-6">
      <section className={panel} aria-labelledby="feed-h">
        <h2 id="feed-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Live feed check</h2>
        <p role="status" className="mt-2 text-sm text-slate-200">
          {!ready ? 'Checking the live feed…' : failed ? 'The site’s own status check did not answer. Reload to try again.' : !probe!.configured ? 'Not connected. The site needs a BALLDONTLIE API key before scores can load.' : probe!.scores.ok ? `Connected on the ${probe!.tier} plan. ${probe!.scores.games} games returned at ${fmtWhen(probe!.scores.fetchedAt)}.` : `Connected on the ${probe!.tier} plan, but the last request failed: ${probe!.scores.error}.`}
        </p>
        {ready && <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">{STATES.map((s) => <div key={s} className="rounded-xl bg-white/5 p-3"><dt><StateBadge state={s} /></dt><dd className="mt-2 text-2xl font-semibold tabular-nums">{rows.filter((r) => r.state === s).length}</dd></div>)}</dl>}
        <p className="mt-3 text-xs text-slate-400">Live: refreshed automatically within its window. Delayed: a real snapshot past its window. Estimated: calculated by an ABO model. Historical: finished seasons or annual disclosures. Unavailable: nothing is shown.</p>
      </section>

      <section className={panel} aria-labelledby="cat-h">
        <h2 id="cat-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Every category</h2>
        <ul className="mt-3 divide-y divide-white/10">
          {rows.map((r) => (
            <li key={r.id} className="grid gap-x-6 gap-y-2 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <div><a href={r.page} className="font-semibold underline-offset-4 hover:underline">{r.label}</a><div className="mt-1">{ready && <StateBadge state={r.state} />}</div></div>
              <dl className="grid gap-x-6 gap-y-1 text-sm text-slate-300 sm:grid-cols-2">
                <div><dt className="text-xs text-slate-400">Last successful update</dt><dd>{fmtWhen(r.updated)}</dd></div>
                <div><dt className="text-xs text-slate-400">Target · next refresh</dt><dd>{r.target} · {r.next}</dd></div>
                <div><dt className="text-xs text-slate-400">Coverage</dt><dd>{[r.players && `${r.players} players`, r.teams && `${r.teams} teams`].filter(Boolean).join(', ') || '—'}</dd></div>
                <div><dt className="text-xs text-slate-400">Source</dt><dd>{r.source ? <a className="underline underline-offset-4" href={r.source.url}>{r.source.label}</a> : '—'}</dd></div>
                <div><dt className="text-xs text-slate-400">Missing</dt><dd>{r.missing}</dd></div>
                <div><dt className="text-xs text-slate-400">Permission</dt><dd>{r.permission}</dd></div>
              </dl>
            </li>
          ))}
        </ul>
      </section>

      <section className={panel} aria-labelledby="log-h">
        <h2 id="log-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Update log</h2>
        {FAILED.length > 0 ? <ul className="mt-3 space-y-1 text-sm text-amber-200">{FAILED.map((f) => <li key={f.id}>{f.id} failed: {f.error}. Showing data from {fmtWhen(f.lastSuccess ?? null)}.</li>)}</ul> : <p className="mt-3 text-sm text-slate-300">No failed feed on record.</p>}
        <ol className="mt-3 divide-y divide-white/5 text-sm">{UPDATE_LOG.slice(0, 30).map((l) => <li key={l.at + l.feed} className="flex flex-wrap gap-x-4 gap-y-1 py-2"><span className="w-44 shrink-0 text-slate-400">{fmtWhen(l.at)}</span><span className={l.ok ? '' : 'text-amber-200'}>{l.ok ? 'Updated' : 'Failed'}: {l.note}</span></li>)}</ol>
      </section>
    </div>
  )
}
