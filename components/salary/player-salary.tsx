'use client'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import { DataBadge, SourceLink } from '@/components/data-badge'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { Tabs, WorthFacts, field, mil, panel, pct, readView, signed, tone, writeView } from '@/components/salary/parts'
import type { Source } from '@/lib/data-labels'
import { usd } from '@/lib/payroll'
import { fold } from '@/lib/players/search.mjs'
import type { Underpaid } from '@/lib/finessors/underpaid'
import type { SalaryRow } from '@/lib/salary/data'
import type { PastRow } from '@/lib/salary/past'
import { CpiNote, MoneyToggle, NowLine, SalaryPair, type Money } from '@/components/salary/salary-now'
import { useSalaries } from '@/components/salary/use-salaries'
import { CURRENT_END } from '@/lib/cpi'
import { TIERS } from '@/lib/salary/model'

type View = 'salary' | 'efficiency' | 'compare' | 'steals' | 'legends'
const VIEWS: [View, string][] = [['salary', 'Highest paid'], ['efficiency', 'Best value for salary'], ['compare', 'Salary vs. production'], ['steals', 'Contract steals'], ['legends', 'Underpaid legends']]
const PAGE = 25
export type PlayerSalaryProps = { rows: SalaryRow[]; past: { year: number; season: string; players: number }[]; meta: { season: string; payAsOf: string; statsAsOf: string; paySource: Source }; rated: number; legends: Underpaid[] }
type Item = SalaryRow & { worth: NonNullable<SalaryRow['worth']>; paidRank: number; madeRank: number; valueRank: number }

export function PlayerSalary({ rows, past, meta, rated, legends }: PlayerSalaryProps) {
  const [view, setView] = useState<View>('salary')
  const [season, setSeason] = useState(meta.season)
  const [q, setQ] = useState(''), [team, setTeam] = useState(''), [pos, setPos] = useState(''), [band, setBand] = useState(''), [tier, setTier] = useState(''), [worst, setWorst] = useState(false)
  const [limit, setLimit] = useState(PAGE)
  const [money, setMoney] = useState<Money>('original'), [low, setLow] = useState(false)
  useEffect(() => { const v = readView(VIEWS.map((x) => x[0])); if (v) setView(v) }, [])
  useEffect(() => { setLimit(PAGE) }, [view, season, q, team, pos, band, tier, worst, money, low])
  const pick = (v: View) => { setView(v); writeView(v, 'salary') }
  const old = view === 'salary' && season !== meta.season
  const teams = useMemo(() => [...new Set(rows.map((r) => r.team))].sort(), [rows])
  const inBand = (n: number) => !band || (band === 'low' ? n < 5e6 : band === 'mid' ? n >= 5e6 && n < 2e7 : band === 'high' ? n >= 2e7 && n < 4e7 : n >= 4e7)
  const list = useMemo(() => {
    const term = fold(q.trim())
    const base = rows.filter((r) => (!term || fold(r.name).includes(term)) && (!team || r.team === team) && (!pos || r.pos.includes(pos)) && inBand(r.salary))
    if (view === 'salary') return low ? [...base].reverse() : base
    const has = base.filter((r): r is Item => r.worth !== null && (!tier || r.worth.tier === tier))
    if (view === 'steals') return has.filter((r) => r.salary < 2e7 && r.worth.low > r.salary).sort((a, b) => b.worth.surplus - a.worth.surplus)
    if (view === 'compare') return has.sort((a, b) => (worst ? a.worth.surplus - b.worth.surplus : b.worth.surplus - a.worth.surplus))
    return has.sort((a, b) => (worst ? a.worth.index - b.worth.index : b.worth.index - a.worth.index))
  }, [rows, view, q, team, pos, band, tier, worst, low]) // eslint-disable-line react-hooks/exhaustive-deps
  const every = season === 'all', at = past.find((s) => s.season === season)
  const file = useSalaries<PastRow[]>(old ? `/api/salaries/${every ? 'all' : at?.year}` : null)
  const oldList = useMemo(() => {
    const get = (r: PastRow) => (money === 'now' ? r.now ?? 0 : r.salary)
    const ranked = [...(file.data ?? [])].sort((a, b) => get(b) - get(a)).slice(0, every ? 300 : undefined).map((r, i) => ({ ...r, rank: i + 1 }))
    const term = fold(q.trim())
    return (low ? ranked.reverse() : ranked).filter((r) => !term || fold(`${r.name} ${r.team}`).includes(term))
  }, [file.data, money, low, q, every])
  const intro: Record<View, string> = {
    salary: every ? 'The 300 largest single-season salaries on file since 1990–91, plus some earlier stars.' : old ? `${at?.players} players with a salary on file for ${season}. A few are missing.` : `${rows.length} players with a listed ${meta.season} salary, highest first.`,
    efficiency: `Production compared with pay for ${rated} players who have played enough to judge.`,
    compare: 'Each dot is a player. Above the line, he has produced more than his salary. Below it, less.',
    steals: 'Players under $20M whose whole estimated range is above their salary, ordered by surplus.',
    legends: 'All-Star players in seasons when their production was worth at least 1.5 times their pay.',
  }
  return (
    <div className="grid gap-6">
      <Link href="/player-worth" className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-[var(--team-accent)] bg-slate-950/80 px-5 py-3 hover:bg-slate-900"><span><span className="block font-semibold">What Is This Player Worth?</span><span className="block text-sm text-slate-300">Pick anyone and see a fair salary</span></span><span aria-hidden="true">›</span></Link>
      <Tabs tabs={VIEWS} value={view} onChange={pick} label="Player salary views" />
      {view === 'legends' ? <section className={panel} aria-labelledby="ul-h">
        <h2 id="ul-h" className="text-xl font-semibold text-emerald-300">Underpaid legends</h2>
        <p className="mt-1 text-sm text-slate-300">{intro.legends}</p>
        <p className="mt-1 text-sm text-amber-200">Covers 1996–97 to 2025–26. The top 60 are shown. Some salaries are not on file.</p>
        <ol className="mt-4 grid gap-3 md:grid-cols-2">{legends.slice(0, 60).map((l, i) => (
          <li key={l.id + l.season} className="rounded-xl border border-emerald-300/25 bg-gradient-to-br from-emerald-950/50 to-slate-950 p-4">
            <div className="flex items-center gap-3"><PlayerHeadshot id={l.bref} nbaId={Number(l.id)} name={l.name} team={l.team} size={56} /><div className="min-w-0 flex-1"><p className="text-xs text-slate-400">{i + 1}. {l.season}, {l.team}</p><Link href={`/player/${l.id}`} className="text-lg font-bold leading-tight">{l.name}</Link>{l.honors.length > 0 && <p className="text-xs text-emerald-200">{l.honors.join(', ')}</p>}</div><p className="shrink-0 text-right"><span className="block text-lg font-semibold tabular-nums text-emerald-300">+{mil(l.value - l.salary)}</span><span className="block text-xs text-slate-400">ROI +{pct(l.roi, 0)}</span></p></div>
            <p className="mt-3 text-sm text-slate-300">Paid <a className="underline underline-offset-4" href={l.source} target="_blank" rel="noreferrer">{mil(l.salary)}</a>, worth about {mil(l.value)}. {l.line}.</p><p className="mt-1 text-sm">Salary Now: <span className="font-semibold text-sky-300">{l.now === null ? 'no CPI on file' : mil(l.now)}</span></p>
          </li>
        ))}</ol>
        <p className="mt-4 text-xs text-slate-400"><DataBadge label="Estimated" /> Modeled from box scores in that season’s cap dollars. <a className="underline" href="/methodology#finesse">Method</a>. The opposite list is <Link className="underline" href="/unfulfilling-salaries">Unfulfilling Salaries</Link>.</p>
      </section> : <section className={panel} aria-labelledby="ps-h">
        <h2 id="ps-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>{VIEWS.find((v) => v[0] === view)![1]}</h2>
        <p className={`mt-1 text-sm ${old ? 'text-amber-200' : 'text-slate-300'}`}>{intro[view]}</p>
        {view === 'compare' && <Dots rows={rows.filter((r): r is Item => r.worth !== null)} on={new Set(list.map((r) => r.bref))} />}
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
          <label className="col-span-2 text-sm md:col-span-1">Find a player<input type="search" value={q} onChange={(e) => setQ(e.target.value)} className={field} /></label>
          {view === 'salary' && <label className="col-span-2 text-sm md:col-span-1">Season<select value={season} onChange={(e) => setSeason(e.target.value)} className={field}><option value={meta.season}>{meta.season}</option><option value="all">All seasons, top 300</option>{past.map((s) => <option key={s.season} value={s.season}>{s.season}</option>)}</select></label>}
          {!old && <><label className="text-sm">Team<select value={team} onChange={(e) => setTeam(e.target.value)} className={field}><option value="">All</option>{teams.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label className="text-sm">Position<select value={pos} onChange={(e) => setPos(e.target.value)} className={field}><option value="">All</option><option value="G">Guard</option><option value="F">Forward</option><option value="C">Center</option></select></label>
            {view !== 'steals' && <label className="text-sm">Salary<select value={band} onChange={(e) => setBand(e.target.value)} className={field}><option value="">Any</option><option value="low">Under $5M</option><option value="mid">$5M to $20M</option><option value="high">$20M to $40M</option><option value="top">$40M or more</option></select></label>}
            {(view === 'efficiency' || view === 'compare') && <label className="text-sm">Order<select value={worst ? 'w' : 'b'} onChange={(e) => setWorst(e.target.value === 'w')} className={field}><option value="b">Best first</option><option value="w">Lowest first</option></select></label>}
            {view === 'efficiency' && <label className="text-sm">Class<select value={tier} onChange={(e) => setTier(e.target.value)} className={field}><option value="">All</option>{TIERS.map(([t]) => <option key={t}>{t}</option>)}</select></label>}</>}
        </div>
        {view === 'salary' && <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end"><MoneyToggle value={money} onChange={setMoney} /><label className="text-sm">Order<select value={low ? 'l' : 'h'} onChange={(e) => setLow(e.target.value === 'l')} className={field}><option value="h">Highest to lowest</option><option value="l">Lowest to highest</option></select></label></div>}
        {old && file.failed && <p className="mt-3 rounded-lg border border-amber-300/30 p-3 text-sm text-amber-200">That list did not load. <button type="button" onClick={file.retry} className="min-h-9 underline">Try again</button></p>}
        <p role="status" className="mt-3 text-sm text-slate-400">{old && !file.data ? (file.failed ? '' : 'Loading salaries…') : old ? oldList.length : list.length} {(old ? oldList.length : list.length) === 1 ? 'player' : 'players'}</p>
        {old ? (
          <ol className="mt-2 divide-y divide-white/10">{oldList.slice(0, limit).map((r) => (
            <li key={r.name + r.season + r.salary} className="flex items-start gap-3 py-3 text-sm"><span className="w-7 shrink-0 pt-2 text-right tabular-nums text-slate-400">{r.rank}</span><PlayerHeadshot id={r.id ? `nba-${r.id}` : r.bref || r.name} nbaId={r.id ? Number(r.id) : undefined} name={r.name} size={40} />
              <span className="min-w-0 flex-1">{r.id ? <Link href={`/player/${r.id}`} className="block font-medium underline decoration-white/30 underline-offset-4">{r.name}</Link> : <span className="block font-medium">{r.name}</span>}<span className="block text-xs text-slate-400">{every ? `${r.season} · ` : ''}{r.team ? `${r.team} · ` : ''}<a className="underline" href={r.source} target="_blank" rel="noreferrer">Source</a></span></span>
              <span className="shrink-0 text-right tabular-nums"><span className="block font-semibold">{mil(r.salary)}</span><NowLine now={r.now} className="font-semibold" /><span className="block text-xs text-slate-400">{r.cap === null ? '' : `${pct(r.cap * 100)} of cap`}</span></span></li>
          ))}</ol>
        ) : <ol className="mt-2 divide-y divide-white/10">{list.slice(0, limit).map((r, i) => <Row key={r.bref} r={r} n={view === 'salary' ? r.rank : i + 1} view={view} rated={rated} />)}</ol>}
        {(!old || file.data) && !(old ? oldList : list).length && <p className="mt-2 rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-slate-300">Nobody matches. Clear a filter or try another name.</p>}
        {(old ? oldList : list).length > limit && <button type="button" onClick={() => setLimit((n) => n + 50)} className="mt-3 h-11 rounded-lg border border-white/20 px-4 text-sm hover:bg-white/5">Show more</button>}
        <CpiNote current={!old || every} className="mt-4" />
        <p className="mt-1 text-xs text-slate-400">{old ? <>Each row links its source. <a className="underline" href="/methodology#inflation">Where past salaries come from</a>. </> : <>Salaries: <SourceLink {...meta.paySource} />, listed {meta.payAsOf}. </>}{view === 'salary' ? <DataBadge label="Reported" /> : <>Statistics through {meta.statsAsOf}. Injuries lower a player’s value because he has produced less so far. That is not a judgment of him. <a className="underline" href="/methodology#salary-value">How the estimate works</a>.</>}</p>
      </section>}
    </div>
  )
}

function Row({ r, n, view, rated }: { r: SalaryRow; n: number; view: View; rated: number }) {
  const w = r.worth
  const main = view === 'salary' || !w ? mil(r.salary) : view === 'efficiency' ? w.index.toFixed(1) : signed(w.surplus)
  const sub = view === 'salary' || !w ? `${pct(r.cap * 100)} of cap` : view === 'efficiency' ? `${w.tier}, paid ${mil(r.salary)}` : `Paid ${mil(r.salary)}`
  const facts: [string, string][] = [
    ['Original Salary this season', usd.format(r.salary)], ['Salary Now', usd.format(r.salary)], ['Contract type', r.contract?.type ?? 'Not on file'], ['Total contract value (reported, includes future years)', r.contract?.total ? mil(r.contract.total) : 'Not on file'], ['Length', r.contract?.years ? `${r.contract.years} ${r.contract.years === 1 ? 'year' : 'years'}` : 'Not on file'],
    ['Last season', r.contract?.ends ?? 'Not on file'], ['Options', /option/i.test(r.contract?.note ?? '') ? r.contract!.note : r.contract ? 'None listed' : 'Not on file'], ['Guaranteed money', 'Not on file'], ['Career earnings', r.career ? mil(r.career) : 'Not on file'], ['Career earnings now', r.careerNow ? mil(r.careerNow) : 'Not on file'],
  ]
  return (
    <li><details className="group">
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 py-2 hover:bg-white/5 [&::-webkit-details-marker]:hidden">
        <span className="w-7 shrink-0 text-right text-sm tabular-nums text-slate-400">{n}</span>
        <PlayerHeadshot id={r.bref} name={r.name} team={r.team} nbaId={r.id ? Number(r.id) : undefined} size={40} />
        <span className="min-w-0 flex-1"><span className="block font-medium leading-tight">{r.name}</span><span className="flex items-start gap-1 text-xs text-slate-400"><TeamLogo team={r.team} size={14} />{[r.team, r.pos, r.age !== null ? `age ${r.age}` : ''].filter(Boolean).join(' · ')}</span></span>
        <span className="shrink-0 text-right"><span className={`block text-lg font-semibold tabular-nums ${w && view !== 'salary' ? tone(w, r.salary) : ''}`}>{main}</span>{(view === 'salary' || !w) && <NowLine now={r.salary} />}<span className="block text-xs text-slate-400">{sub}</span></span>
        <span aria-hidden="true" className="shrink-0 text-slate-400 transition-transform group-open:rotate-90 motion-reduce:transition-none">›</span>
      </summary>
      <div className="pb-5 pl-10 pt-1">
        <p className="text-sm text-slate-300">{r.line ? `${r.line} in ${r.games} games` : 'No games this season.'}{r.injury ? `. ${r.injury}.` : ''}</p>
        {w ? <>
          <WorthFacts w={w} pay={r.salary} payLabel="Salary" />
          <p className="mt-3 text-sm text-slate-300">{explain(r as Item, rated)}</p>
        </> : <p className="mt-3 text-sm text-slate-300">Value not estimated: he has not played enough this season to judge.</p>}
        <h3 className="mt-4 text-sm font-semibold">Contract</h3>
        <dl className="mt-2 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">{facts.map(([k, v]) => <div key={k}><dt className="text-xs text-slate-400">{k}</dt><dd className={v === 'Not on file' ? 'text-slate-500' : / [Nn]ow$/.test(k) ? 'font-medium text-sky-300' : 'font-medium'}>{v}</dd></div>)}</dl>
        {r.next && <p className="mt-2 text-sm text-slate-300">{r.next}.</p>}
        <p className="mt-3 flex flex-wrap gap-4 text-sm">{r.id && <Link className="underline underline-offset-4" href={`/player/${r.id}`}>Full profile</Link>}{w && <Link className="underline underline-offset-4" href={`/player-worth?player=${r.bref}`}>What is he worth?</Link>}<Link className="underline underline-offset-4" href={`/team-salary?team=${r.team}`}>{r.team} payroll</Link></p>
      </div>
    </details></li>
  )
}
/** Plain sentence built only from the numbers shown. */
function explain(r: Item, rated: number) {
  const gap = r.paidRank - r.madeRank
  const where = `He ranks ${r.paidRank} in pay and ${r.madeRank} in estimated production among ${rated} rated players`
  const kind = r.contract?.type === 'Rookie contract' ? ' His pay is set by draft position, which often leaves early stars underpaid.' : r.contract?.type === 'Maximum extension' ? ' The league’s maximum limits his salary, whatever he produces.' : ''
  return `${where}, ${gap === 0 ? 'an even match' : `${Math.abs(gap)} ${Math.abs(gap) === 1 ? 'place' : 'places'} ${gap > 0 ? 'higher in production' : 'higher in pay'}`}.${kind}`
}

function Dots({ rows, on }: { rows: Item[]; on: Set<string> }) {
  const data = rows.map((r) => ({ name: r.name, team: r.team, pay: r.salary / 1e6, value: r.worth.value / 1e6, fill: r.worth.low > r.salary ? '#34d399' : r.worth.high < r.salary ? '#fb7185' : '#94a3b8', shown: on.has(r.bref) }))
  const top = Math.ceil(Math.max(...data.map((d) => Math.max(d.pay, d.value))) / 10) * 10
  return (
    <div className="mt-4">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">{[['#34d399', 'Produced more than paid'], ['#94a3b8', 'Close to salary'], ['#fb7185', 'Produced less than paid']].map(([c, l]) => <li key={l} className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: c }} />{l}</li>)}</ul>
      <div role="img" aria-label={`Scatter plot of salary against estimated production value for ${rows.length} players. The list below has the same figures.`} className="mt-2">
        <ResponsiveContainer width="100%" height={360}>
          <ScatterChart margin={{ top: 8, right: 12, bottom: 22, left: 0 }}>
            <CartesianGrid stroke="rgba(255,255,255,0.08)" />
            <XAxis type="number" dataKey="pay" name="Salary" domain={[0, 70]} ticks={[0, 20, 40, 60]} tickFormatter={(v) => `$${v}M`} stroke="rgba(226,232,240,0.6)" fontSize={11} label={{ value: 'Salary', position: 'insideBottom', offset: -12, fill: '#cbd5e1', fontSize: 12 }} />
            <YAxis type="number" dataKey="value" name="Estimated value" domain={[0, top]} tickFormatter={(v) => `$${v}M`} stroke="rgba(226,232,240,0.6)" fontSize={11} width={48} />
            <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 70, y: 70 }]} stroke="rgba(255,255,255,0.5)" />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} content={({ active, payload }) => { const d = active ? (payload?.[0]?.payload as (typeof data)[number] | undefined) : undefined; return d ? <div className="rounded-xl border border-white/15 bg-slate-950/95 px-3 py-2 text-sm"><p className="font-semibold">{d.name} <span className="font-normal text-slate-400">{d.team}</span></p><p>Paid ${d.pay.toFixed(1)}M, worth about ${d.value.toFixed(1)}M</p></div> : null }} />
            <Scatter data={data} isAnimationActive={false}>{data.map((d) => <Cell key={d.name} fill={d.fill} fillOpacity={d.shown ? 0.9 : 0.12} />)}</Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-slate-400">The white line is where value equals salary. Filters below dim everyone else.</p>
    </div>
  )
}
