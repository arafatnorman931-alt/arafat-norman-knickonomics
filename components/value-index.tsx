'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { PlayerHeadshot } from '@/components/media'
import { CONTRACT_SHARE, TIERS, rate, type Input, type Result, type ValuePlayer } from '@/lib/value/model'
import { fold } from '@/lib/players/search.mjs'
import { franchiseAbbr } from '@/lib/media'

type Set_ = { players: ValuePlayer[]; inputs: Input[] }
type View = 'season' | 'careers'
type Sort = 'index' | 'performance' | 'surplus' | 'overpaid'
const PAGE = 25
const field = 'mt-1 block h-11 w-full min-w-0 rounded-lg border border-white/20 bg-slate-950 px-2 text-base'
const pill = (on: boolean) => `min-h-11 rounded-full border px-4 text-sm ${on ? 'border-white bg-white/15 font-semibold' : 'border-white/20 hover:border-white/50'}`
const panel = 'rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6'
const money = (n: number) => (Math.abs(n) >= 1e6 ? `$${(Math.abs(n) / 1e6).toFixed(1)}M` : `$${Math.round(Math.abs(n) / 1e3)}K`)
const gap = (n: number) => (Math.abs(n) < 5e4 ? 'About as expected' : `${money(n)} ${n > 0 ? 'under' : 'over'} the pay line`)
const PRESETS: Record<View, { label: string; boost: Record<string, number> | null }[]> = {
  season: [{ label: 'ABO default', boost: null }, { label: 'Offense first', boost: { production: 30, efficiency: 25, offense: 35, defense: 0, availability: 5, team: 5 } }, { label: 'Defense first', boost: { production: 10, efficiency: 5, offense: 5, defense: 55, availability: 10, team: 15 } }, { label: 'Equal', boost: {} }],
  careers: [{ label: 'ABO default', boost: null }, { label: 'Playoffs first', boost: { production: 10, efficiency: 10, impact: 20, defense: 5, availability: 5, consistency: 5, playoffs: 45 } }, { label: 'Efficiency first', boost: { production: 10, efficiency: 45, impact: 25, defense: 5, availability: 5, consistency: 5, playoffs: 5 } }, { label: 'Equal', boost: {} }],
}
const defaults = (s: Set_) => s.inputs.map((i) => i.weight)
const numbers = (raw: string | null, n: number) => { const a = (raw ?? '').split('-').map(Number); return raw && a.length === n && a.every((x) => Number.isInteger(x) && x >= 0 && x <= 100) ? a : null }

export function ValueIndex({ season, careers, seasonLabel }: { season: Set_; careers: Set_; seasonLabel: string }) {
  const [view, setView] = useState<View>('season')
  const [w, setW] = useState({ season: defaults(season), careers: defaults(careers) })
  const [share, setShare] = useState(CONTRACT_SHARE)
  const [sort, setSort] = useState<Sort>('index')
  const [q, setQ] = useState(''), [team, setTeam] = useState(''), [pos, setPos] = useState(''), [tier, setTier] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const ready = useRef(false)

  // The address bar carries the settings, so a ranking can be shared.
  useEffect(() => {
    const u = new URLSearchParams(window.location.search)
    const v: View = u.get('view') === 'careers' ? 'careers' : 'season'
    const got = numbers(u.get('w'), (v === 'careers' ? careers : season).inputs.length)
    setView(v)
    if (got) setW((x) => ({ ...x, [v]: got }))
    const c = numbers(u.get('pay'), 1)
    if (c) setShare(c[0])
    if (u.get('q')) setQ(u.get('q')!.slice(0, 60))
    ready.current = true
  }, [season, careers])
  const set = view === 'careers' ? careers : season
  const weights = w[view]
  const custom = weights.join() !== defaults(set).join() || (view === 'season' && share !== CONTRACT_SHARE)
  useEffect(() => {
    if (!ready.current) return
    const u = new URLSearchParams()
    if (view === 'careers') u.set('view', 'careers')
    if (weights.join() !== defaults(set).join()) u.set('w', weights.join('-'))
    if (view === 'season' && share !== CONTRACT_SHARE) u.set('pay', String(share))
    window.history.replaceState(null, '', window.location.pathname + (u.size ? '?' + u : '') + window.location.hash)
  }, [view, weights, share, set])

  const all = useMemo(() => rate(set.players, weights, view === 'season' ? share : 0), [set, weights, share, view])
  const total = weights.reduce((a, b) => a + b, 0)
  const by: Sort = view === 'careers' ? 'performance' : sort
  const list = useMemo(() => {
    const term = fold(q)
    const value = (r: Result) => (by === 'index' ? r.index : by === 'performance' ? r.score : r.surplus)
    return (all ?? []).filter((r) => value(r) !== null && (!term || fold(r.name).includes(term)) && (!team || r.team === team) && (!pos || r.pos.includes(pos)) && (!tier || r.tier === tier))
      .sort((a, b) => (by === 'overpaid' ? value(a)! - value(b)! : value(b)! - value(a)!) || a.name.localeCompare(b.name))
  }, [all, by, q, team, pos, tier])
  const teams = useMemo(() => [...new Set(set.players.map((p) => p.team))].filter(Boolean).sort(), [set])
  const reset = () => { setQ(''); setTeam(''); setPos(''); setTier(''); setLimit(PAGE) }
  const change = (i: number, v: number) => { setW((x) => ({ ...x, [view]: x[view].map((y, j) => (j === i ? v : y)) })); setLimit(PAGE) }

  return (
    <div className="grid gap-6">
      <div role="group" aria-label="Which players to rate" className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={view === 'season'} onClick={() => { setView('season'); reset() }} className={pill(view === 'season')}>{seasonLabel} value</button>
        <button type="button" aria-pressed={view === 'careers'} onClick={() => { setView('careers'); reset() }} className={pill(view === 'careers')}>Careers, 1977–78 to 2025–26</button>
      </div>

      <details className={panel}>
        <summary className="min-h-11 cursor-pointer py-2 text-lg font-semibold">Change what counts{custom && <span className="ml-2 text-sm font-normal text-[var(--team-accent)]">Custom weights on</span>}</summary>
        <div className="mt-3 flex flex-wrap gap-2">{PRESETS[view].map((p) => {
          const next = p.boost === null ? defaults(set) : set.inputs.map((i) => p.boost![i.key] ?? 10)
          return <button key={p.label} type="button" aria-pressed={next.join() === weights.join()} onClick={() => { setW((x) => ({ ...x, [view]: next })); if (p.boost === null) setShare(CONTRACT_SHARE) }} className={pill(next.join() === weights.join())}>{p.label}</button>
        })}</div>
        <div className="mt-5 grid gap-x-8 gap-y-5 md:grid-cols-2">
          {set.inputs.map((input, i) => (
            <label key={input.key} className="block text-sm"><span className="flex justify-between gap-3"><span className="font-medium">{input.label}</span><span className="tabular-nums">{total ? Math.round((100 * weights[i]) / total) : 0}%</span></span>
              <input type="range" min={0} max={60} step={5} value={Math.min(weights[i], 60)} onChange={(e) => change(i, Number(e.target.value))} aria-label={`${input.label} weight`} aria-valuetext={`${total ? Math.round((100 * weights[i]) / total) : 0} percent of the performance score`} className="mt-1 h-8 w-full accent-[var(--team-accent)]" />
              <span className="block text-xs text-slate-400">{input.how}</span></label>
          ))}
        </div>
        {view === 'season' && <label className="mt-6 block border-t border-white/15 pt-5 text-sm"><span className="flex justify-between gap-3"><span className="font-medium">How much pay counts in the Value Index</span><span className="tabular-nums">{share}%</span></span>
          <input type="range" min={0} max={100} step={5} value={share} onChange={(e) => setShare(Number(e.target.value))} aria-label="How much pay counts" className="mt-1 h-8 w-full accent-[var(--team-accent)]" />
          <span className="block text-xs text-slate-400">The rest is performance. At 0%, salary is ignored.</span></label>}
      </details>

      {!all ? <p role="alert" className={panel}>Every weight is zero, so there is nothing to rank. Raise at least one, or choose ABO default.</p> : <>
        {view === 'season' && <PayChart rows={all} picked={list.length === 1 ? list[0].id : null} />}
        <section aria-labelledby="rank-h">
          <h2 id="rank-h" className="text-xl font-semibold md:text-2xl">{view === 'careers' ? 'Career performance ranking' : by === 'index' ? 'Value Index ranking' : by === 'performance' ? 'Performance ranking' : by === 'surplus' ? 'Most production for the pay' : 'Paid furthest above the line'}</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-5">
            {view === 'season' && <label className="col-span-2 text-sm md:col-span-1">Rank by<select value={sort} onChange={(e) => { setSort(e.target.value as Sort); setLimit(PAGE) }} className={field}><option value="index">Value Index</option><option value="performance">Performance only</option><option value="surplus">Best contracts</option><option value="overpaid">Paid above the line</option></select></label>}
            <label className="col-span-2 text-sm md:col-span-1">Find a player<input type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE) }} className={field} /></label>
            <label className="text-sm">{view === 'careers' ? 'Last team' : 'Team'}<select value={team} onChange={(e) => { setTeam(e.target.value); setLimit(PAGE) }} className={field}><option value="">All</option>{teams.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label className="text-sm">Position<select value={pos} onChange={(e) => { setPos(e.target.value); setLimit(PAGE) }} className={field}><option value="">All</option><option value="G">Guard</option><option value="F">Forward</option><option value="C">Center</option></select></label>
            <label className="text-sm">Tier<select value={tier} onChange={(e) => { setTier(e.target.value); setLimit(PAGE) }} className={field}><option value="">All</option>{TIERS.map(([t]) => <option key={t}>{t}</option>)}</select></label>
          </div>
          <p role="status" className="mt-3 text-sm text-slate-300">{list.length.toLocaleString('en-US')} {list.length === 1 ? 'player' : 'players'}{by !== 'performance' ? ' with a listed salary' : ''}</p>
          {list.length === 0 ? <p className="mt-3 rounded-2xl border border-white/15 p-6 text-slate-300">No rated player matches. He may not have played enough yet, or his salary may not be listed. <button type="button" onClick={reset} className="underline underline-offset-4">Clear filters</button></p> : (
            <ol className="mt-3 divide-y divide-white/10 rounded-2xl border border-white/15 bg-slate-950/80">{list.slice(0, limit).map((r, i) => <Row key={r.id} r={r} place={by === 'performance' ? r.rank : by === 'index' ? r.indexRank! : i + 1} by={by} inputs={set.inputs} career={view === 'careers'} />)}</ol>
          )}
          {limit < list.length && <button type="button" onClick={() => setLimit(limit + PAGE)} className="mt-4 min-h-11 rounded-full border border-white/20 px-5 text-sm hover:border-white/50">Show {Math.min(PAGE, list.length - limit)} more</button>}
        </section>
      </>}
    </div>
  )
}

function Row({ r, place, by, inputs, career }: { r: Result; place: number; by: Sort; inputs: Input[]; career: boolean }) {
  const main = by === 'index' ? r.index!.toFixed(1) : by === 'performance' ? r.performance.toFixed(1) : money(r.surplus!)
  return (
    <li><details className="group">
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 px-3 py-2 hover:bg-white/5 md:px-5 [&::-webkit-details-marker]:hidden">
        <span className="w-8 shrink-0 text-right text-sm tabular-nums text-slate-300">{place}</span>
        <PlayerHeadshot id={`nba-${r.id}`} name={r.name} team={franchiseAbbr(r.team) ?? undefined} size={40} />
        <span className="min-w-0 flex-1"><span className="block font-medium leading-tight">{r.name}</span><span className="block text-xs text-slate-400">{[r.team, r.tier, r.salary !== null ? money(r.salary) : career ? '' : 'Salary not listed'].filter(Boolean).join(' · ')}</span></span>
        <span className="shrink-0 text-right"><span className="block text-lg font-semibold tabular-nums">{main}</span>{(by === 'surplus' || by === 'overpaid') && <span className="block text-xs text-slate-400">{r.surplus! > 0 ? 'under line' : 'over line'}</span>}</span>
        <span aria-hidden="true" className="shrink-0 text-slate-400 transition-transform group-open:rotate-90 motion-reduce:transition-none">›</span>
      </summary>
      <div className="px-4 pb-5 pt-1 md:pl-[6.5rem] md:pr-8">
        <p className="text-sm text-slate-300">{r.note}</p>
        {!career && <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">{([['Performance', r.performance.toFixed(1)], ['Contract value', r.contract === null ? 'Not rated' : r.contract.toFixed(1)], ['Original Salary', r.salary === null ? 'Not listed' : money(r.salary)], ['Salary Now', r.salary === null ? 'Not listed' : money(r.salary)], ['Pay line', r.expected === null ? 'Not rated' : money(r.expected)], ['Against the line', r.surplus === null ? 'Not rated' : gap(r.surplus)]] as const).map(([k, v]) => <div key={k}><dt className="text-xs text-slate-400">{k}</dt><dd className="mt-0.5 font-medium tabular-nums">{v}</dd></div>)}</dl>}
        <h3 className="mt-4 text-xs text-slate-400">Better than this share of rated players</h3>
        <ul className="mt-2 grid gap-2">{inputs.map((x, i) => <li key={x.key} className="grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-3 text-sm"><span>{x.label}</span><span aria-hidden="true" className="h-2 rounded-full bg-white/10"><span className="block h-2 rounded-full bg-[var(--team-accent)]" style={{ width: `${Math.max(1, r.pct[i])}%` }} /></span><span className="text-right tabular-nums">{Math.round(r.pct[i])}%</span></li>)}</ul>
        <a href={`/player/${r.id}`} className="mt-4 inline-flex min-h-11 items-center text-sm underline underline-offset-4">Open {r.name}’s profile</a>
      </div>
    </details></li>
  )
}

const H = 340, L = 46, B = 44, T = 14, RIGHT = 12
function PayChart({ rows, picked }: { rows: Result[]; picked: string | null }) {
  const paid = useMemo(() => rows.filter((r) => r.salary !== null).sort((a, b) => a.score - b.score), [rows])
  const [near, setNear] = useState<string | null>(null)
  // Drawn at the width it is shown, so labels stay readable on a phone.
  const frame = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(720)
  useEffect(() => {
    const el = frame.current
    if (!el) return
    const seen = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))))
    seen.observe(el)
    return () => seen.disconnect()
  }, [])
  const top = Math.ceil(Math.max(...paid.map((r) => r.salary!)) / 1e7) * 1e7
  const x = (v: number) => L + (v / 100) * (W - L - RIGHT), y = (v: number) => H - B - (v / top) * (H - B - T)
  const line = paid.map((r, i) => `${i ? 'L' : 'M'}${x(r.performance).toFixed(1)},${y(r.expected!).toFixed(1)}`).join('')
  const show = paid.find((r) => r.id === (near ?? picked)) ?? null
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * W, py = ((e.clientY - box.top) / box.height) * H
    let best: Result | null = null, d = 45 ** 2
    for (const r of paid) { const k = (x(r.performance) - px) ** 2 + (y(r.salary!) - py) ** 2; if (k < d) { d = k; best = r } }
    setNear(best?.id ?? null)
  }
  return (
    <section className={panel} aria-labelledby="pay-h">
      <h2 id="pay-h" className="text-xl font-semibold md:text-2xl">Performance against pay</h2>
      <p className="mt-1 text-sm text-slate-300">Each dot is a player. Below the line, he costs less than players who perform as well. Touch or point at a dot to see who it is.</p>
      <p className="mt-3 min-h-10 text-sm" aria-hidden="true">{show ? <><strong>{show.name}</strong> <span className="text-slate-300">{show.team}, performance {show.performance.toFixed(1)}, paid {money(show.salary!)}. {gap(show.surplus!)}.</span></> : <span className="text-slate-400">No player selected</span>}</p>
      <div ref={frame}><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Scatter chart of ${paid.length} players by performance and salary. The ranking below lists the same figures.`} onPointerMove={move} onPointerDown={move} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setNear(null) }} className="mt-1 h-auto w-full touch-pan-y select-none">
        <rect x={0} y={0} width={W} height={H} fill="transparent" />
        {Array.from({ length: top / 1e7 + 1 }, (_, i) => i * 1e7).map((v) => <g key={v}><line x1={L} x2={W - RIGHT} y1={y(v)} y2={y(v)} stroke="white" strokeOpacity={v ? 0.08 : 0.3} /><text x={L - 8} y={y(v) + 5} textAnchor="end" fontSize="12" fill="#94a3b8">${v / 1e6}M</text></g>)}
        {[0, 25, 50, 75, 100].map((v) => <text key={v} x={x(v)} y={H - B + 20} textAnchor="middle" fontSize="12" fill="#94a3b8">{v}</text>)}
        <text x={(L + W) / 2} y={H - 4} textAnchor="middle" fontSize="12" fill="#cbd5e1">Performance percentile</text>
        {paid.map((r) => <circle key={r.id} cx={x(r.performance)} cy={y(r.salary!)} r={W < 500 ? 3.5 : 4.5} fill="#94a3b8" fillOpacity="0.75" stroke="#020617" strokeWidth="1.5" />)}
        <path d={line} fill="none" stroke="var(--team-accent)" strokeWidth="2.5" strokeLinejoin="round" />
        {show && <circle cx={x(show.performance)} cy={y(show.salary!)} r="8" fill="white" stroke="#020617" strokeWidth="2" />}
      </svg></div>
      <p className="mt-2 flex items-center gap-2 text-xs text-slate-400"><span aria-hidden="true" className="inline-block h-0.5 w-6 bg-[var(--team-accent)]" />Pay line: the salary at the same rank among rated players this season</p>
    </section>
  )
}
