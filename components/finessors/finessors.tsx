'use client'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CpiNote, NowLine } from '@/components/salary/salary-now'
import { DataBadge, SourceLink } from '@/components/data-badge'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { Tabs, field, mil, panel, pct, readView, writeView } from '@/components/salary/parts'
import type { Source } from '@/lib/data-labels'
import type { Finessor } from '@/lib/finessors/data'
import { usd } from '@/lib/payroll'

type View = 'rank' | 'season' | 'records' | 'compare' | 'hall'
const VIEWS: [View, string][] = [['rank', 'Contract rankings'], ['hall', 'Hall of Fame'], ['season', 'This season'], ['records', 'Records'], ['compare', 'Compare']]
export type Now = { id: string; bref: string; name: string; team: string; pos: string; salary: number; value: number; high: number; gap: number; games: number; injury: string | null; perGame: number }
export type Idle = { id: string; bref: string; name: string; team: string; salary: number; injury: string | null }
type Props = { rows: Finessor[]; now: Now[]; idle: Idle[]; colors: Record<string, string>; meta: { season: string; statsAsOf: string; paySource: Source } }
type Sort = 'index' | 'gap' | 'cost' | 'today' | 'perGame' | 'perMinute' | 'decline' | 'roi'
const SORTS: Record<Sort, { label: string; get: (f: Finessor) => number; show: (f: Finessor) => string; sub: string }> = {
  index: { label: 'ABO Finesse Index', get: (f) => f.index, show: (f) => f.index.toFixed(1), sub: 'Finesse Index' },
  gap: { label: 'Largest estimated overpayment', get: (f) => f.gap, show: (f) => mil(f.gap), sub: 'above value' },
  roi: { label: 'Lowest return on pay', get: (f) => -f.roi, show: (f) => pct(f.roi, 0), sub: 'ABO ROI' },
  cost: { label: 'Pay, original dollars', get: (f) => f.cost, show: (f) => mil(f.cost), sub: 'original pay' },
  today: { label: 'Pay, today’s dollars', get: (f) => f.today, show: (f) => mil(f.today), sub: 'pay now' },
  perGame: { label: 'Most paid per game', get: (f) => f.perGame ?? 0, show: (f) => mil(f.perGame ?? 0), sub: 'per game' },
  perMinute: { label: 'Most paid per minute', get: (f) => f.perMinute ?? 0, show: (f) => usd.format(f.perMinute ?? 0), sub: 'per minute' },
  decline: { label: 'Biggest drop after signing', get: (f) => f.parts.decline, show: (f) => pct(f.parts.decline * 100, 0), sub: 'lower per game' },
}
const years = (f: Finessor) => `${f.first - 1}–${String(f.first + f.years - 1).slice(-2)}`

export function Finessors({ rows, now, idle, colors, meta }: Props) {
  const [view, setView] = useState<View>('rank')
  const [sort, setSort] = useState<Sort>('index'), [reason, setReason] = useState(''), [team, setTeam] = useState(''), [pos, setPos] = useState(''), [era, setEra] = useState(''), [limit, setLimit] = useState(20)
  useEffect(() => { const v = readView(VIEWS.map((x) => x[0])); if (v) setView(v) }, [])
  const list = useMemo(() => rows.filter((f) => (!reason || (f.reasons as string[]).includes(reason)) && (!team || f.team === team) && (!pos || f.pos === pos) && (!era || (era === '90' ? f.first <= 2000 : era === '00' ? f.first > 2000 && f.first <= 2010 : f.first > 2010))).sort((a, b) => SORTS[sort].get(b) - SORTS[sort].get(a)), [rows, reason, team, pos, era, sort])
  const reasons = [...new Set(rows.flatMap((f) => f.reasons))].sort(), teams = [...new Set(rows.map((f) => f.team))].sort()
  return (
    <div className="grid gap-6">
      <Tabs tabs={VIEWS} value={view} onChange={(v) => { setView(v); writeView(v, 'rank') }} label="Unfulfilling Salaries views" />
      <section className={panel} aria-labelledby="fi-h">
        <h2 id="fi-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>{VIEWS.find((v) => v[0] === view)![1]}</h2>
        {view === 'rank' && <>
          <p className="mt-1 text-sm text-slate-300">{rows.length} contracts researched so far, out of the hundreds signed since 1996. More will be added as their terms are checked. Open one for the full story.</p>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
            <label className="col-span-2 text-sm md:col-span-1">Rank by<select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={field}>{Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select></label>
            <label className="text-sm">What happened<select value={reason} onChange={(e) => setReason(e.target.value)} className={field}><option value="">Anything</option>{reasons.map((r) => <option key={r}>{r}</option>)}</select></label>
            <label className="text-sm">Signed by<select value={team} onChange={(e) => setTeam(e.target.value)} className={field}><option value="">All teams</option>{teams.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label className="text-sm">Position<select value={pos} onChange={(e) => setPos(e.target.value)} className={field}><option value="">All</option><option value="G">Guard</option><option value="F">Forward</option><option value="C">Center</option></select></label>
            <label className="text-sm">Began<select value={era} onChange={(e) => setEra(e.target.value)} className={field}><option value="">Any season</option><option value="90">1996–97 to 1999–00</option><option value="00">2000–01 to 2009–10</option><option value="10">2010–11 on</option></select></label>
          </div>
          <p role="status" className="mt-3 text-sm text-slate-400">{list.length} {list.length === 1 ? 'contract' : 'contracts'}</p>
          <ol className="mt-1 divide-y divide-white/10">{list.map((f, i) => (
            <li key={f.slug}><Link href={`/unfulfilling-salaries/${f.slug}`} className="flex min-h-16 items-center gap-3 border-l-4 py-2 pl-2 hover:bg-white/5" style={{ borderLeftColor: colors[f.team] }}>
              <span className="w-6 shrink-0 text-right text-sm tabular-nums text-slate-400">{i + 1}</span><PlayerHeadshot id={f.id} nbaId={Number(f.id)} name={f.name} team={f.team} size={40} />
              <span className="min-w-0 flex-1"><span className="block font-medium leading-tight">{f.name}</span><span className="flex items-start gap-1 text-xs text-slate-400"><TeamLogo team={f.team} size={14} />{f.team} · {f.years} years, {mil(f.total)} · {years(f)}</span><NowLine now={f.today} /></span>
              <span className="shrink-0 text-right"><span className="block text-lg font-semibold tabular-nums">{SORTS[sort].show(f)}</span><span className="block text-xs text-slate-400">{sort === 'index' ? f.level : SORTS[sort].sub}</span></span><span aria-hidden="true" className="text-slate-400">›</span>
            </Link></li>
          ))}</ol>
          {!list.length && <p className="mt-2 text-sm text-slate-300">No contract matches all of these. Clear a filter.</p>}
          <p className="mt-4 text-sm text-slate-300">Checked but not ranked: Hassan Whiteside’s $98 million Miami contract came out at about fair value. Jontay Porter only had two-way and other small deals, so there is no major contract to judge. Keith Van Horn’s and Erick Dampier’s contract totals are still waiting on a reliable source.</p>
        </>}
        {view === 'hall' && <>
          <p className="mt-1 text-sm text-slate-300">The six highest Finesse Index scores among the contracts researched so far.</p>
          <ol className="mt-4 grid gap-4">{rows.slice(0, 6).map((f) => (
            <li key={f.slug}><Link href={`/unfulfilling-salaries/${f.slug}`} className="block overflow-hidden rounded-2xl border border-white/15 p-5 transition-colors hover:border-white/40 md:p-8" style={{ background: `linear-gradient(115deg, ${colors[f.team]}55, rgba(2,6,23,0.92) 55%)` }}>
              <span className="flex items-center gap-4"><PlayerHeadshot id={f.id} nbaId={Number(f.id)} name={f.name} team={f.team} size={88} /><span className="min-w-0"><span className="block text-xs text-slate-300">No. {f.rank}. {f.team}, signed {f.signed}</span><span className="block text-balance text-2xl font-bold leading-tight tracking-tight md:text-5xl">{f.name}</span><span className="block text-sm text-slate-200">{f.years} years, {mil(f.total)}</span><NowLine now={f.today} className="text-sm" /></span></span>
              <span className="mt-5 grid grid-cols-3 gap-3"><Big v={mil(f.gap)} l="above estimated value" /><Big v={`${f.games}`} l={`of ${f.possible} games`} /><Big v={f.index.toFixed(1)} l="Finesse Index" /></span>
              {f.stars.length > 0 && <span className="mt-4 block text-sm text-slate-300">Before it: {f.stars.join('. ')}.</span>}
              <span className="mt-2 block text-sm text-slate-200">{f.after}</span>
            </Link></li>
          ))}</ol>
        </>}
        {view === 'season' && <>
          <p className="mt-1 text-sm text-slate-300">Players whose estimated value so far is furthest below their {meta.season} salary. The season is about a third done, so this will change. Injuries lower value and are listed where reported.</p>
          <ol className="mt-3 divide-y divide-white/10">{now.slice(0, limit).map((r, i) => (
            <li key={r.bref} className="flex items-center gap-3 py-2"><span className="w-6 shrink-0 text-right text-sm tabular-nums text-slate-400">{i + 1}</span><PlayerHeadshot id={r.bref} nbaId={r.id ? Number(r.id) : undefined} name={r.name} team={r.team} size={40} />
              <span className="min-w-0 flex-1"><Link href={`/player/${r.id}`} className="font-medium leading-tight underline decoration-white/30 underline-offset-4">{r.name}</Link><span className="block text-xs text-slate-400">{r.team} · {r.games} games · {mil(r.perGame)} per game played</span>{r.injury && <span className="block text-xs text-amber-200">{r.injury}</span>}</span>
              <span className="shrink-0 text-right"><span className="block text-lg font-semibold tabular-nums text-rose-300">−{mil(r.gap)}</span><span className="block text-xs text-slate-400">Paid {mil(r.salary)}</span><NowLine now={r.salary} /></span></li>
          ))}</ol>
          {now.length > limit && <button type="button" onClick={() => setLimit(now.length)} className="mt-3 h-11 rounded-lg border border-white/20 px-4 text-sm hover:bg-white/5">Show all {now.length}</button>}
          <h3 className="mt-6 font-semibold">No games yet this season</h3><p className="mt-1 text-sm text-slate-300">Listed apart because there is no production to judge. Most are hurt or no longer on a team.</p>
          <ul className="mt-2 divide-y divide-white/10 text-sm">{idle.map((r) => <li key={r.bref} className="flex justify-between gap-3 py-2"><span>{r.name} <span className="text-xs text-slate-400">{r.team}{r.injury ? `, ${r.injury.toLowerCase()}` : ''}</span></span><span className="text-right tabular-nums">{mil(r.salary)}<NowLine now={r.salary} /></span></li>)}</ul>
        </>}
        {view === 'records' && <Records rows={rows} />}
        {view === 'compare' && <Compare rows={rows} />}
        <CpiNote current={view === 'season'} className="mt-4" />
        <p className="mt-1 text-xs text-slate-400"><DataBadge label="Estimated" /> {view === 'season' ? <>Salaries: <SourceLink {...meta.paySource} />. Statistics through {meta.statsAsOf}. </> : 'Contract totals are reported figures, linked on each story. '}Value is modeled from box-score statistics. <a className="underline" href="/methodology#finesse">How the Finesse Index works</a>.</p>
      </section>
    </div>
  )
}
const Big = ({ v, l }: { v: string; l: string }) => <span><span className="block text-xl font-bold tabular-nums md:text-4xl">{v}</span><span className="block text-xs text-slate-300">{l}</span></span>

function Records({ rows }: { rows: Finessor[] }) {
  const boards: [string, string, (f: Finessor) => number, (f: Finessor) => string][] = [
    ['Paid for seasons with no games', 'Whole seasons he did not play for a team paying him, including after a release', (f) => f.zero.pay, (f) => `${mil(f.zero.pay)}, ${f.zero.seasons} ${f.zero.seasons === 1 ? 'season' : 'seasons'}`],
    ['Highest cost per game', 'Pay divided by games', (f) => f.perGame ?? 0, (f) => mil(f.perGame ?? 0)],
    ['Highest cost per minute', 'Pay divided by minutes', (f) => f.perMinute ?? 0, (f) => usd.format(f.perMinute ?? 0)],
    ['Highest cost per point', 'Pay divided by points', (f) => f.perPoint ?? 0, (f) => usd.format(f.perPoint ?? 0)],
    ['Largest contract overpayment', 'Pay minus estimated value', (f) => f.gap, (f) => mil(f.gap)],
    ['Largest one-season overpayment', 'Season pay is an even split by salary cap', (f) => f.worst.pay! - (f.worst.phase === 'left' ? 0 : f.worst.value), (f) => `${mil(f.worst.pay! - (f.worst.phase === 'left' ? 0 : f.worst.value))}, ${f.worst.season}`],
    ['Biggest drop in production', 'Per-game value against the three seasons before', (f) => f.parts.decline, (f) => pct(f.parts.decline * 100, 0)],
    ['Largest share of the cap', 'Average over the contract', (f) => f.capShare, (f) => pct(f.capShare * 100, 0)],
  ]
  return <><p className="mt-1 text-sm text-slate-300">Among the {rows.length} contracts researched so far, not every NBA contract. Buyout and dead-cap records are left out because most amounts are not on file.</p>
    <div className="mt-4 grid gap-6 md:grid-cols-2">{boards.map(([title, sub, get, show]) => (
      <div key={title}><h3 className="font-semibold">{title}</h3><p className="text-xs text-slate-400">{sub}</p><ol className="mt-2 divide-y divide-white/10 text-sm">{[...rows].filter((f) => get(f) > 0).sort((a, b) => get(b) - get(a)).slice(0, 5).map((f, i) => <li key={f.slug} className="flex justify-between gap-3 py-2"><Link href={`/unfulfilling-salaries/${f.slug}`} className="underline decoration-white/30 underline-offset-4">{i + 1}. {f.name}, {f.team}</Link><span className="shrink-0 text-right font-medium tabular-nums">{show(f)}</span></li>)}</ol></div>
    ))}</div></>
}

const LINES = ['#3987e5', '#d95926', '#c9a227']
function Compare({ rows }: { rows: Finessor[] }) {
  const [picked, setPicked] = useState([rows[0].slug, rows[1].slug, ''])
  const chosen = picked.map((s) => rows.find((f) => f.slug === s)).filter((f): f is Finessor => Boolean(f))
  const data = Array.from({ length: 10 }, (_, i) => i - 3).map((t) => ({ t: t < 0 ? `${-t} before` : `Year ${t + 1}`, ...Object.fromEntries(chosen.map((f) => { const r = f.rows.find((x) => x.end === f.first + t); return [f.slug, r && r.phase !== 'left' ? Math.round(r.share * 1000) / 10 : r ? 0 : null] })) }))
  const facts: [string, (f: Finessor) => string][] = [['Contract', (f) => `${f.years} years, ${mil(f.total)}`], ['Pay counted', (f) => mil(f.cost)], ['Pay now', (f) => mil(f.today)], ['Share of the cap', (f) => pct(f.capShare * 100, 0)], ['Estimated value', (f) => mil(f.value)], ['Overpayment', (f) => mil(f.gap)], ['Games', (f) => `${f.games} of ${f.possible}`], ['Per game', (f) => (f.perGame ? mil(f.perGame) : 'None played')], ['Finesse Index', (f) => f.index.toFixed(1)]]
  return <>
    <p className="mt-1 text-sm text-slate-300">Each line is a player’s estimated production as a share of the salary cap, lined up by when the contract began.</p>
    <div className="mt-4 grid gap-3 md:grid-cols-3">{picked.map((p, i) => <label key={i} className="text-sm">{i < 2 ? `Contract ${i + 1}` : 'Contract 3 (optional)'}<select value={p} onChange={(e) => setPicked((l) => l.map((x, k) => (k === i ? e.target.value : x)))} className={field}>{i === 2 && <option value="">None</option>}{[...rows].sort((a, b) => a.name.localeCompare(b.name)).map((f) => <option key={f.slug} value={f.slug} disabled={picked.includes(f.slug) && f.slug !== p}>{f.name}, {f.team} {years(f)}</option>)}</select></label>)}</div>
    <div role="img" aria-label="Line chart of estimated production before and during each contract. The table below has the totals." className="mt-4"><ResponsiveContainer width="100%" height={300}><LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
      <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} /><XAxis dataKey="t" stroke="rgba(226,232,240,0.6)" fontSize={11} minTickGap={12} /><YAxis tickFormatter={(v) => `${v}%`} stroke="rgba(226,232,240,0.6)" fontSize={11} width={40} />
      <Tooltip contentStyle={{ background: 'rgba(2,6,23,0.95)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 12 }} formatter={(v) => `${v}% of cap`} /><Legend wrapperStyle={{ fontSize: 12 }} formatter={(v) => <span className="text-slate-200">{v}</span>} />
      {chosen.map((f, i) => <Line key={f.slug} dataKey={f.slug} name={`${f.name}, ${f.team}`} stroke={LINES[i]} strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />)}
    </LineChart></ResponsiveContainer></div>
    <div className="relative mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="text-xs text-slate-400"><th className="py-2 pr-3 font-normal">&nbsp;</th>{chosen.map((f) => <th key={f.slug} className="py-2 pr-3 font-semibold text-white">{f.name}</th>)}</tr></thead><tbody className="divide-y divide-white/10">{facts.map(([k, get]) => <tr key={k}><th scope="row" className="py-2 pr-3 font-normal text-slate-400">{k}</th>{chosen.map((f) => <td key={f.slug} className="py-2 pr-3 tabular-nums">{get(f)}</td>)}</tr>)}</tbody></table></div>
  </>
}
