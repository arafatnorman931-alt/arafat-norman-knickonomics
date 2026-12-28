import Link from 'next/link'
import { SubNav } from '@/components/finhist/sub-nav'
import { BASE, SECTIONS, type SectionId } from '@/lib/finhist/sections'
import type { Source } from '@/lib/data-labels'

export function Shell({ active, title, intro, children }: { active?: SectionId; title: string; intro: string; children: React.ReactNode }) {
  const i = SECTIONS.findIndex((s) => s.id === active), next = active ? SECTIONS[(i + 1) % SECTIONS.length] : null
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6">
        <p className="text-sm font-medium text-[var(--team-accent)]">{active ? <Link href={BASE} className="underline-offset-4 hover:underline">NBA Financial History</Link> : 'A Basketball Omnia'}</p>
        <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-pretty text-slate-300 md:text-lg">{intro}</p>
      </header>
      <SubNav active={active} />
      {children}
      {next && <Link href={`${BASE}/${next.id}`} className="mt-10 flex min-h-16 items-center justify-between gap-3 rounded-2xl border border-white/20 bg-slate-950/80 px-5 py-3 hover:border-[var(--team-accent)]"><span><span className="block text-xs text-slate-400">Next</span><span className="block font-semibold">{next.title}</span><span className="block text-sm text-slate-300">{next.detail}</span></span><span aria-hidden="true">›</span></Link>}
    </main>
  )
}
export function Sources({ list, className = '' }: { list: Source[]; className?: string }) {
  return <p className={`text-xs text-slate-400 ${className}`}>Sources: {list.map((s, i) => <span key={s.url + s.label}>{i ? ' · ' : ''}<a className="underline underline-offset-2 hover:text-white" href={s.url} target="_blank" rel="noreferrer">{s.label}</a></span>)}</p>
}
export function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return <div className="min-w-0"><dt className="text-sm text-slate-300">{label}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums md:text-3xl">{value}</dd>{note && <dd className="mt-0.5 text-xs text-slate-400">{note}</dd>}</div>
}
export function Facts({ rows, cols = 'md:grid-cols-4' }: { rows: [string, React.ReactNode][]; cols?: string }) {
  return <dl className={`grid grid-cols-2 gap-x-4 gap-y-3 text-sm ${cols}`}>{rows.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-xs text-slate-400">{k}</dt><dd className="font-medium tabular-nums">{v}</dd></div>)}</dl>
}
