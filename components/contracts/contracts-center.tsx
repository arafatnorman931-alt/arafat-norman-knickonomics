'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DataBadge, Panel, SourceLink } from '@/components/data-badge'
import {
  CAP_SEASONS, CAREER_EARNINGS, CONTRACTS_CHECKED, DRAFT_2026_SOURCE, EARNINGS_SOURCE, EXTENSIONS, LINES_NOW_SOURCE, LINES_SOURCE, MAX_RULE_SOURCE, MAX_SOURCE, MAX_TIERS,
  NOW, ROOKIE_SCALE_2025, ROOKIE_SOURCE, TRACKERS, contractYears, maxSalary, seasonEndLabel, sumOf, type Extension,
} from '@/lib/contracts'
import { toNow } from '@/lib/cpi'
import { CpiNote, NowLine } from '@/components/salary/salary-now'
import { usd, usdCompact } from '@/lib/payroll'
import { fold } from '@/lib/players/search.mjs'
import { CURRENT_CAP, CURRENT_CAP_SEASON, SALARY_CAP } from '@/lib/salary-cap'

const field = 'mt-1 block h-11 w-full rounded-lg border border-white/20 bg-slate-950 px-2 text-base'
const mil = (n: number) => `$${(n / 1e6).toFixed(n < 1e8 ? 2 : 1)}M`
const pill = (on: boolean) => `h-11 rounded-lg border px-3 text-sm ${on ? 'border-[var(--team-accent)] bg-white/10 font-semibold' : 'border-white/20 hover:bg-white/5'}`
export type ContractsProps = { ids: Record<string, number>; rookies: { pick: number; name: string; team: string; salary: number | null }[]; presets: { label: string; season: string; amount: number }[]; asOf: string; earned: Record<string, number | null> }

function Player({ name, ids }: { name: string; ids: Record<string, number> }) {
  return ids[name] ? <Link href={`/player/${ids[name]}`} className="underline decoration-white/30 underline-offset-4 hover:decoration-white">{name}</Link> : <>{name}</>
}

function CapHistory() {
  const [all, setAll] = useState(false)
  const data = useMemo(() => [...CAP_SEASONS].reverse(), [])
  const cards: [string, number, string][] = [
    ['Minimum team salary', NOW.floor!, 'Teams must spend at least this'], ['Salary cap', NOW.cap, 'Over it, signing options shrink'], ['Luxury tax line', NOW.tax!, 'Over it, teams pay a tax'],
    ['First apron', NOW.apron1!, 'Trade and signing limits begin'], ['Second apron', NOW.apron2!, 'The strictest limits'],
  ]
  return (
    <Panel id="cap" title="Salary cap, luxury tax and aprons" subtitle={`The ${NOW.season} limits, then every season since the cap began.`}>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">{cards.map(([l, v, n]) => <div key={l} className="rounded-xl border border-white/10 bg-white/5 p-3"><dt className="text-xs text-slate-300">{l}</dt><dd className="mt-1 text-lg font-bold tabular-nums">{mil(v)}</dd><dd className="text-xs text-slate-400">{n}</dd></div>)}</dl>
      <ul className="mt-5 flex gap-4 text-sm" aria-hidden="true"><li className="flex items-center gap-2"><span className="h-0.5 w-5 bg-[#3987e5]" />Salary cap</li><li className="flex items-center gap-2"><span className="h-0.5 w-5 bg-[#d95926]" />Luxury tax line</li></ul>
      <div role="img" aria-label={`Line chart: the salary cap rose from $3.6 million in 1984–85 to ${mil(NOW.cap)} in ${NOW.season}. The table below has every figure.`} className="mt-2">
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.08)" />
            <XAxis dataKey="end" type="number" domain={['dataMin', 'dataMax']} ticks={[1985, 1995, 2005, 2015, 2027]} tickFormatter={(v) => seasonEndLabel(Number(v))} stroke="rgba(226,232,240,0.6)" fontSize={12} />
            <YAxis tickFormatter={(v) => `$${Number(v) / 1e6}M`} stroke="rgba(226,232,240,0.6)" fontSize={12} width={54} />
            <Tooltip labelFormatter={(v) => seasonEndLabel(Number(v))} formatter={(v, n) => [usd.format(Number(v)), String(n)]} contentStyle={{ backgroundColor: 'rgba(2,6,23,0.95)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 12, color: '#f8fafc', fontSize: 13 }} itemStyle={{ color: '#f8fafc' }} />
            <Line dataKey="cap" name="Salary cap" stroke="#3987e5" strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line dataKey="tax" name="Luxury tax line" stroke="#d95926" strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="relative mt-3 overflow-x-auto">
        <table className="w-full min-w-[620px] text-right text-sm tabular-nums">
          <caption className="sr-only">Salary cap, tax line, aprons and minimum team salary by season</caption>
          <thead className="text-xs text-slate-400"><tr className="border-b border-white/10">{['Season', 'Salary cap', 'Tax line', 'First apron', 'Second apron', 'Minimum payroll'].map((h, i) => <th key={h} scope="col" className={`py-2 ${i ? '' : 'text-left'}`}>{h}</th>)}</tr></thead>
          <tbody>{(all ? CAP_SEASONS : CAP_SEASONS.slice(0, 10)).map((s) => <tr key={s.season} className="border-b border-white/5"><th scope="row" className="whitespace-nowrap py-2 text-left font-normal">{s.season}</th>{[s.cap, s.tax, s.apron1, s.apron2, s.floor].map((v, i) => <td key={i} className={v === null ? 'text-slate-500' : ''}>{v === null ? '–' : mil(v)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <button type="button" onClick={() => setAll((a) => !a)} className={`${pill(false)} mt-3`}>{all ? 'Show recent seasons' : `Show all ${CAP_SEASONS.length} seasons`}</button>
      <p className="mt-3 text-xs text-slate-400">A dash means the line did not exist or the source does not print it. Aprons were first listed in 2017–18, and the second in 2023–24. Sources: <SourceLink {...LINES_NOW_SOURCE} /> and <SourceLink {...LINES_SOURCE} />, checked {CONTRACTS_CHECKED}. <DataBadge label="Reported" /></p>
    </Panel>
  )
}

/** Short amount on phones, exact amount on wider screens. */
const Money = ({ n }: { n: number }) => <><span className="sm:hidden">{mil(n)}</span><span className="hidden sm:inline">{usd.format(n)}</span></>

function MaxContracts() {
  const [own, setOwn] = useState(true)
  const years = own ? 5 : 4, raise = own ? 0.08 : 0.05
  const plans = MAX_TIERS.map((t) => contractYears(maxSalary(NOW.season, t.share)!, years, raise))
  return (
    <Panel id="max" title="Maximum contracts" subtitle="The most a player can sign for depends on his years in the league and who signs him.">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Signing team"><button type="button" aria-pressed={own} onClick={() => setOwn(true)} className={pill(own)}>His own team</button><button type="button" aria-pressed={!own} onClick={() => setOwn(false)} className={pill(!own)}>A new team</button></div>
      <div className="relative mt-3 overflow-x-auto">
        <table className="w-full text-right text-sm tabular-nums">
          <caption className="sr-only">Maximum contract by experience for deals starting in {NOW.season}</caption>
          <thead className="text-xs text-slate-400"><tr className="border-b border-white/10"><th scope="col" className="py-2 text-left">Season</th>{MAX_TIERS.map((t) => <th key={t.id} scope="col">{t.label}<span className="block font-normal">{t.share * 100}% of cap</span></th>)}</tr></thead>
          <tbody>{plans[0].map((_, i) => <tr key={i} className="border-b border-white/5"><th scope="row" className="py-2 text-left font-normal">{seasonEndLabel(NOW.end + i)}</th>{plans.map((p, k) => <td key={k}><Money n={p[i]} /></td>)}</tr>)}</tbody>
          <tfoot><tr className="font-semibold"><th scope="row" className="py-2 text-left">Total</th>{plans.map((p, k) => <td key={k}><Money n={sumOf(p)} /></td>)}</tr></tfoot>
        </table>
      </div>
      <p className="mt-3 text-sm text-slate-300">His own team can offer five years with 8% raises. A new team can offer four years with 5% raises. Raises are a share of the first season’s pay. MVPs, Defensive Players of the Year and All-NBA picks can qualify for a higher tier early.</p>
      <details className="mt-3 text-sm"><summary className="min-h-9 cursor-pointer py-2 underline underline-offset-4">First-year maximum since 2017–18</summary>
        <div className="relative overflow-x-auto"><table className="w-full min-w-[420px] text-right tabular-nums"><thead className="text-xs text-slate-400"><tr><th scope="col" className="py-1 text-left">Season</th>{MAX_TIERS.map((t) => <th key={t.id} scope="col">{t.label}</th>)}</tr></thead>
          <tbody>{CAP_SEASONS.filter((s) => s.end >= 2018).map((s) => <tr key={s.season} className="border-t border-white/5"><th scope="row" className="py-1.5 text-left font-normal">{s.season}</th>{MAX_TIERS.map((t) => <td key={t.id}>{mil(maxSalary(s.season, t.share)!)}</td>)}</tr>)}</tbody></table></div>
        <p className="mt-2 text-xs text-slate-400">Before 2017–18 the maximum used a different cap calculation, so it is left out.</p></details>
      <p className="mt-3 text-xs text-slate-400"><DataBadge label="Estimated" /> ABO applies the league’s percentages to the cap. The {NOW.season} results match <SourceLink {...MAX_SOURCE} /> to within $1 a season. Rules: <SourceLink {...MAX_RULE_SOURCE} />.</p>
    </Panel>
  )
}

function Rookies({ ids, rookies, asOf }: ContractsProps) {
  const [year, setYear] = useState<'2025' | '2026'>('2026')
  const [all, setAll] = useState(false)
  const n = all ? 30 : 10
  return (
    <Panel id="rookie" title="Rookie contracts" subtitle="First-round picks sign four-year deals at amounts set by draft position. The last two years are team options.">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Draft class">{(['2026', '2025'] as const).map((y) => <button key={y} type="button" aria-pressed={year === y} onClick={() => setYear(y)} className={pill(year === y)}>{y} draft</button>)}</div>
      <div className="relative mt-3 overflow-x-auto">
        {year === '2025' ? (
          <table className="w-full min-w-[620px] text-right text-sm tabular-nums"><caption className="sr-only">2025 first-round rookie contracts</caption>
            <thead className="text-xs text-slate-400"><tr className="border-b border-white/10"><th scope="col" className="py-2 text-left">Pick</th><th scope="col" className="text-left">Player</th><th scope="col">2025–26</th><th scope="col">2026–27</th><th scope="col">2027–28 (option)</th><th scope="col">2028–29 (option)</th><th scope="col">Total</th></tr></thead>
            <tbody>{ROOKIE_SCALE_2025.slice(0, n).map(([name, ...v], i) => <tr key={name} className="border-b border-white/5"><td className="py-2 text-left text-slate-400">{i + 1}</td><th scope="row" className="text-left font-medium"><Player name={name} ids={ids} /></th>{v.map((x, k) => <td key={k} className={k === 4 ? 'font-semibold' : ''}>{mil(x)}</td>)}</tr>)}</tbody></table>
        ) : (
          <table className="w-full text-sm"><caption className="sr-only">2026 first-round picks and their first-year salaries</caption>
            <thead className="text-xs text-slate-400"><tr className="border-b border-white/10"><th scope="col" className="py-2 text-left">Pick</th><th scope="col" className="text-left">Player</th><th scope="col" className="text-left">Team</th><th scope="col" className="text-right">{NOW.season}</th></tr></thead>
            <tbody>{rookies.slice(0, n).map((r) => <tr key={r.name} className="border-b border-white/5"><td className="py-2 text-slate-400">{r.pick}</td><th scope="row" className="text-left font-medium"><Player name={r.name} ids={ids} /></th><td>{r.team || '–'}</td><td className="text-right tabular-nums">{r.salary === null ? <span className="text-slate-500">Not on file</span> : <>{usd.format(r.salary)}<NowLine now={r.salary} /></>}</td></tr>)}</tbody></table>
        )}
      </div>
      <button type="button" onClick={() => setAll((a) => !a)} className={`${pill(false)} mt-3`}>{all ? 'Show top 10' : 'Show all 30 picks'}</button>
      <p className="mt-3 text-xs text-slate-400">{year === '2025'
        ? <>Amounts are 120% of the league scale, which nearly every pick signs for. Source: <SourceLink {...ROOKIE_SOURCE} />.</>
        : <>Pick order: <SourceLink {...DRAFT_2026_SOURCE} />. Salaries come from the site’s contract list, dated {asOf}. Later years and totals for this class are not on file yet.</>} <DataBadge label="Reported" /></p>
    </Panel>
  )
}

const BASIS = { Reported: 'Reported', Estimated: 'Estimated', Projected: 'Estimated' } as const
const FROM = 2026, TO = Math.max(...EXTENSIONS.map((e) => e.start + e.years - 1))
function Extensions({ ids }: { ids: Record<string, number> }) {
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<'total' | 'year' | 'start'>('total')
  const [shown, setShown] = useState(12)
  const per = (e: Extension) => e.total / e.years
  const rows = useMemo(() => EXTENSIONS.filter((e) => !q.trim() || fold(`${e.name} ${e.team}`).includes(fold(q.trim())))
    .sort((a, b) => (sort === 'total' ? b.total - a.total : sort === 'year' ? per(b) - per(a) : b.start - a.start || b.total - a.total)), [q, sort])
  return (
    <Panel id="extensions" title="Contract values and timelines" subtitle={`${EXTENSIONS.length} extensions signed since July 2024, with total value and the seasons each one covers.`}>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-sm">Player or team<input type="search" value={q} onChange={(e) => { setQ(e.target.value); setShown(12) }} placeholder="Tatum or BOS" className={field} /></label>
        <label className="text-sm">Sort by<select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={field}><option value="total">Total value</option><option value="year">Average per season</option><option value="start">Latest start</option></select></label>
      </div>
      <p className="mt-3 text-sm text-slate-400" role="status">{rows.length} {rows.length === 1 ? 'contract' : 'contracts'}</p>
      <ul className="mt-1 divide-y divide-white/10" aria-label="Contract extensions">
        {rows.slice(0, shown).map((e) => (
          <li key={`${e.name}${e.start}`} className="py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><p className="font-semibold"><Player name={e.name} ids={ids} /></p><p className="text-xs text-slate-400">Signed with {e.team} · {e.kind}</p></div>
              <div className="shrink-0 text-right"><p className="text-lg font-bold tabular-nums">{mil(e.total)}</p><p className="text-xs text-slate-400">{e.years} {e.years === 1 ? 'year' : 'years'} · {mil(per(e))} a season</p></div>
            </div>
            <div className="mt-2 grid gap-0.5" style={{ gridTemplateColumns: `repeat(${TO - FROM + 1}, minmax(0, 1fr))` }} aria-hidden="true">
              {Array.from({ length: TO - FROM + 1 }, (_, i) => FROM + i).map((y) => { const on = y >= e.start && y < e.start + e.years, opt = on && y === e.start + e.years - 1 && /option/.test(e.note); return <span key={y} className={`h-2 rounded-sm ${opt ? 'border border-[#3987e5]' : on ? 'bg-[#3987e5]' : 'bg-white/10'}`} /> })}
            </div>
            <p className="mt-1 text-xs text-slate-300">{seasonEndLabel(e.start)}{e.years > 1 ? ` to ${seasonEndLabel(e.start + e.years - 1)}` : ''}{e.note ? `. ${e.note}` : ''}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400"><DataBadge label={BASIS[e.basis]} />{e.basis === 'Projected' ? 'The source’s projection: the cap for its first season is not set yet.' : e.basis === 'Estimated' ? 'Maximum deal, worked out from the final cap.' : ''}<SourceLink {...e.source} /></p>
          </li>
        ))}
      </ul>
      {!rows.length && <p className="mt-2 rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-slate-300">No extension on file matches. This list covers extensions only, not free-agent signings.</p>}
      {rows.length > shown && <button type="button" onClick={() => setShown((n) => n + 24)} className={`${pill(false)} mt-3`}>Show more</button>}
      <p className="mt-3 text-xs text-slate-400">Bars run from {seasonEndLabel(FROM)} to {seasonEndLabel(TO)}. An outlined block is an option year. These are future seasons, so they are scheduled or projected amounts and are not adjusted for inflation. Totals are contract value, not money received, and can include incentives or years that are not guaranteed. Free-agent contracts and a few smaller deals are not included. Jakob Poeltl and Jonathan Isaac are left out because the source gives two different lengths for their deals. Sources: {TRACKERS.map((t, i) => <span key={t.url}>{i ? ', ' : ''}<SourceLink {...t} /></span>)}, checked {CONTRACTS_CHECKED}.</p>
    </Panel>
  )
}

function Earnings({ ids, earned }: { ids: Record<string, number>; earned: ContractsProps['earned'] }) {
  const top = CAREER_EARNINGS[0][1]
  return (
    <Panel id="earnings" title="Highest career earnings" subtitle={`Total NBA salary, counting all of ${NOW.season}. Original on top, today’s dollars under it.`}>
      <ol className="space-y-2 text-sm">{CAREER_EARNINGS.map(([name, v], i) => <li key={name} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-2"><span className="tabular-nums text-slate-400">{i + 1}</span><span className="font-medium"><Player name={name} ids={ids} /></span><span className="text-right font-semibold tabular-nums">{usdCompact.format(v)}{earned[name] && <NowLine now={earned[name]} />}</span><span className="col-start-2 col-end-4 h-1.5 rounded-full bg-white/10" aria-hidden="true"><span className="block h-full rounded-full bg-[#3987e5]" style={{ width: `${(v / top) * 100}%` }} /></span></li>)}</ol>
      <p className="mt-3 text-xs text-slate-400">Salary only: no endorsements, before tax and league deductions. Trackers disagree by a few million dollars for some players. The original total is the tracker’s; the amount now adjusts each season on file and adds them, so it is left out when a season is missing. Source: <SourceLink {...EARNINGS_SOURCE} />, checked {CONTRACTS_CHECKED}. <DataBadge label="Reported" /></p>
    </Panel>
  )
}

function Converter({ presets }: { presets: ContractsProps['presets'] }) {
  const [season, setSeason] = useState(presets[0]?.season ?? '1997–98')
  const [text, setText] = useState(String(presets[0]?.amount ?? 33_140_000))
  const amount = Number(text.replace(/[^\d.]/g, ''))
  const ok = Number.isFinite(amount) && amount > 0
  const cap = SALARY_CAP[season], now = toNow(amount, Number(season.slice(0, 4)) + 1)
  return (
    <Panel id="then-now" title="Then and now" subtitle="Turn any salary since 1984–85 into today’s money, two different ways.">
      <div className="flex flex-wrap gap-2">{presets.map((p) => <button key={p.label} type="button" aria-pressed={season === p.season && amount === p.amount} onClick={() => { setSeason(p.season); setText(String(p.amount)) }} className={pill(season === p.season && amount === p.amount)}>{p.label}</button>)}</div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="text-sm">Salary in US dollars<input inputMode="numeric" value={text} onChange={(e) => setText(e.target.value)} className={field} /></label>
        <label className="text-sm">Season<select value={season} onChange={(e) => setSeason(e.target.value)} className={field}>{CAP_SEASONS.map((s) => <option key={s.season}>{s.season}</option>)}</select></label>
      </div>
      {!ok ? <p className="mt-3 text-sm text-amber-200" role="alert">Enter a salary above zero.</p> : (
        <dl className="mt-4 grid gap-3 sm:grid-cols-3" data-testid="then-now">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3"><dt className="text-sm text-slate-300">Share of that season’s cap</dt><dd className="mt-1 text-xl font-bold tabular-nums">{((amount / cap) * 100).toFixed(1)}%</dd><dd className="text-xs text-slate-400">The cap was {mil(cap)}</dd></div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3"><dt className="text-sm text-slate-300">Same share of today’s cap</dt><dd className="mt-1 text-xl font-bold tabular-nums">{usd.format((amount / cap) * CURRENT_CAP)}</dd><dd className="text-xs text-slate-400">In {CURRENT_CAP_SEASON}</dd></div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3"><dt className="text-sm text-slate-300">Salary Now</dt><dd className="mt-1 text-xl font-bold tabular-nums text-sky-300">{now === null ? 'No CPI on file' : usd.format(now)}</dd><dd className="text-xs text-slate-400">Adjusted for consumer prices</dd></div>
        </dl>
      )}
      <p className="mt-3 text-xs text-slate-400"><DataBadge label="Estimated" /> The cap share shows how big a contract was for its time. The price adjustment shows what the money could buy. The cap grew much faster than prices, so the two differ widely.</p>
      <CpiNote className="mt-1" />
    </Panel>
  )
}

export function ContractsCenter(props: ContractsProps) {
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="On this page" className="flex flex-wrap gap-2 text-sm">{[['cap', 'Salary cap'], ['max', 'Maximum contracts'], ['rookie', 'Rookie contracts'], ['extensions', 'Contract values'], ['earnings', 'Career earnings'], ['then-now', 'Then and now']].map(([h, l]) => <a key={h} href={`#${h}`} className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-3 hover:bg-white/5">{l}</a>)}<Link href="/finances#payroll" className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-3 hover:bg-white/5">Team payrolls</Link></nav>
      <CapHistory />
      <MaxContracts />
      <Rookies {...props} />
      <Extensions ids={props.ids} />
      <Earnings ids={props.ids} earned={props.earned} />
      <Converter presets={props.presets} />
    </div>
  )
}
