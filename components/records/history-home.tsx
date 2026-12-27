'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { RecordCard, useLive } from '@/components/records/record-card'
import { returning } from '@/lib/records/return'
import { SECTIONS, longDay, type Card, type Section } from '@/lib/records/words'

const EMPTY: Record<Section, string> = { today: 'No history was made in the last games played. Check what is close.', close: 'Nobody is close to a major mark right now.', records: 'No record has fallen in the last 60 days.', games: 'No historic single games in the last two weeks.', milestones: 'No career milestones in the last 30 days.', ranks: 'No all-time ranking has changed in the last three weeks.', franchise: 'No franchise ranking has changed in the last 30 days.', day: 'Nothing on file for this date.' }

export function HistoryHome({ sections, through, day }: { sections: Record<Section, Card[]>; through: string; day: string }) {
  const [tab, setTab] = useState<Section>(sections.today.length ? 'today' : 'ranks')
  useEffect(() => { const t = returning()?.tab; if (t && t in EMPTY) setTab(t as Section) }, [])
  const live = useLive([...sections.close, ...sections.today].map((c) => c.team))
  const list = sections[tab], [first, ...rest] = list
  return (
    <section aria-labelledby="hm-h" className="mb-12">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2"><h2 id="hm-h" className="text-3xl font-bold tracking-tight md:text-5xl">History in the Making</h2><Link href="/records" className="inline-flex min-h-11 items-center underline underline-offset-4">Every record and milestone</Link></div>
      <p className="mt-2 max-w-2xl text-slate-300">What was done last night, what is about to be done, and where it stands in NBA history.</p>
      <p className="mt-1 text-xs text-slate-400">{live.at && live.teams.size ? <><span className="text-red-300">● Live</span> games add to these numbers as they are played. </> : ''}Counted from final box scores through {longDay(through)}. New games are added every morning.</p>
      <div role="group" aria-label="Kind of history" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:flex-wrap md:px-0">{SECTIONS.map(([k, t]) => <button key={k} type="button" aria-pressed={k === tab} onClick={() => setTab(k)} className={`min-h-11 shrink-0 rounded-full border px-4 text-sm ${k === tab ? 'border-white bg-white font-semibold text-slate-950' : 'border-white/25 hover:border-white/60'}`}>{t}</button>)}</div>
      {tab === 'day' && <p className="mt-2 text-sm text-slate-300">{longDay(day, { month: 'long', day: 'numeric' })} through the years.</p>}
      {first ? <div className="mt-3 grid gap-3 lg:grid-cols-3"><div className="lg:col-span-2"><RecordCard key={first.key} c={first} live={live} lead tab={tab} /></div>{rest.map((c) => <RecordCard key={c.key} c={c} live={live} tab={tab} />)}</div> : <p className="mt-3 rounded-2xl border border-white/15 p-6 text-slate-300">{EMPTY[tab]}</p>}
    </section>
  )
}
