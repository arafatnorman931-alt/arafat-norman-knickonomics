'use client'
import { useState } from 'react'
import { HistoryLink } from '@/components/records/say'
import type { Item, Year } from '@/lib/records/portfolio'

const KINDS: [Item['kind'], string, string][] = [['award', 'Awards', '#fbbf24'], ['record', 'Records and rankings', '#7dd3fc'], ['milestone', 'Milestones', '#6ee7b7'], ['game', 'Big games', '#f0abfc'], ['playoffs', 'Playoffs', '#fda4af'], ['career', 'Career', '#cbd5e1']]
const COLOR = Object.fromEntries(KINDS.map(([k, , c]) => [k, c]))
export function Timeline({ years }: { years: Year[] }) {
  const [kind, setKind] = useState<Item['kind'] | ''>(''), [new1, setNew1] = useState(false)
  const has = KINDS.filter(([k]) => years.some((y) => y.items.some((i) => i.kind === k)))
  const list = (new1 ? [...years].reverse() : years).map((y) => ({ ...y, items: y.items.filter((i) => !kind || i.kind === kind) })).filter((y) => !kind || y.items.length)
  return (
    <div className="mt-3">
      <div role="group" aria-label="Show" className="flex flex-wrap gap-2">{[['', 'Everything'] as const, ...has.map(([k, t]) => [k, t] as const)].map(([k, t]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`min-h-11 rounded-full border px-4 text-sm ${kind === k ? 'border-white bg-white/15 font-semibold' : 'border-white/20 hover:border-white/50'}`}>{t}</button>)}
        <button type="button" onClick={() => setNew1((x) => !x)} className="min-h-11 rounded-full px-3 text-sm underline underline-offset-4">{new1 ? 'Oldest first' : 'Newest first'}</button></div>
      <ol className="mt-5 border-l-2 border-white/15">{list.map((y) => (
        <li key={y.end} data-h={`year_${y.end}`} className="relative pb-7 pl-6 last:pb-1"><span aria-hidden="true" className="absolute -left-[7px] top-2 size-3 rounded-full border-2 border-slate-950 bg-white" />
          <h3 className="text-lg font-semibold">{y.season}{y.live && <span className="font-normal text-slate-400"> so far</span>} <span className="block text-sm font-normal text-slate-300 sm:inline">{y.team}</span></h3>
          <p className="mt-0.5 text-sm tabular-nums text-slate-300">{y.line}</p>
          {y.items.length > 0 && <ul className="mt-2 space-y-1.5">{y.items.map((i, n) => <li key={n} className="flex gap-2.5 text-sm"><span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: COLOR[i.kind] }} /><span className={i.big ? 'font-semibold' : 'text-slate-200'}>{i.href ? <HistoryLink href={i.href} label={`${i.text}, ${y.season}`}>{i.text}</HistoryLink> : i.text}{i.date && <span className="font-normal text-slate-400">, {i.date}</span>}</span></li>)}</ul>}
        </li>))}</ol>
    </div>
  )
}
