'use client'

import { useMemo, useState } from 'react'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { Deal, verdictText } from '@/components/trades/deal'
import { LINE, PANEL, mil } from '@/components/trades/parts'
import { evaluate, statusOf, type Asset, type Club, type Leg, type Lines } from '@/lib/trades/engine'

const YEARS = [2027, 2028, 2029, 2030, 2031, 2032, 2033], select = 'h-11 w-full min-w-0 rounded border border-white/25 bg-slate-950 px-2 text-lg'
type Picks = Record<string, string> // "BOS|2027|1" → team that gets it
/** Known without a list of who owns what: a team may not leave itself without a first-round pick two years in a row. */
const stepien = (team: string, picks: Picks) => { const y = Object.keys(picks).filter((k) => k.startsWith(team + '|') && k.endsWith('|1')).map((k) => Number(k.split('|')[1])).sort(); return y.some((v, i) => i > 0 && v - y[i - 1] === 1) }
export function Simulator({ assets, clubs, lines, nets, today, deadline, names, start }: { assets: Asset[]; clubs: Club[]; lines: Lines; nets: number[]; today: string; deadline: string; names: Record<string, string>; start: string | null }) {
  const by = useMemo(() => new Map(assets.map((a) => [a.id, a])), [assets]), cs = useMemo(() => new Map(clubs.map((c) => [c.team, c])), [clubs]), get = (id: string) => by.get(id)!, first = start ? get(start).team : 'DEN'
  const [teams, setTeams] = useState<string[]>([first, first === 'GSW' ? 'ATL' : 'GSW']), [moves, setMoves] = useState<Record<string, string>>(start ? { [start]: first === 'GSW' ? 'ATL' : 'GSW' } : {}), [picks, setPicks] = useState<Picks>({})
  const rank = (n: number) => Math.min(nets.length, 1 + nets.filter((x) => x > n + 1e-9).length), all = Object.keys(names).filter((t) => cs.has(t)).sort((a, b) => names[a].localeCompare(names[b])), next = (t: string) => teams.find((x) => x !== t)!
  const reset = (l: string[]) => { setTeams(l); setMoves((m) => Object.fromEntries(Object.entries(m).filter(([id, to]) => l.includes(get(id).team) && l.includes(to) && get(id).team !== to))); setPicks((p) => Object.fromEntries(Object.entries(p).filter(([k, to]) => l.includes(k.split('|')[0]) && l.includes(to) && k.split('|')[0] !== to))) }
  const swap = (i: number, t: string) => { const j = teams.indexOf(t), l = [...teams]; if (j >= 0) l[j] = l[i]; l[i] = t; reset(l) }
  const toggle = (id: string) => setMoves((m) => { const n = { ...m }; if (n[id]) delete n[id]; else n[id] = next(get(id).team); return n })
  const legs: Leg[] = teams.map((t) => ({ team: t, out: Object.keys(moves).filter((id) => get(id).team === t), in: Object.keys(moves).filter((id) => moves[id] === t) })), busy = legs.filter((l) => l.in.length || l.out.length)
  const result = busy.length ? evaluate(busy, cs, get, lines, today, deadline, rank) : null, pickList = Object.entries(picks), bad = teams.filter((t) => stepien(t, picks)), empty = teams.filter((t) => !busy.some((l) => l.team === t) && !pickList.some(([k, to]) => to === t || k.startsWith(t + '|')))
  const dest = (from: string, to: string, set: (v: string) => void, label: string) => teams.length > 2 && <select aria-label={label} value={to} onChange={(e) => set(e.target.value)} className="h-9 rounded border border-white/25 bg-slate-950 px-1 text-base">{teams.filter((x) => x !== from).map((x) => <option key={x} value={x}>to {x}</option>)}</select>
  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-2.5">{teams.length < 4 && <button type="button" onClick={() => reset([...teams, all.find((t) => !teams.includes(t))!])} className="min-h-11 rounded border border-white/35 px-4 text-sm font-semibold hover:border-white">Add a team</button>}{teams.length > 2 && <button type="button" onClick={() => reset(teams.slice(0, -1))} className="min-h-11 rounded border border-white/35 px-4 text-sm font-semibold hover:border-white">Remove {names[teams.at(-1)!]}</button>}<button type="button" onClick={() => { setMoves({}); setPicks({}) }} className="min-h-11 px-3 text-sm underline underline-offset-4">Clear the trade</button></div>
      <div className={`mt-4 grid items-start gap-4 md:grid-cols-2 ${teams.length > 2 ? 'xl:grid-cols-3' : ''}`}>{teams.map((t, i) => { const c = cs.get(t)!; return (
        <section key={i} aria-label={`Team ${i + 1}`} data-team={t} className={PANEL}>
          <div className={`flex items-center gap-2.5 border-b px-3 py-2.5 ${LINE}`}><TeamLogo team={t} size={36} /><select aria-label={`Team ${i + 1}`} value={t} onChange={(e) => swap(i, e.target.value)} className={select}>{all.map((x) => <option key={x} value={x}>{names[x]}</option>)}</select></div>
          <p className="px-3 py-1.5 text-base text-slate-400">{c.w}–{c.l}. Payroll {mil(c.payroll)}. {statusOf(c.payroll, lines)}.</p>
          <ul className={`max-h-80 overflow-y-auto border-t ${LINE}`} tabIndex={0} aria-label={`${names[t]} players`}>{[...c.ids].sort((a, b) => get(b).salary - get(a).salary).map((id) => { const p = get(id), on = !!moves[id]; return <li key={id} className={`flex items-center border-t first:border-t-0 ${LINE} ${on ? 'bg-[color-mix(in_srgb,var(--team-accent)_20%,transparent)]' : ''}`}><button type="button" aria-pressed={on} onClick={() => toggle(id)} className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 px-3 py-1 text-left hover:bg-white/[0.06]"><PlayerHeadshot id={`nba-${p.nba}`} nbaId={Number(p.nba)} name={p.name} team={t} size={34} /><span className="min-w-0 flex-1 text-lg font-semibold leading-tight">{p.name}<span className="block truncate text-sm font-medium text-slate-400">{[p.pos, p.line].filter(Boolean).join(', ') || 'No games this season'}{p.blocked ? '. Cannot be traded now' : ''}</span></span><span className="shrink-0 text-lg tabular-nums">{mil(p.salary)}</span></button>{on && dest(t, moves[id], (v) => setMoves((m) => ({ ...m, [id]: v })), `Where ${p.name} goes`)}</li> })}</ul>
          <details className={`border-t ${LINE}`}><summary className="flex min-h-11 cursor-pointer items-center px-3 text-lg font-semibold">Add draft picks</summary><div className="grid grid-cols-2 gap-1.5 px-3 pb-3">{YEARS.flatMap((y) => [1, 2].map((r) => { const k = `${t}|${y}|${r}`, on = !!picks[k]; return <button key={k} type="button" aria-pressed={on} onClick={() => setPicks((p) => { const n = { ...p }; if (n[k]) delete n[k]; else n[k] = next(t); return n })} className={`min-h-10 rounded border px-2 text-base ${on ? 'border-[var(--team-accent)] bg-[var(--team-accent)] font-semibold text-slate-950' : 'border-white/25'}`}>{y} {r === 1 ? 'first' : 'second'}</button> }))}</div></details>
        </section>) })}</div>
      <section aria-labelledby="res-h" aria-live="polite" className="mt-6" data-testid="trade-result"><h2 id="res-h" className="text-2xl font-semibold md:text-3xl">The trade</h2>
        {!result ? <p className={`${PANEL} mt-3 px-3 py-4 text-lg text-slate-300 sm:px-4`}>Tap a player above to start.</p> : <div className={`${PANEL} mt-3`}>
          <p className="px-3 py-3 text-2xl sm:px-4">{verdictText(result.ok && !bad.length && !empty.length)}{empty.length > 0 && <span className="mt-1 block text-lg text-slate-300">{empty.map((t) => names[t]).join(' and ')} {empty.length > 1 ? 'are' : 'is'} not part of it yet.</span>}</p>
          {bad.map((t) => <p key={t} className="px-3 pb-2 text-lg text-rose-200 sm:px-4">{names[t]} cannot trade first-round picks from two years in a row.</p>)}
          {pickList.length > 0 && <div className={`border-t px-3 py-2.5 text-lg sm:px-4 ${LINE}`}><ul className="space-y-1.5">{pickList.map(([k, to]) => { const [t, y, r] = k.split('|'); return <li key={k} className="flex items-center justify-between gap-2"><span>{names[t]} {y} {r === '1' ? 'first-round pick' : 'second-round pick'} to {names[to]}</span>{dest(t, to, (v) => setPicks((p) => ({ ...p, [k]: v })), `Where the ${y} pick goes`)}</li> })}</ul><p className="mt-1.5 text-base text-amber-100/90">ABO has no list of who owns which picks, so it cannot say these can be traded. Picks are not part of the scores.</p></div>}
          <Deal result={result} find={get} names={names} ranks={result.teams.map((t) => ({ before: rank(t.before.net), after: rank(t.after.net) }))} open />
        </div>}
      </section>
    </div>
  )
}
