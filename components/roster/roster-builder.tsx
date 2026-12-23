'use client'
import { Check, Plus, Star, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { DataBadge } from '@/components/data-badge'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { Tabs, field, mil, panel } from '@/components/salary/parts'
import { luxuryTax } from '@/lib/luxury-tax'
import { fold } from '@/lib/players/search.mjs'
import type { RealTeam } from '@/lib/roster/data'
import { MAX_ROSTER, MIN_ROSTER, impact, project, replay, sign, trade, type GM, type Lines, type Move, type Pick } from '@/lib/roster/model'

type Mode = 'cap' | 'gm'
type Saved = { mode: Mode; budget: string; ids: string[]; starters: string[]; team: string; moves: Move[]; gmStarters: string[] }
const EMPTY: Saved = { mode: 'cap', budget: 'cap', ids: [], starters: [], team: 'NYK', moves: [], gmStarters: [] }
const KEY = 'abo-roster-v1'
type Props = { pool: Pick[]; real: RealTeam[]; lines: Lines; bracket: number; names: Record<string, string>; season: string; statsAsOf: string }
const btn = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-white/20 px-4 text-sm hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40'

export function RosterBuilder({ pool, real, lines, bracket, names, season, statsAsOf }: Props) {
  const [s, setS] = useState<Saved>(EMPTY)
  const loaded = useRef(false)
  const byId = useMemo(() => new Map(pool.map((p) => [p.id, p])), [pool])
  useEffect(() => {
    try {
      const j = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as Saved | null
      if (j && Array.isArray(j.ids) && Array.isArray(j.moves) && real.some((t) => t.team === j.team)) setS({ ...EMPTY, ...j, ids: j.ids.filter((id) => byId.has(id)) })
    } catch { /* nothing saved, or storage is off */ }
    loaded.current = true
  }, [byId, real])
  const put = (next: Partial<Saved>) => setS((old) => { const v = { ...old, ...next }; try { window.localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* storage is off */ } return v })
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <Tabs tabs={[['cap', 'Salary Cap Challenge'], ['gm', 'Realistic GM mode']] as [Mode, string][]} value={s.mode} onChange={(mode) => put({ mode })} label="Game mode" />
      {s.mode === 'cap' ? <CapGame {...{ s, put, pool, byId, real, lines, names }} /> : <GmGame {...{ s, put, pool, byId, real, lines, bracket, names }} />}
      <p className="text-xs text-slate-400"><DataBadge label="Estimated" /> Wins are ABO’s projection for a full season with everyone healthy. {season} salaries, already in today’s dollars, so Original Salary and Salary Now are the same amount. Statistics through {statsAsOf}. Your roster is saved on this device only. <a className="underline" href="/methodology#roster">How it works</a>.</p>
    </div>
  )
}
type GameProps = { s: Saved; put: (v: Partial<Saved>) => void; pool: Pick[]; byId: Map<string, Pick>; real: RealTeam[]; lines: Lines; names: Record<string, string> }

function CapGame({ s, put, pool, byId, real, lines }: GameProps) {
  const budgets: Record<string, [string, number]> = { hard: ['Hard: $50M', 50e6], bargain: ['Bargain: $100M', 100e6], cap: [`Salary cap: ${mil(lines.cap)}`, lines.cap], tax: [`Tax line: ${mil(lines.tax)}`, lines.tax], apron2: [`Second apron: ${mil(lines.apron2)}`, lines.apron2] }
  const budget = (budgets[s.budget] ?? budgets.cap)[1]
  const roster = s.ids.map((id) => byId.get(id)!), pay = roster.reduce((t, p) => t + p.salary, 0), left = budget - pay
  const drop = (id: string) => put({ ids: s.ids.filter((x) => x !== id), starters: s.starters.filter((x) => x !== id) })
  return <>
    <section className={panel} aria-labelledby="rb-h"><h2 id="rb-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Your team</h2>
      <p className="mt-1 text-sm text-slate-300">A simple game: pick up to {MAX_ROSTER} players without going over the budget. No other NBA rules apply.</p>
      <label className="mt-3 block max-w-sm text-sm">Budget<select value={s.budget} onChange={(e) => put({ budget: e.target.value })} className={field}>{Object.entries(budgets).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <Bar pay={pay} budget={budget} />
      <p role="status" className={`mt-2 text-sm ${left < 0 ? 'font-semibold text-rose-300' : 'text-slate-300'}`}>{left < 0 ? `${mil(-left)} over budget. Remove someone.` : `${mil(left)} left. ${roster.length} of ${MAX_ROSTER} players.`}</p>
      <Score roster={roster} starters={s.starters} payroll={pay} real={real} blocked={left < 0} />
      <Squad roster={roster} starters={s.starters} setStarters={(starters) => put({ starters })} action={(p) => <button type="button" onClick={() => drop(p.id)} aria-label={`Remove ${p.name}`} className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-white/10"><X aria-hidden="true" className="size-4" /></button>} />
      {roster.length > 0 && <button type="button" onClick={() => put({ ids: [], starters: [] })} className={`${btn} mt-4`}>Reset team</button>}
    </section>
    <Finder pool={pool} taken={s.ids} title="Add players" note="" action={(p) => <button type="button" disabled={p.salary > left || roster.length >= MAX_ROSTER} onClick={() => put({ ids: [...s.ids, p.id], starters: s.starters.length < 5 ? [...s.starters, p.id] : s.starters })} aria-label={`Add ${p.name}`} className={`${btn} px-3`}><Plus aria-hidden="true" className="size-4" />Add</button>} limit={left} />
  </>
}

function GmGame({ s, put, pool, byId, real, lines, bracket, names }: GameProps & { bracket: number }) {
  const team = real.find((t) => t.team === s.team)!
  const pay = (id: string) => byId.get(id)?.salary ?? 0
  const start: GM = useMemo(() => ({ payroll: team.payroll, ids: team.ids, dead: [], hardCap: null, usedException: false }), [team])
  const { gm, done } = replay(start, s.moves, lines, pay)
  const roster = gm.ids.map((id) => byId.get(id)!)
  const [partner, setPartner] = useState('BOS'), [out, setOut] = useState<string[]>([]), [inn, setInn] = useState<string[]>([])
  const other = real.find((t) => t.team === partner)!
  const theirs = other.ids.filter((id) => !gm.ids.includes(id)).map((id) => byId.get(id)!).sort((a, b) => b.salary - a.salary)
  const clean = (l: string[], from: string[]) => l.filter((id) => from.includes(id))
  const send = clean(out, gm.ids), get = clean(inn, theirs.map((p) => p.id))
  const verdict = trade(gm, lines, pay, send, get)
  const tax = (n: number) => luxuryTax(n, { taxLevel: lines.tax, bracket, repeater: team.repeater })
  const act = (m: Move) => { put({ moves: [...done, m] }); setOut([]); setInn([]) }
  const teamPick = (value: string, set: (t: string) => void, skip: string) => <select value={value} onChange={(e) => set(e.target.value)} className={field}>{Object.entries(names).filter(([a]) => a !== skip).sort((a, b) => a[1].localeCompare(b[1])).map(([a, n]) => <option key={a} value={a}>{n}</option>)}</select>
  const flip = (l: string[], id: string) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id])
  const say = (m: Move) => m.kind === 'trade' ? `Traded ${m.out.map((id) => byId.get(id)!.name).join(', ')} for ${m.in.map((id) => byId.get(id)!.name).join(', ')}` : m.kind === 'sign' ? `Signed ${byId.get(m.id)!.name}` : `Waived ${byId.get(m.id)!.name}`
  const status = gm.payroll > lines.apron2 ? 'Over the second apron' : gm.payroll > lines.apron1 ? 'Over the first apron' : gm.payroll > lines.tax ? 'Over the tax line' : gm.payroll > lines.cap ? 'Over the cap' : 'Under the cap'
  const gapTo = (n: number) => (n >= gm.payroll ? `${mil(n - gm.payroll)} below` : `${mil(gm.payroll - n)} above`)
  return <>
    <section className={panel} aria-labelledby="gm-h"><h2 id="gm-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Run a real team</h2>
      <p className="mt-1 text-sm text-slate-300">Start from a real roster and payroll. Every move is checked against the main rules in the league’s agreement with its players.</p>
      <label className="mt-3 block max-w-sm text-sm">Your team{teamPick(s.team, (t) => { put({ team: t, moves: [], gmStarters: [] }); setOut([]); setInn([]); if (t === partner) setPartner(t === 'BOS' ? 'LAL' : 'BOS') }, '')}</label>
      <div className="mt-4 flex items-center gap-3"><TeamLogo team={s.team} size={44} /><div><p className="text-2xl font-bold tabular-nums">{mil(gm.payroll)}</p><p className="text-sm text-slate-300">{status}</p></div></div>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm md:grid-cols-5">{([['Cap', gapTo(lines.cap)], ['Tax line', gapTo(lines.tax)], ['First apron', gapTo(lines.apron1)], ['Second apron', gapTo(lines.apron2)], ['Projected luxury tax', mil(tax(gm.payroll)).replace('$0K', '$0')]] as const).map(([k, v]) => <div key={k}><dt className="text-xs text-slate-400">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}</dl>
      {gm.hardCap !== null && <p className="mt-3 text-sm text-amber-200">Hard-capped at {mil(gm.hardCap)}. No move can take you past it.</p>}
      {gm.ids.length < MIN_ROSTER && <p className="mt-3 text-sm text-amber-200">You have {gm.ids.length} players. Teams must carry at least {MIN_ROSTER}, so add {MIN_ROSTER - gm.ids.length}.</p>}
      {gm.ids.length > MAX_ROSTER && <p className="mt-3 text-sm text-slate-400">This team’s salary list has {gm.ids.length} names, more than the usual {MAX_ROSTER}, so you cannot sign anyone until it shrinks.</p>}
      <Score roster={roster} starters={s.gmStarters} payroll={gm.payroll} real={real} from={team} />
      {done.length > 0 && <div className="mt-5"><h3 className="font-semibold">Your moves</h3><ol className="mt-1 divide-y divide-white/10 text-sm">{done.map((m, i) => <li key={i} className="py-2">{i + 1}. {say(m)}</li>)}</ol><div className="mt-2 flex flex-wrap gap-2"><button type="button" className={btn} onClick={() => put({ moves: done.slice(0, -1) })}>Undo last</button><button type="button" className={btn} onClick={() => put({ moves: [], gmStarters: [] })}>Reset to real roster</button></div></div>}
      <Squad roster={roster} starters={s.gmStarters} setStarters={(gmStarters) => put({ gmStarters })} action={(p) => <button type="button" onClick={() => act({ kind: 'waive', id: p.id })} className="min-h-11 shrink-0 rounded-lg px-2 text-xs text-slate-300 underline underline-offset-4 hover:text-white" aria-label={`Waive ${p.name}`}>Waive</button>} />
      {gm.dead.length > 0 && <p className="mt-2 text-sm text-slate-400">Still paying: {gm.dead.map((id) => `${byId.get(id)!.name} (${mil(pay(id))})`).join(', ')}.</p>}
    </section>
    <section className={panel} aria-labelledby="tr-h"><h2 id="tr-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Make a trade</h2>
      <label className="mt-3 block max-w-sm text-sm">Trade with{teamPick(partner, (t) => { setPartner(t); setInn([]) }, s.team)}</label>
      <div className="mt-4 grid gap-5 md:grid-cols-2">{([['You send', [...roster].sort((a, b) => b.salary - a.salary), send, setOut], ['You get', theirs, get, setInn]] as const).map(([title, l, on, set]) => (
        <fieldset key={title} className="min-w-0"><legend className="font-semibold">{title} <span className="font-normal tabular-nums text-slate-400">{on.length ? mil(on.reduce((t, id) => t + pay(id), 0)) : ''}</span></legend>
          <ul className="mt-1 max-h-80 divide-y divide-white/5 overflow-y-auto rounded-lg border border-white/10">{l.map((p) => <li key={p.id}><label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 text-sm hover:bg-white/5"><input type="checkbox" checked={on.includes(p.id)} onChange={() => set((x) => flip(x, p.id))} className="size-5 accent-[var(--team-accent)]" /><span className="min-w-0 flex-1">{p.name}</span><span className="tabular-nums text-slate-300">{mil(p.salary)}</span></label></li>)}</ul></fieldset>
      ))}</div>
      <p role="status" className={`mt-4 text-sm ${!send.length || !get.length ? 'text-slate-400' : verdict.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{verdict.text}{verdict.ok && ` ${tradeNote(verdict.next, roster, byId, s.gmStarters)}`}</p>
      <button type="button" disabled={!verdict.ok} onClick={() => act({ kind: 'trade', out: send, in: get })} className={`${btn} mt-3 border-[var(--team-accent)] font-semibold`}><Check aria-hidden="true" className="size-4" />Make this trade</button>
      <p className="mt-2 text-xs text-slate-400">Only your side is checked. The other team might not be allowed to, or want to.</p>
    </section>
    <Finder pool={pool} taken={gm.ids} title="Sign a player" note="Pretend he is a free agent who will take his current salary. The rules decide whether you can pay it." action={(p) => { const v = sign(gm, lines, pay, p.id); return <button type="button" disabled={!v.ok} onClick={() => act({ kind: 'sign', id: p.id, way: v.way! })} aria-label={`Sign ${p.name}`} className={`${btn} px-3`}>Sign</button> }} why={(p) => sign(gm, lines, pay, p.id)} />
  </>
}
const tradeNote = (next: GM, roster: Pick[], byId: Map<string, Pick>, starters: string[]) => { const d = Math.round(project(next.ids.map((id) => byId.get(id)!), starters.filter((id) => next.ids.includes(id))).wins) - Math.round(project(roster, starters).wins); return d === 0 ? 'About the same number of wins.' : `About ${Math.abs(d)} ${Math.abs(d) === 1 ? 'win' : 'wins'} ${d > 0 ? 'better' : 'worse'}.` }

function Bar({ pay, budget }: { pay: number; budget: number }) {
  return <div className="mt-4"><div className="flex justify-between text-sm"><span className="font-semibold tabular-nums">{mil(pay).replace('$0K', '$0')}</span><span className="tabular-nums text-slate-400">{mil(budget)}</span></div><div className="mt-1 h-3 overflow-hidden rounded-full bg-white/10" aria-hidden="true"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, (pay / budget) * 100)}%`, background: pay > budget ? '#fb7185' : '#3987e5' }} /></div></div>
}
function Score({ roster, starters, payroll, real, from, blocked }: { roster: Pick[]; starters: string[]; payroll: number; real: RealTeam[]; from?: RealTeam; blocked?: boolean }) {
  if (roster.length < 5) return <p className="mt-4 rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-slate-300">Add {5 - roster.length} more to see how many games this team would win.</p>
  const p = project(roster, starters), wins = Math.round(p.wins), rivals = from ? real.filter((t) => t.team !== from.team) : real
  const place = rivals.filter((t) => t.wins > p.wins).length + 1, perWin = payroll / p.wins, cheaper = rivals.filter((t) => t.payroll / t.wins < perWin).length + 1, of = rivals.length + 1
  const near = [...rivals].sort((a, b) => Math.abs(a.wins - p.wins) - Math.abs(b.wins - p.wins))[0]
  return <div className="mt-5 rounded-xl border border-white/15 bg-white/5 p-4">
    <div className="flex flex-wrap items-end gap-x-8 gap-y-3"><div><p className="text-4xl font-bold tabular-nums md:text-5xl">{wins}-{82 - wins}</p><p className="text-xs text-slate-400">projected, {wins >= 78 ? 'the most this model gives' : `likely ${Math.round(p.low)} to ${Math.round(p.high)} wins`}</p></div>
      <dl className="grid w-full grid-cols-3 gap-3 text-sm md:w-auto md:flex-1">{([['Would rank', `${place} of ${of}`], ['Payroll per win', mil(perWin)], ['Value rank', `${cheaper} of ${of}`]] as const).map(([k, v]) => <div key={k}><dt className="text-xs text-slate-400">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}</dl></div>
    <p className="mt-3 text-sm text-slate-300">{from ? `The real ${from.team} roster projects to ${Math.round(from.wins)} wins on the same formula. ` : ''}Closest real team: {near.team}, {Math.round(near.wins)} wins for {mil(near.payroll)}.{blocked ? ' This does not count until you are under budget.' : ''}</p>
    {p.filled > 1 && <p className="mt-1 text-sm text-amber-200">Too few players: {Math.round(p.filled)} of 240 minutes a game go to replacement-level fill-ins.</p>}
  </div>
}
function Squad({ roster, starters, setStarters, action }: { roster: Pick[]; starters: string[]; setStarters: (s: string[]) => void; action: (p: Pick) => React.ReactNode }) {
  if (!roster.length) return null
  const on = starters.filter((id) => roster.some((p) => p.id === id)), mins = project(roster, on).mins
  const list = roster.map((p, i) => ({ p, m: mins[i] })).sort((a, b) => Number(on.includes(b.p.id)) - Number(on.includes(a.p.id)) || b.m - a.m)
  return <div className="mt-5"><h3 className="font-semibold">Roster</h3><p className="text-xs text-slate-400">Tap a star to choose your five starters. {on.length} of 5 chosen.</p>
    <ul className="mt-1 divide-y divide-white/10">{list.map(({ p, m }) => { const is = on.includes(p.id); return <li key={p.id} className="flex items-center gap-2 py-1.5">
      <button type="button" aria-pressed={is} disabled={!is && on.length >= 5} onClick={() => setStarters(is ? on.filter((x) => x !== p.id) : [...on, p.id])} aria-label={`Start ${p.name}`} className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-white/10 disabled:opacity-30"><Star aria-hidden="true" className={`size-4 ${is ? 'fill-[var(--team-accent)] text-[var(--team-accent)]' : 'text-slate-400'}`} /></button>
      <PlayerHeadshot id={p.id} nbaId={p.nba ? Number(p.nba) : undefined} name={p.name} team={p.team} size={36} /><span className="min-w-0 flex-1"><span className="block text-sm font-medium leading-tight">{p.name}</span><span className="block text-xs text-slate-400">{[p.pos, `${Math.round(m)} min`, p.injury ? p.injury.toLowerCase() : ''].filter(Boolean).join(' · ')}</span></span><span className="shrink-0 text-sm tabular-nums">{mil(p.salary)}</span>{action(p)}</li> })}</ul></div>
}
function Finder({ pool, taken, title, note, action, limit, why }: { pool: Pick[]; taken: string[]; title: string; note: string; action: (p: Pick) => React.ReactNode; limit?: number; why?: (p: Pick) => { ok: boolean; text: string } }) {
  const [q, setQ] = useState(''), [pos, setPos] = useState(''), [sort, setSort] = useState('impact'), [fits, setFits] = useState(true), [n, setN] = useState(15)
  useEffect(() => setN(15), [q, pos, sort, fits])
  const list = useMemo(() => {
    const t = fold(q.trim()), has = new Set(taken)
    const get = (p: Pick) => (sort === 'impact' ? impact(p) * (p.games ? 1 : 0) - (p.games ? 0 : 9) : sort === 'cheap' ? -p.salary : sort === 'paid' ? p.salary : ((impact(p) + 2) * Math.min(p.mpg, 36)) / Math.sqrt(p.salary))
    return pool.filter((p) => !has.has(p.id) && (!t || fold(p.name).includes(t)) && (!pos || p.pos.includes(pos)) && (!fits || (why ? why(p).ok : p.salary <= (limit ?? Infinity)))).sort((a, b) => get(b) - get(a))
  }, [pool, taken, q, pos, sort, fits, limit, why])
  return <section className={panel} aria-label={title}><h2 className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>{title}</h2>{note && <p className="mt-1 text-sm text-slate-300">{note}</p>}
    <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3"><label className="col-span-2 text-sm md:col-span-1">Find a player<input type="search" value={q} onChange={(e) => setQ(e.target.value)} className={field} /></label>
      <label className="text-sm">Position<select value={pos} onChange={(e) => setPos(e.target.value)} className={field}><option value="">All</option><option value="G">Guard</option><option value="F">Forward</option><option value="C">Center</option></select></label>
      <label className="text-sm">Order<select value={sort} onChange={(e) => setSort(e.target.value)} className={field}><option value="impact">Best players</option><option value="value">Best value</option><option value="paid">Highest paid</option><option value="cheap">Cheapest</option></select></label></div>
    <label className="mt-2 flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={fits} onChange={(e) => setFits(e.target.checked)} className="size-5 accent-[var(--team-accent)]" />Only players I can afford</label>
    <p role="status" className="text-sm text-slate-400">{list.length} {list.length === 1 ? 'player' : 'players'}</p>
    <ul className="mt-1 divide-y divide-white/10">{list.slice(0, n).map((p) => { const v = why?.(p); return <li key={p.id} className="flex items-center gap-3 py-2"><PlayerHeadshot id={p.id} nbaId={p.nba ? Number(p.nba) : undefined} name={p.name} team={p.team} size={40} /><span className="min-w-0 flex-1"><span className="block text-sm font-medium leading-tight">{p.name} <span className="font-normal text-slate-400">{p.team} · {p.pos}</span></span><span className="block text-xs text-slate-400">{p.line || 'No games this season'}</span>{p.injury && <span className="block text-xs text-amber-200">{p.injury}</span>}{v && !v.ok && <span className="block text-xs text-rose-300">{v.text}</span>}</span><span className="shrink-0 text-sm tabular-nums">{mil(p.salary)}</span>{action(p)}</li> })}</ul>
    {!list.length && <p className="mt-2 text-sm text-slate-300">Nobody fits. Free up money, or untick “Only players I can afford”.</p>}
    {list.length > n && <button type="button" onClick={() => setN((x) => x + 30)} className={`${btn} mt-3`}>Show more</button>}</section>
}
