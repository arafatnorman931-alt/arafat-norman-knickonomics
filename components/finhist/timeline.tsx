'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { HistoryPhoto } from '@/components/finhist/photo'
import { Sources } from '@/components/finhist/shell'
import { Tabs } from '@/components/salary/parts'
import { EVENTS, KINDS, type EventKind } from '@/lib/finhist/events'

export function Timeline() {
  const [kind, setKind] = useState<'All' | EventKind>('All'), [open, setOpen] = useState<string[]>(['salary-cap-1983'])
  useEffect(() => {
    const go = () => { const h = window.location.hash.slice(1); if (EVENTS.some((e) => e.slug === h)) { setKind('All'); setOpen((o) => [...new Set([...o, h])]); requestAnimationFrame(() => document.getElementById(h)?.scrollIntoView()) } }
    go(); window.addEventListener('hashchange', go); return () => window.removeEventListener('hashchange', go)
  }, [])
  const list = EVENTS.filter((e) => kind === 'All' || e.kinds.includes(kind)), all = list.every((e) => open.includes(e.slug))
  return (
    <>
      <Tabs tabs={[['All', 'All'], ...KINDS.map((k): [EventKind, string] => [k, k])]} value={kind} onChange={setKind} label="Kind of event" />
      <p className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-300"><span role="status">{list.length} events, oldest first.</span><button type="button" onClick={() => setOpen(all ? [] : list.map((e) => e.slug))} className="min-h-11 underline underline-offset-4">{all ? 'Close all' : 'Open all'}</button></p>
      <ol className="mt-4 border-l-2 border-white/15 pl-5 md:pl-8">{list.map((e) => { const on = open.includes(e.slug); return (
        <li key={e.slug} id={e.slug} className="relative scroll-mt-24 pb-6">
          <span aria-hidden="true" className="absolute -left-[27px] top-6 size-3 rounded-full border-2 border-slate-950 bg-[var(--team-accent)] md:-left-[39px]" />
          <article className="rounded-2xl border border-white/15 bg-slate-950/80">
            <h2><button type="button" aria-expanded={on} aria-controls={`${e.slug}-b`} onClick={() => setOpen((o) => (on ? o.filter((x) => x !== e.slug) : [...o, e.slug]))} className="flex w-full items-start gap-4 rounded-2xl p-4 text-left hover:bg-white/5 md:p-6">
              <span className="min-w-0 flex-1"><span className="block text-sm text-[var(--team-accent)]">{e.date}</span><span className="mt-1 block text-xl font-semibold leading-tight md:text-2xl">{e.title}</span><span className="mt-1.5 block text-slate-300">{e.short}</span></span>
              {e.figure && <span className="hidden shrink-0 text-right sm:block"><span className="block text-2xl font-bold tabular-nums md:text-3xl">{e.figure[0]}</span><span className="block max-w-40 text-xs text-slate-400">{e.figure[1]}</span></span>}
              <span aria-hidden="true" className={`mt-1 text-xl text-slate-400 transition-transform motion-reduce:transition-none ${on ? 'rotate-90' : ''}`}>›</span>
            </button></h2>
            {on && <div id={`${e.slug}-b`} className="px-4 pb-5 md:px-6 md:pb-6">
              <div className={e.photo ? 'grid gap-5 md:grid-cols-[minmax(0,1fr)_260px]' : ''}>
                <div>
                  {e.figure && <p className="mb-3 sm:hidden"><span className="text-3xl font-bold tabular-nums">{e.figure[0]}</span> <span className="text-sm text-slate-400">{e.figure[1]}</span></p>}
                  <h3 className="font-semibold">What happened</h3><ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-slate-300">{e.facts.map((f) => <li key={f}>{f}</li>)}</ul>
                  <h3 className="mt-4 font-semibold">Why</h3><p className="mt-1 text-slate-300">{e.why}</p>
                  <h3 className="mt-4 font-semibold">Who</h3><p className="mt-1 text-slate-300">{e.who}</p>
                </div>
                {e.photo && <HistoryPhoto id={e.photo} ratio="4 / 5" className="max-w-[260px]" />}
              </div>
              <h3 className="mt-5 font-semibold">What it changed</h3>
              <dl className="mt-2 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">{([['Players', e.effects.players], ['Owners', e.effects.owners], ['Teams', e.effects.teams], ['Competitive balance', e.effects.balance]] as const).map(([k, v]) => <div key={k}><dt className="text-slate-400">{k}</dt><dd>{v}</dd></div>)}</dl>
              {e.open && <p className="mt-5 rounded-xl bg-amber-300/10 p-3 text-sm text-amber-100"><strong className="font-semibold">Not proven:</strong> {e.open}</p>}
              {e.links && <p className="mt-4 flex flex-wrap gap-x-5 text-sm">{e.links.map(([l, h]) => <Link key={h} href={h} className="inline-flex min-h-11 items-center underline underline-offset-4">{l}</Link>)}</p>}
              <Sources list={e.sources} className="mt-4" />
            </div>}
          </article>
        </li>) })}</ol>
    </>
  )
}
