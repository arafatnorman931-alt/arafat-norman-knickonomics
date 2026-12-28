import Link from 'next/link'
import { PANEL } from '@/components/records/panel'
import { NAMES, grade, type Part } from '@/lib/trades/engine'
import { etDay } from '@/lib/trades/day'
import type { Kind, Src, Status } from '@/lib/trades/situations'

export const LINE = 'border-white/[0.12]', ACCENT = 'text-[var(--team-accent)]'
export { PANEL }
/** A clock time is shown as the day it was in New York. */
export const day = (iso: string, year = false) => new Date(etDay(iso) + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', ...(year ? { year: 'numeric' } : {}) })
export const mil = (n: number) => `$${(n / 1e6).toFixed(1)}M`
export const Source = ({ s }: { s: Src }) => <a href={s.url} target="_blank" rel="noreferrer" className="underline decoration-white/40 underline-offset-2 hover:decoration-white">{s.label}</a>
const KIND: Record<Kind | 'ABO', string> = { Official: 'border-emerald-300/60 text-emerald-200', Reported: 'border-sky-300/60 text-sky-200', ABO: 'border-[var(--team-accent)] text-[var(--team-accent)]' }
export const Tag = ({ k }: { k: Kind | 'ABO' }) => <span className={`inline-block rounded border px-1.5 text-sm font-semibold leading-snug ${KIND[k]}`}>{k === 'ABO' ? 'ABO analysis' : k}</span>
const DONE: Status[] = ['Officially traded', 'Contract buyout', 'Released', 'Reconciled', 'Rumor denied']
export const StatusPill = ({ s }: { s: Status }) => <span className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-base font-semibold leading-snug ${DONE.includes(s) ? 'bg-white/15 text-white' : 'bg-[var(--team-accent)] text-slate-950'}`}>{s}</span>
export const Button = ({ href, children, solid = false }: { href: string; children: React.ReactNode; solid?: boolean }) => <Link href={href} className={`inline-flex min-h-11 items-center rounded px-4 text-lg font-semibold ${solid ? 'bg-[var(--team-accent)] text-slate-950 hover:brightness-110' : 'border border-white/35 hover:border-white'}`}>{children}</Link>
/** A 0–100 score, with the reason for each part one tap away. */
export function ScoreBox({ total, parts, label = 'ABO score', open = false }: { total: number; parts: { name?: string; key?: Part['key']; score: number; why: string }[]; label?: string; open?: boolean }) {
  return (
    <details open={open} className="group/score">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden"><span className={`text-3xl font-bold tabular-nums ${ACCENT}`}>{total}</span><span className="min-w-0 flex-1 leading-tight"><span className="block text-base font-semibold">{label}: {grade(total).toLowerCase()}</span><span className="block text-sm text-slate-400 group-open/score:hidden">See why</span><span className="hidden text-sm text-slate-400 group-open/score:block">Hide the reasons</span></span></summary>
      <dl className="space-y-2 pb-3 pt-1">{parts.map((p, i) => <div key={i}><div className="flex items-center gap-3"><dt className="w-40 shrink-0 text-base font-medium leading-tight">{p.name ?? NAMES[p.key!]}</dt><dd className="flex flex-1 items-center gap-2"><span aria-hidden="true" className="h-1.5 flex-1 rounded-full bg-white/[0.12]"><span className="block h-1.5 rounded-full bg-[var(--team-accent)]" style={{ width: `${Math.round(p.score)}%` }} /></span><span className="w-7 text-right font-semibold tabular-nums">{Math.round(p.score)}</span></dd></div><p className="text-sm leading-snug text-slate-400">{p.why}</p></div>)}</dl>
    </details>
  )
}
