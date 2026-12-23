'use client'
import { DataBadge } from '@/components/data-badge'
import type { Worth } from '@/lib/salary/model'

export const field = 'mt-1 block h-11 w-full min-w-0 rounded-lg border border-white/20 bg-slate-950 px-2 text-base'
export const panel = 'rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6'
export const pill = (on: boolean) => `min-h-11 rounded-full border px-4 text-sm ${on ? 'border-white bg-white/15 font-semibold' : 'border-white/20 hover:border-white/50'}`
export const mil = (n: number) => { const a = Math.abs(n); return a >= 1e9 ? `$${(a / 1e9).toFixed(2)}B` : a >= 1e6 ? `$${(a / 1e6).toFixed(1)}M` : `$${Math.round(a / 1e3)}K` }
export const signed = (n: number) => `${n < 0 ? '−' : '+'}${mil(n)}`
export const pct = (n: number, d = 1) => `${n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}%`
/** Green for surplus, red for shortfall, neutral when the range includes the salary. */
export const tone = (w: Worth, pay: number) => (w.low > pay ? 'text-emerald-300' : w.high < pay ? 'text-rose-300' : 'text-slate-200')

export function WorthFacts({ w, pay, payLabel }: { w: Worth; pay: number; payLabel: string }) {
  const facts: [string, string, string?][] = [
    [payLabel, mil(pay)], ['Estimated production value', mil(w.value)], ['Likely range', `${mil(w.low)} to ${mil(w.high)}`],
    [w.surplus >= 0 ? 'Estimated surplus' : 'Estimated shortfall', signed(w.surplus), tone(w, pay)], ['ABO ROI', `${w.roi >= 0 ? '+' : ''}${pct(w.roi)}`, tone(w, pay)], ['Salary Efficiency Index', `${w.index.toFixed(1)}, ${w.tier.toLowerCase()}`],
  ]
  return <><dl className="mt-3 grid grid-cols-2 gap-3 text-sm md:grid-cols-3">{facts.map(([k, v, c]) => <div key={k}><dt className="text-xs text-slate-400">{k}</dt><dd className={`font-semibold tabular-nums ${c ?? ''}`}>{v}</dd></div>)}</dl><p className="mt-2 text-xs text-slate-400"><DataBadge label="Estimated" /> Modeled basketball value, not profit or money earned.</p></>
}
export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: [T, string][]; value: T; onChange: (v: T) => void; label: string }) {
  return <div role="group" aria-label={label} className="flex flex-wrap gap-2">{tabs.map(([k, l]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)} className={pill(k === value)}>{l}</button>)}</div>
}
export const readView = <T extends string>(allowed: readonly T[]) => { const v = new URLSearchParams(window.location.search).get('view') as T | null; return v && allowed.includes(v) ? v : null }
export const writeView = (v: string, first: string) => window.history.replaceState(null, '', window.location.pathname + (v === first ? '' : `?view=${v}`))
