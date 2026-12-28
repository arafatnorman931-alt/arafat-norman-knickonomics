'use client'
import { useState } from 'react'
import { DataBadge } from '@/components/data-badge'
import { SeasonBars, VersusBars } from '@/components/finhist/charts'
import { SERIES } from '@/lib/finhist/colors'
import { Sources } from '@/components/finhist/shell'
import { Tabs, field, mil, panel } from '@/components/salary/parts'
import type { ERA, JordanRow } from '@/lib/finhist/jordan'

const RED = '#e04466'
export function JordanPay({ rows }: { rows: JordanRow[] }) {
  const [view, setView] = useState<'then' | 'now' | 'cap'>('then')
  const get = (r: JordanRow) => (view === 'then' ? r.salary : view === 'now' ? r.now : r.capNow)
  return (
    <section className={panel} aria-labelledby="jp-h">
      <h2 id="jp-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>His pay, season by season</h2>
      <div className="mt-3"><Tabs tabs={[['then', 'At the time'], ['now', 'Today’s dollars'], ['cap', 'Today’s cap']]} value={view} onChange={setView} label="Money shown" /></div>
      <p className="mt-3 text-sm text-slate-300">{view === 'then' ? 'What he was paid in the dollars of the day.' : view === 'now' ? 'The same salaries after inflation in consumer prices.' : 'What the same share of the cap would be worth in 2026–27. No player can earn this now, because the maximum is 35% of the cap.'}</p>
      <div className="mt-3"><SeasonBars data={rows.map((r) => ({ season: r.season, pay: get(r) }))} series={[{ key: 'pay', name: 'Jordan', color: RED }]} colorOf={() => RED} label="Michael Jordan’s salary by season" /></div>
      <ul className="mt-4 divide-y divide-white/10 text-sm">{[...rows].reverse().map((r) => (
        <li key={r.season}><details className="group"><summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden"><span className="w-16 tabular-nums">{r.season}</span><span className="flex-1 text-slate-300">{Math.round(r.share * 100)}% of the cap{r.title ? ', champion' : ''}</span><span className="font-semibold tabular-nums">{mil(get(r))}</span><span aria-hidden="true" className="text-slate-400 group-open:rotate-90">›</span></summary>
          <div className="pb-4 text-slate-300"><p>Paid {mil(r.salary)} when the cap was {mil(r.cap)}. {mil(r.now)} in today’s dollars.{r.payroll ? ` His team’s payroll was ${mil(r.payroll)}, so he was ${Math.round(r.teamShare! * 100)}% of it.` : ' Team payrolls before 1990–91 are not on file.'}{r.below ? ` ${r.below} of ${r.teams} teams paid their whole roster less.` : ''}</p>{r.note && <p className="mt-1">{r.note}</p>}<div className="mt-2 flex flex-wrap items-center gap-2"><DataBadge label={r.label} /><Sources list={[r.source]} /></div></div></details></li>
      ))}</ul>
    </section>
  )
}
export function JordanVersus({ era }: { era: typeof ERA }) {
  const [end, setEnd] = useState(1997), y = era.find((e) => e.end === end)!, less = y.teams.filter((t) => t.payroll < y.jordan).length
  return (
    <section className={panel} aria-labelledby="jv-h">
      <h2 id="jv-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>One player against whole teams</h2>
      <label className="mt-3 block max-w-52 text-sm">Season<select value={end} onChange={(e) => setEnd(Number(e.target.value))} className={field}>{[...era].reverse().map((e) => <option key={e.end} value={e.end}>{e.season}</option>)}</select></label>
      <p className="mt-3 text-lg" aria-live="polite">{less ? <><strong>{less} of {y.teams.length} teams</strong> paid their entire roster less than Jordan’s {mil(y.jordan)}.</> : <>Jordan’s {mil(y.jordan)} was below every team payroll. The cap was {mil(y.cap)}.</>}</p>
      <div className="mt-3"><VersusBars rows={y.teams.map((t) => ({ name: t.abbr, value: t.payroll, hot: t.abbr === 'CHI' }))} mark={y.jordan} markLabel={`Jordan ${mil(y.jordan)}`} color={RED} label={`Every team payroll in ${y.season} beside Michael Jordan’s salary`} /></div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">{([['Chicago', RED], ['Payroll above Jordan’s salary', SERIES[0]], ['Payroll below it', '#475569']] as const).map(([l, c]) => <span key={l} className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-sm" style={{ background: c }} />{l}</span>)}</p>
      <p className="mt-2 text-xs text-slate-400">Franchises use today’s short names. BKN was New Jersey, OKC was Seattle, MEM was Vancouver. Payrolls: <a className="underline" href="https://www.kaggle.com/datasets/loganlauton/nba-players-and-team-data" target="_blank" rel="noreferrer">HoopsHype, collected by Logan Lauton</a>.</p>
    </section>
  )
}
