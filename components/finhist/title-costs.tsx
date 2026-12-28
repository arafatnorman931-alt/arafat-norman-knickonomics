'use client'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { DataBadge } from '@/components/data-badge'
import { TeamLogo } from '@/components/media'
import { SeasonBars } from '@/components/finhist/charts'
import { SERIES } from '@/lib/finhist/colors'
import { Facts, Sources } from '@/components/finhist/shell'
import { Tabs, field, mil, panel } from '@/components/salary/parts'
import { toNow } from '@/lib/cpi'
import type { TitleCost } from '@/lib/finhist/champions'

type Sort = 'costly' | 'cheap' | 'efficient' | 'perWin' | 'season'
type Money = 'then' | 'now'
export function TitleCosts({ rows, colors }: { rows: TitleCost[]; colors: Record<string, string> }) {
  const [sort, setSort] = useState<Sort>('costly'), [money, setMoney] = useState<Money>('now'), [a, setA] = useState(rows[0].season), [b, setB] = useState(rows.at(-1)!.season)
  const m = (n: number, end: number) => (money === 'now' ? toNow(n, end)! : n)
  const list = useMemo(() => { const c = (t: TitleCost) => (money === 'now' ? t.now : t.combined); return [...rows].sort((x, y) => (sort === 'costly' ? c(y) - c(x) : sort === 'cheap' ? c(x) - c(y) : sort === 'efficient' ? x.capPerWin - y.capPerWin : sort === 'perWin' ? c(x) / x.wins - c(y) / y.wins : y.end - x.end)) }, [rows, sort, money])
  const value = (t: TitleCost) => (sort === 'efficient' ? `${(t.capPerWin * 100).toFixed(2)}%` : sort === 'perWin' ? mil(m(t.perWin, t.end)) : mil(m(t.combined, t.end))), unit = sort === 'efficient' ? 'of a cap per win' : sort === 'perWin' ? 'per win' : 'pay and tax'
  const top = Math.max(...rows.map((t) => m(t.combined, t.end))), pair = [rows.find((t) => t.season === a)!, rows.find((t) => t.season === b)!]
  return (
    <div className="grid gap-6">
      <section className={panel} aria-labelledby="tc-h">
        <h2 id="tc-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>30 titles, priced</h2>
        <div className="mt-3"><Tabs tabs={[['now', 'Today’s dollars'], ['then', 'At the time']]} value={money} onChange={setMoney} label="Money shown" /></div>
        <div className="mt-3"><SeasonBars data={[...rows].reverse().map((t) => ({ season: t.season, who: t.team, pay: m(t.payroll, t.end), tax: m(t.tax, t.end) }))} series={[{ key: 'pay', name: 'Payroll', color: SERIES[0] }, { key: 'tax', name: 'Luxury tax', color: SERIES[1] }]} label="Payroll and luxury tax of each champion" /></div>
      </section>
      <section className={panel} aria-labelledby="tr-h">
        <h2 id="tr-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Rankings</h2>
        <div className="mt-3"><Tabs tabs={[['costly', 'Most expensive'], ['cheap', 'Least expensive'], ['efficient', 'Most efficient'], ['perWin', 'Cheapest per win'], ['season', 'Newest first']]} value={sort} onChange={setSort} label="Order" /></div>
        <p className="mt-3 text-sm text-slate-300">{sort === 'efficient' ? 'Salaries and tax as a share of that season’s cap, for each win over 82 games. This is the fairest way to compare eras. Lower is better.' : 'Salaries and tax together.'}</p>
        <ol className="mt-3 divide-y divide-white/10">{list.map((t, i) => (
          <li key={t.season}><details className="group">
            <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 border-l-4 py-2 pl-2 hover:bg-white/5 [&::-webkit-details-marker]:hidden" style={{ borderLeftColor: colors[t.abbr] }}>
              <span className="w-6 shrink-0 text-right text-sm tabular-nums text-slate-400">{i + 1}</span><TeamLogo team={t.abbr} size={32} />
              <span className="min-w-0 flex-1"><span className="block font-medium leading-tight">{t.season} {t.team}</span><span className="block text-xs text-slate-400">{t.wins}-{t.losses} · payroll rank {t.rank} of {t.teams}</span>{sort !== 'efficient' && sort !== 'perWin' && <span aria-hidden="true" className="mt-1 flex h-1.5 overflow-hidden rounded-full bg-white/10"><span style={{ width: `${(m(t.payroll, t.end) / top) * 100}%`, background: SERIES[0] }} /><span style={{ width: `${(m(t.tax, t.end) / top) * 100}%`, background: SERIES[1] }} /></span>}</span>
              <span className="shrink-0 text-right"><span className="block text-lg font-semibold tabular-nums">{value(t)}</span><span className="block text-xs text-slate-400">{unit}</span></span>
              <span aria-hidden="true" className="shrink-0 text-slate-400 transition-transform group-open:rotate-90 motion-reduce:transition-none">›</span>
            </summary>
            <div className="pb-5 pl-9 pt-2">
              <Facts rows={[['Payroll', mil(t.payroll)], ['Luxury tax', t.tax ? mil(t.tax) : '$0'], ['Together', mil(t.combined)], ['In today’s dollars', mil(t.now)], ['Cost per win', mil(t.perWin)], ['Playoffs', t.playoffs], ['Team revenue', t.revenue.value === null ? 'Not on file' : mil(t.revenue.value)], ['Operating profit', t.operating.value === null ? 'Not on file' : t.operating.value < 0 ? `−${mil(t.operating.value)}` : mil(t.operating.value)]]} />
              <p className="mt-3 text-sm text-slate-300">{t.finals}.{t.short ? ` ${t.short}.` : ''}{t.revenue.value !== null ? ' Revenue and profit are Forbes estimates, not audited accounts.' : ''}</p>
              <p className="mt-2"><DataBadge label="Calculated" /></p>
              <Sources list={[t.payrollSource, ...(t.taxSource && t.tax ? [t.taxSource] : []), ...(t.revenue.source ? [t.revenue.source] : [])]} className="mt-2" />
              <Link className="inline-flex min-h-11 items-center text-sm underline underline-offset-4" href={`/champions?season=${encodeURIComponent(t.season)}`}>See every salary</Link>
            </div>
          </details></li>))}</ol>
      </section>
      <section className={panel} aria-labelledby="tv-h">
        <h2 id="tv-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Put two champions side by side</h2>
        <div className="mt-3 grid grid-cols-2 gap-3">{([[a, setA, 'First'], [b, setB, 'Second']] as const).map(([v, set, l]) => <label key={l} className="block min-w-0 text-sm">{l}<select value={v} onChange={(e) => set(e.target.value)} className={field}>{rows.map((t) => <option key={t.season} value={t.season}>{t.season} {t.team}</option>)}</select></label>)}</div>
        <table className="mt-4 w-full table-fixed text-sm"><caption className="sr-only">Two champions compared</caption><thead><tr className="text-left"><th scope="col" className="w-[34%] py-2 font-medium text-slate-400"><span className="sr-only">Figure</span></th>{pair.map((t, i) => <th key={i} scope="col" className="py-2 pr-2 font-semibold">{t.season} {t.abbr}</th>)}</tr></thead>
          <tbody className="divide-y divide-white/10">{([['Payroll', (t) => mil(t.payroll)], ['Luxury tax', (t) => (t.tax ? mil(t.tax) : '$0')], ['Today’s dollars', (t) => mil(t.now)], ['Salary caps spent', (t) => `${t.capMultiple.toFixed(2)}`], ['Payroll rank', (t) => `${t.rank} of ${t.teams}`], ['Record', (t) => `${t.wins}-${t.losses}`], ['Cost per win now', (t) => mil(t.now / t.wins)], ['Cap per win', (t) => `${(t.capPerWin * 100).toFixed(2)}%`]] as [string, (t: TitleCost) => string][]).map(([k, f]) => <tr key={k}><th scope="row" className="py-2.5 pr-2 text-left font-normal text-slate-300">{k}</th>{pair.map((t, i) => <td key={i} className="py-2.5 pr-2 font-medium tabular-nums">{f(t)}</td>)}</tr>)}</tbody></table>
        <Link className="mt-2 inline-flex min-h-11 items-center text-sm underline underline-offset-4" href={`/compare?seasons=${encodeURIComponent(a)},${encodeURIComponent(b)}`}>Open the full comparison</Link>
      </section>
    </div>
  )
}
