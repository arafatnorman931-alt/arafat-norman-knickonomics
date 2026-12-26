import { ArrowDown, ArrowUp, Minus } from 'lucide-react'
import { sayChance } from '@/lib/awards/live'
import { PARTS, display } from '@/lib/awards/model.mjs'

type C = { rank: number; prev: number | null; chance: number | null; over: boolean }
export function Move({ c }: { c: C }) {
  if (c.prev === null) return <span className="text-base text-slate-400">New</span>
  const d = c.prev - c.rank
  return d === 0 ? <span className="inline-flex items-center gap-1 text-base text-slate-400"><Minus aria-hidden="true" className="size-4" /><span className="sr-only">No change, was {c.prev}</span></span>
    : <span className={`inline-flex items-center gap-0.5 text-base font-semibold ${d > 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{d > 0 ? <ArrowUp aria-hidden="true" className="size-4" /> : <ArrowDown aria-hidden="true" className="size-4" />}{Math.abs(d)}<span className="sr-only">{d > 0 ? ' up' : ' down'}, was {c.prev}</span></span>
}
export const Chance = ({ c, big = false }: { c: C; big?: boolean }) => (c.chance === null ? null : <span className={`font-bold tabular-nums ${big ? 'text-4xl' : 'text-2xl'}`}>{sayChance(c)}</span>)
/** Each part on the same 0 to 100 scale as the score. The mark at 50 is an average regular. */
export function Parts({ parts, weights, other }: { parts: Record<string, number>; weights: Record<string, number>; other?: { name: string; me: string; parts: Record<string, number> } }) {
  const bar = (v: number, cls: string) => <span className="relative block h-2.5 overflow-hidden rounded-sm bg-white/10"><span className={`absolute inset-y-0 left-0 rounded-r-[4px] ${cls}`} style={{ width: `${display(v)}%` }} /><span className="absolute inset-y-0 left-1/2 w-px bg-white/50" /></span>
  return (
    <div>
      {other && <p className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-lg"><span className="flex items-center gap-2"><i className="size-3 rounded-sm bg-[#338ced]" />{other.me}</span><span className="flex items-center gap-2"><i className="size-3 rounded-sm bg-[#e76624]" />{other.name}</span></p>}
      <ul className="space-y-3">{Object.entries(weights).sort((a, b) => b[1] - a[1]).map(([k, w]) => { const p = (PARTS as Record<string, { label: string; about: string }>)[k], v = parts[k] ?? 0; return (
        <li key={k} title={p.about}>
          <p className="flex items-baseline justify-between gap-3 text-lg leading-tight"><span className="font-semibold">{p.label} <span className="font-normal text-slate-400">{Math.round(w * 100)}% of the score</span></span><span className="shrink-0 tabular-nums">{Math.round(display(v))}{other && <span className="text-slate-400"> / {Math.round(display(other.parts[k] ?? 0))}</span>}</span></p>
          <div className="mt-1 space-y-0.5">{bar(v, 'bg-[#338ced]')}{other && bar(other.parts[k] ?? 0, 'bg-[#e76624]')}</div>
        </li>) })}</ul>
      <p className="mt-3 text-base text-slate-400">The line at 50 is an average regular player.</p>
    </div>
  )
}
