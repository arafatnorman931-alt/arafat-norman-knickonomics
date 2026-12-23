'use client'

import { useState } from 'react'
import { DataBadge, Panel, SourceLink } from '@/components/data-badge'
import type { Source } from '@/lib/data-labels'
import { CpiNote, NowLine } from '@/components/salary/salary-now'
import { usd } from '@/lib/payroll'
import type { TeamPayroll } from '@/lib/team-payroll'

export type PayrollProps = { payrolls: TeamPayroll[]; season: string; asOf: string; source: Source; taxSource: Source; corrected: number; lines: { cap: number; tax: number; apron1: number; apron2: number } }
const mil = (n: number) => `$${(n / 1e6).toFixed(1)}M`
const range = (p: TeamPayroll) => (p.low === p.high ? mil(p.low) : `${mil(p.low)} to ${mil(p.high)}`)

export function TeamPayrollPanel({ abbr, name, onPick, data }: { abbr: string; name: string; onPick: (abbr: string) => void; data: PayrollProps }) {
  const [open, setOpen] = useState(false)
  const p = data.payrolls.find((x) => x.team === abbr)
  if (!p) return null
  const { lines } = data
  const max = Math.max(lines.apron2, ...data.payrolls.map((x) => x.high)) * 1.02
  const gap = p.published ? p.published - p.high : 0
  const marks: [string, number][] = [['Cap', lines.cap], ['Tax line', lines.tax], ['First apron', lines.apron1], ['Second apron', lines.apron2]]
  const all = [...p.sure.map((r) => ({ ...r, shared: false })), ...p.shared.map((r) => ({ ...r, shared: true }))].sort((a, b) => b.amount - a.amount)
  return (
    <Panel id="payroll" title={`${data.season} payroll and luxury tax`} subtitle={`${name}. Player salaries for the season under way.`}>
      <dl className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-white/5 p-4"><dt className="text-sm text-slate-300">Listed salaries (Original Team Salary)</dt><dd className="mt-1 text-xl font-bold tabular-nums">{range(p)}</dd><dd className="text-sm font-semibold text-sky-300">Team Salary Now {range(p)}</dd><dd className="mt-2"><DataBadge label="Estimated" /></dd></div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-4"><dt className="text-sm text-slate-300">Payroll counted for tax</dt><dd className="mt-1 text-xl font-bold tabular-nums">{p.published ? mil(p.published) : 'Under the tax line'}</dd><dd className="mt-2"><DataBadge label="Reported" /></dd></div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-4"><dt className="text-sm text-slate-300">Projected tax bill</dt><dd className="mt-1 text-xl font-bold tabular-nums">{p.bill ? mil(p.bill) : '$0'}</dd><dd className="mt-2 text-xs text-slate-400"><DataBadge label="Estimated" /> {p.repeater ? 'Repeat taxpayer: higher rates' : ''}</dd></div>
      </dl>
      <div className="mt-5" role="img" aria-label={`${name} listed salaries are ${range(p)}. The cap is ${mil(lines.cap)}, the tax line ${mil(lines.tax)}, the first apron ${mil(lines.apron1)} and the second ${mil(lines.apron2)}.`}>
        <div className="relative h-4 rounded bg-white/10">
          <span className="absolute inset-y-0 left-0 rounded bg-[#3987e5]" style={{ width: `${(p.low / max) * 100}%` }} />
          {p.high > p.low && <span className="absolute inset-y-0 border border-l-0 border-[#3987e5]" style={{ left: `${(p.low / max) * 100}%`, width: `${((p.high - p.low) / max) * 100}%` }} />}
          {marks.map(([l, v]) => <span key={l} className="absolute -inset-y-1 w-0.5 bg-white" style={{ left: `${(v / max) * 100}%` }} />)}
        </div>
        <p className="mt-2 text-xs text-slate-400">White marks, left to right: cap {mil(lines.cap)}, tax line {mil(lines.tax)}, first apron {mil(lines.apron1)}, second apron {mil(lines.apron2)}.</p>
      </div>
      {p.shared.length > 0 && <p className="mt-3 rounded-lg border border-amber-300/30 bg-amber-300/5 p-3 text-sm text-slate-200">Two teams pay {p.shared.map((r) => r.name).join(' and ')} this season. How they split it is not on file, so the total is a range.</p>}
      {gap > 5e6 && <p className="mt-3 rounded-lg border border-amber-300/30 bg-amber-300/5 p-3 text-sm text-slate-200">The payroll counted for tax is {mil(gap)} higher than the salaries on file, so at least one payment is missing from the list, such as money owed to a released player.</p>}
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="mt-3 h-11 rounded-lg border border-white/20 px-4 text-sm hover:bg-white/5">{open ? 'Hide salaries' : `Show all ${all.length} salaries`}</button>
      {open && <ul className="mt-2 divide-y divide-white/10 text-sm">{all.map((r) => <li key={r.id} className="flex justify-between gap-3 py-2"><span>{r.name}{r.shared ? <span className="text-slate-400"> (paid by two teams)</span> : ''}</span><span className="text-right tabular-nums">{usd.format(r.amount)}<NowLine now={r.amount} /><span className="block text-xs text-slate-400">{((r.amount / lines.cap) * 100).toFixed(1)}% of cap</span></span></li>)}</ul>}

      <h3 className="mt-6 font-semibold">All 30 teams</h3>
      <div className="relative mt-2 max-h-[28rem] overflow-auto">
        <table className="w-full text-sm"><caption className="sr-only">{data.season} listed salaries and projected tax by team</caption>
          <thead className="sticky top-0 bg-slate-950 text-xs text-slate-400"><tr><th scope="col" className="py-2 text-left">Team</th><th scope="col" className="text-right">Listed salaries</th><th scope="col" className="text-right">Projected tax</th></tr></thead>
          <tbody>{data.payrolls.map((x) => <tr key={x.team} className={`border-t border-white/5 ${x.team === abbr ? 'bg-white/10' : ''}`}><th scope="row" className="text-left font-medium"><button type="button" onClick={() => onPick(x.team)} className="min-h-10 underline decoration-white/30 underline-offset-4">{x.team}</button></th><td className="text-right tabular-nums">{range(x)}</td><td className="text-right tabular-nums">{x.bill ? mil(x.bill) : '$0'}</td></tr>)}</tbody></table>
      </div>
      <CpiNote current />
      <p className="mt-1 text-xs text-slate-400">Salaries: <SourceLink {...data.source} />, listed {data.asOf}. Tax: <SourceLink {...data.taxSource} />, checked 23 Dec 2026; ABO’s own formula gives the same bills. Tax is set by payroll on the last day of the regular season, so trades can change it. {data.corrected} maximum salaries on the list used an early cap forecast, so ABO recalculated them from the final cap. Two-way contracts are not included. Limits and rules are on the <a className="underline" href="/contracts">contracts page</a>.</p>
    </Panel>
  )
}
