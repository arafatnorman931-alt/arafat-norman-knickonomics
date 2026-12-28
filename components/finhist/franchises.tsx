'use client'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { DataBadge } from '@/components/data-badge'
import { TeamLogo } from '@/components/media'
import { Lines } from '@/components/finhist/charts'
import { SERIES } from '@/lib/finhist/colors'
import { Facts } from '@/components/finhist/shell'
import { Tabs, field, mil, panel } from '@/components/salary/parts'
import { cagr } from '@/lib/data-labels'
import type { ForbesRow, Sale } from '@/lib/finhist/money'

type Metric = 'value' | 'revenue' | 'operating' | 'growth'
export type ClubMoney = { abbr: string; name: string; owners: string; rows: ForbesRow[]; sales: Sale[]; crowds: { season: string; total: number; games: number; of: number }[] }
const neg = (n: number) => (n < 0 ? `−${mil(n)}` : mil(n))
export function FranchiseMoney({ clubs, colors }: { clubs: ClubMoney[]; colors: Record<string, string> }) {
  const [team, setTeam] = useState('GSW'), [other, setOther] = useState('NYK'), [metric, setMetric] = useState<Metric>('value'), [end, setEnd] = useState(2026)
  useEffect(() => { const t = new URLSearchParams(window.location.search).get('team')?.toUpperCase(); if (t && clubs.some((c) => c.abbr === t)) { setTeam(t); if (t === 'NYK') setOther('GSW') } }, [clubs])
  const pick = (t: string) => { setTeam(t); window.history.replaceState(null, '', `${window.location.pathname}?team=${t}`) }
  const c = clubs.find((x) => x.abbr === team)!, d = clubs.find((x) => x.abbr === other)!, last = c.rows.at(-1)!, first = c.rows[0], growth = (x: ClubMoney) => x.rows.at(-1)!.value / x.rows[0].value
  const key: 'value' | 'revenue' | 'operating' = metric === 'growth' ? 'value' : metric
  const ranked = useMemo(() => clubs.map((x) => ({ x, n: metric === 'growth' ? growth(x) : x.rows.find((r) => r.end === end)![key] })).sort((a, b) => b.n - a.n), [clubs, metric, end, key])
  const lines = c.rows.map((r, i) => ({ season: r.season, a: r[key], b: d.rows[i][key] })), high = ranked[0].n
  const seasons = c.rows, bought = c.sales.filter((s) => !s.pending).sort((a, b) => b.year - a.year)
  return (
    <div className="grid gap-6">
      <section className={panel} aria-labelledby="fm-h">
        <h2 id="fm-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>One franchise through time</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 md:max-w-xl"><label className="block min-w-0 text-sm">Team<select value={team} onChange={(e) => pick(e.target.value)} className={field}>{clubs.map((x) => <option key={x.abbr} value={x.abbr}>{x.name}</option>)}</select></label><label className="block min-w-0 text-sm">Compare with<select value={other} onChange={(e) => setOther(e.target.value)} className={field}>{clubs.map((x) => <option key={x.abbr} value={x.abbr}>{x.name}</option>)}</select></label></div>
        <div className="mt-4 flex items-center gap-3"><TeamLogo team={team} size={48} /><p className="text-lg">{c.name} grew from {mil(first.value)} to <strong>{mil(last.value)}</strong> in {last.end - first.end} years. That is {(cagr(first.value, last.value, last.end - first.end)! * 100).toFixed(0)}% a year.</p></div>
        <div className="mt-4"><Tabs tabs={[['value', 'Value'], ['revenue', 'Revenue'], ['operating', 'Operating profit']]} value={key} onChange={setMetric} label="Figure" /></div>
        <div className="mt-3"><Lines data={lines} series={[{ key: 'a', name: c.name, color: SERIES[1] }, ...(other !== team ? [{ key: 'b', name: d.name, color: SERIES[0] }] : [])]} label={`${c.name} and ${d.name}, ${key} by season`} /></div>
        <p className="mt-2 text-xs text-slate-400"><DataBadge label="Estimated" /> Forbes estimates. Teams are private and do not publish audited accounts. Values come from the list published after each season.</p>
        <details className="mt-3"><summary className="inline-flex min-h-11 cursor-pointer items-center text-sm underline underline-offset-4">Every season in a table</summary><div className="relative overflow-x-auto"><table className="mt-2 w-full text-sm"><caption className="sr-only">{c.name} finances by season</caption><thead><tr className="text-right text-xs text-slate-400">{['Season', 'Value', 'Revenue', 'Operating profit', 'Home attendance'].map((h, i) => <th key={h} scope="col" className={`px-2 py-2 font-medium ${i ? '' : 'pl-0 text-left'}`}>{h}</th>)}</tr></thead><tbody className="divide-y divide-white/10">{[...c.rows].reverse().map((r) => { const crowd = c.crowds.find((x) => x.season === r.season); return <tr key={r.end} className="text-right tabular-nums"><th scope="row" className="py-2 text-left font-medium">{r.season}</th><td className="px-2">{mil(r.value)}</td><td className="px-2">{mil(r.revenue)}</td><td className="px-2">{neg(r.operating)}</td><td className="px-2">{crowd ? crowd.total.toLocaleString('en-US') : 'Not on file'}</td></tr> })}</tbody></table></div></details>
        <h3 className="mt-6 font-semibold">Who owned it, and for how much</h3>
        <p className="mt-1 text-sm text-slate-300">Owner today: {c.owners}.</p>
        {bought.length ? <ul className="mt-2 divide-y divide-white/10 text-sm">{bought.map((s) => <li key={`${s.year}${s.buyer}`} className="flex items-baseline justify-between gap-4 py-2.5"><span className="min-w-0"><span className="font-medium">{s.year}, {s.buyer}</span><span className="block text-xs text-slate-400">{s.basis}. <a className="underline" href={s.source.url} target="_blank" rel="noreferrer">{s.source.label}</a></span></span><span className="shrink-0 text-right font-semibold tabular-nums">{mil(s.price)}{s.now && s.now > s.price * 1.02 && <span className="block text-xs font-normal text-sky-300">{mil(s.now)} now</span>}</span></li>)}</ul> : <p className="mt-2 text-sm text-slate-400">No sale with a reliable price is on file.</p>}
        {c.sales.filter((s) => s.pending).map((s) => <p key={s.buyer} className="mt-2 rounded-xl bg-amber-300/10 p-3 text-sm text-amber-100"><strong>Not final:</strong> {s.buyer} agreed to buy the team at {mil(s.price)}. {s.basis}. <a className="underline" href={s.source.url} target="_blank" rel="noreferrer">{s.source.label}</a></p>)}
        <h3 className="mt-6 font-semibold">What is not public</h3>
        <div className="mt-2"><Facts rows={[['Ticket revenue', 'Not disclosed'], ['Broadcast revenue', 'Not disclosed'], ['Sponsorships', 'Not disclosed'], ['Net profit', 'Not disclosed']]} /></div>
        <p className="mt-3 flex flex-wrap gap-x-5 text-sm"><Link className="inline-flex min-h-11 items-center underline underline-offset-4" href={`/finances?team=${team}`}>Full team finances</Link><Link className="inline-flex min-h-11 items-center underline underline-offset-4" href={`/financial-history/luxury-tax?team=${team}`}>Luxury tax history</Link><Link className="inline-flex min-h-11 items-center underline underline-offset-4" href={`/team-salary?team=${team}`}>Current payroll</Link></p>
      </section>
      <section className={panel} aria-labelledby="fr-h">
        <h2 id="fr-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>All 30 teams ranked</h2>
        <div className="mt-3 flex flex-wrap items-end gap-3"><label className="block w-48 text-sm">Ranked by<select value={metric} onChange={(e) => setMetric(e.target.value as Metric)} className={field}><option value="value">Value</option><option value="revenue">Revenue</option><option value="operating">Operating profit</option><option value="growth">Growth in value</option></select></label>{metric !== 'growth' && <label className="block w-40 text-sm">Season<select value={end} onChange={(e) => setEnd(Number(e.target.value))} className={field}>{[...seasons].reverse().map((r) => <option key={r.end} value={r.end}>{r.season}</option>)}</select></label>}</div>
        {metric === 'growth' && <p className="mt-3 text-sm text-slate-300">Value on the {last.list} list divided by value on the {first.list} list.</p>}
        <ol className="mt-3 divide-y divide-white/10">{ranked.map(({ x, n }, i) => <li key={x.abbr}><button type="button" onClick={() => { pick(x.abbr); window.scrollTo({ top: 0 }) }} className="flex min-h-14 w-full items-center gap-3 border-l-4 py-2 pl-2 text-left hover:bg-white/5" style={{ borderLeftColor: colors[x.abbr] }}><span className="w-6 shrink-0 text-right text-sm tabular-nums text-slate-400">{i + 1}</span><TeamLogo team={x.abbr} size={28} /><span className="min-w-0 flex-1"><span className="block font-medium leading-tight">{x.name}</span><span aria-hidden="true" className="mt-1 block h-1.5 rounded-full bg-white/10"><span className="block h-full rounded-full" style={{ width: `${Math.max(0, n / high) * 100}%`, background: colors[x.abbr] }} /></span></span><span className="shrink-0 font-semibold tabular-nums">{metric === 'growth' ? `${n.toFixed(1)}×` : neg(n)}</span></button></li>)}</ol>
      </section>
    </div>
  )
}
