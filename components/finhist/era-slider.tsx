'use client'
import { useState } from 'react'
import { TeamLogo } from '@/components/media'
import { mil, panel } from '@/lib/salary/format'

export type EraRow = { season: string; cap: number; capNow: number; line: number | null; pay: { name: string; amount: number; abbr: string } | null; payroll: { team: string; amount: number; abbr: string } | null; tax: number | null; champion: string | null }
/** Slide through every capped season. */
export function EraSlider({ rows }: { rows: EraRow[] }) {
  const [i, setI] = useState(rows.length - 1), r = rows[i], first = rows[0], top = Math.max(...rows.map((x) => x.payroll?.amount ?? x.cap))
  const bars: [string, number | null, string, string?][] = [['Salary cap', r.cap, '#3987e5'], ['Luxury tax line', r.line, '#199e70'], ['Largest payroll', r.payroll?.amount ?? null, '#d95926', r.payroll?.team], ['Top salary', r.pay?.amount ?? null, '#d95926', r.pay?.name]]
  return (
    <section className={panel} aria-labelledby="era-h">
      <h2 id="era-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Slide through the money</h2>
      <label className="mt-4 block" htmlFor="era"><span className="text-4xl font-bold tabular-nums md:text-5xl">{r.season}</span></label>
      <input id="era" type="range" min={0} max={rows.length - 1} value={i} aria-valuetext={r.season} onChange={(e) => setI(Number(e.target.value))} className="mt-3 h-11 w-full accent-[var(--team-accent)]" />
      <div className="flex justify-between text-xs text-slate-400"><span>{first.season}</span><span>{rows.at(-1)!.season}</span></div>
      <dl className="mt-4 grid gap-3">{bars.map(([k, v, c, who]) => (
        <div key={k}><div className="flex items-baseline justify-between gap-3 text-sm"><dt>{k}{who ? <span className="text-slate-400">, {who}</span> : ''}</dt><dd className="font-semibold tabular-nums">{v === null ? <span className="font-normal text-slate-500">{k === 'Luxury tax line' ? 'No tax yet' : 'Not on file'}</span> : mil(v)}</dd></div>
          <div aria-hidden="true" className="mt-1 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${v === null ? 0 : Math.max(0.6, (v / top) * 100)}%`, background: c }} /></div></div>
      ))}</dl>
      <p className="mt-4 text-sm text-slate-300" aria-live="polite">The {r.season} cap was {(r.cap / first.cap).toFixed(1)} times the first one. Prices alone would have made it {mil(r.capNow)} in today’s dollars.{r.tax ? ` Teams paid ${mil(r.tax)} in luxury tax.` : ''}</p>
      {r.champion && <p className="mt-2 flex items-center gap-2 text-sm text-slate-300"><TeamLogo team={r.champion} size={24} />Champion that season</p>}
    </section>
  )
}
