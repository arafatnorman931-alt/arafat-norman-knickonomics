import type { State } from '@/lib/feeds/registry'

const LOOK: Record<State, { label: string; mark: string; cls: string }> = {
  live: { label: 'Live', mark: '●', cls: 'border-emerald-300/40 bg-emerald-300/10 text-emerald-200' },
  delayed: { label: 'Delayed', mark: '◐', cls: 'border-amber-300/40 bg-amber-300/10 text-amber-200' },
  historical: { label: 'Historical', mark: '■', cls: 'border-sky-300/40 bg-sky-300/10 text-sky-200' },
  estimated: { label: 'Estimated', mark: '≈', cls: 'border-violet-300/40 bg-violet-300/10 text-violet-200' },
  unavailable: { label: 'Unavailable', mark: '✕', cls: 'border-white/25 bg-white/5 text-slate-300' },
}
export function StateBadge({ state }: { state: State }) {
  const s = LOOK[state]
  return <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium ${s.cls}`}><span aria-hidden="true">{s.mark}</span>{s.label}</span>
}
