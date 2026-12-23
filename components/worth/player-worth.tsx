'use client'
import Link from 'next/link'
import { CpiNote, NowLine } from '@/components/salary/salary-now'
import { useEffect, useMemo, useState } from 'react'
import { DataBadge } from '@/components/data-badge'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { field, mil, panel, pct } from '@/components/salary/parts'
import { fold } from '@/lib/players/search.mjs'
import { SERVICE, fair, guessService, offer, type ServiceId, type Valued } from '@/lib/worth/model'

type Props = { players: Valued[]; unrated: string[]; cap: number; floor: number; veteranMinimum: number; season: string; statsAsOf: string }
const H = 'text-xl font-semibold'
export function PlayerWorth({ players, unrated, cap, floor, veteranMinimum, season, statsAsOf }: Props) {
  const [id, setId] = useState('brunsja01'), [q, setQ] = useState(''), [every, setEvery] = useState(true), [years, setYears] = useState(3), [service, setService] = useState<ServiceId | null>(null)
  useEffect(() => { const p = new URLSearchParams(window.location.search).get('player'); const hit = p && players.find((x) => x.id === p || x.nba === p); if (hit) setId(hit.id) }, [players])
  const p = players.find((x) => x.id === id) ?? players[0]
  const choose = (next: string) => { setId(next); setQ(''); setService(null); window.history.replaceState(null, '', `${window.location.pathname}?player=${next}`) }
  const term = fold(q.trim())
  const hits = useMemo(() => (term ? players.filter((x) => fold(x.name).includes(term)).slice(0, 8) : []), [players, term])
  const missing = term && !hits.length ? unrated.find((n) => fold(n).includes(term)) : undefined
  const f = fair(p, every), gap = f.value - p.salary, inside = p.salary >= f.low && p.salary <= f.high
  const tone = inside ? 'text-slate-100' : gap > 0 ? 'text-emerald-300' : 'text-rose-300'
  const top = Math.max(f.high, p.salary) * 1.05, at = (n: number) => `${(n / top) * 100}%`
  const tier = SERVICE.find((s) => s.id === (service ?? guessService(p.age)))!
  const deal = offer(f.value, p.age, years, cap, tier.share, tier.id === 'c' ? veteranMinimum : floor)
  const missed = p.possible - p.games
  const [widest] = [...f.readings].sort((a, b) => Math.abs(b[1] - f.value) - Math.abs(a[1] - f.value))
  return <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
    <div className="relative"><label className="text-sm">Find a player<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a name" autoComplete="off" className={field} /></label>
      {term && <div className="mt-2 rounded-xl border border-white/15 bg-slate-950">{hits.length ? <ul className="divide-y divide-white/10">{hits.map((x) => <li key={x.id}><button type="button" onClick={() => choose(x.id)} className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left hover:bg-white/5"><PlayerHeadshot id={x.id} nbaId={x.nba ? Number(x.nba) : undefined} name={x.name} team={x.team} size={32} /><span className="flex-1">{x.name} <span className="text-sm text-slate-400">{x.team}</span></span><span className="text-sm tabular-nums text-slate-300">{mil(x.salary)}</span></button></li>)}</ul> : <p className="p-3 text-sm text-slate-300">{missing ? `${missing} has not played enough this season to judge.` : 'No player on a listed salary matches that name.'}</p>}</div>}</div>

    <section className={panel} aria-labelledby="pw-h">
      <div className="flex items-center gap-4"><PlayerHeadshot id={p.id} nbaId={p.nba ? Number(p.nba) : undefined} name={p.name} team={p.team} size={80} /><div className="min-w-0"><h2 id="pw-h" className="text-balance text-2xl font-bold leading-tight md:text-4xl">{p.name}</h2><p className="flex items-center gap-1.5 text-sm text-slate-300"><TeamLogo team={p.team} size={18} />{p.team} · {p.pos} · age {p.age}</p><p className="text-sm text-slate-400">{p.line} in {p.games} of {p.possible} games</p>{p.injury && <p className="text-sm text-amber-200">{p.injury}</p>}</div></div>
      <dl className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3"><div className="col-span-2 md:col-span-1"><dt className="text-sm text-slate-400">Estimated fair salary</dt><dd className="text-4xl font-bold tabular-nums md:text-5xl">{mil(f.value)}</dd><dd className="text-xs text-slate-400">likely {mil(f.low)} to {mil(f.high)}</dd></div>
        <div><dt className="text-sm text-slate-400">Original Salary, this season</dt><dd className="text-2xl font-semibold tabular-nums">{mil(p.salary)}</dd><dd><NowLine now={p.salary} /></dd><dd className="text-xs text-slate-400">{pct((p.salary / cap) * 100)} of the cap</dd></div>
        <div><dt className="text-sm text-slate-400">{gap >= 0 ? 'Underpaid by about' : 'Overpaid by about'}</dt><dd className={`text-2xl font-semibold tabular-nums ${tone}`}>{mil(gap)}</dd>{inside && <dd className="text-xs text-slate-400">his pay is inside the likely range</dd>}</div></dl>
      <label className="mt-4 flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={every} onChange={(e) => setEvery(e.target.checked)} className="size-5 shrink-0 accent-[var(--team-accent)]" />Judge him as if he played every game{missed > 0 ? ` (he has missed ${missed})` : ''}</label>
    </section>

    <section className={panel} aria-labelledby="why-h"><h2 id="why-h" className={H} style={{ color: 'var(--team-accent)' }}>Why this number</h2>
      <p className="mt-1 text-sm text-slate-300">It is the average of three separate readings. {f.high > 2 * f.low && f.high - f.low > 10e6 ? `They disagree a lot here, mostly because of ${widest[0].charAt(0).toLowerCase() + widest[0].slice(1)}, so treat the answer as rough.` : 'They mostly agree here.'}</p>
      <ul className="mt-4 grid gap-3">{f.readings.map(([l, v]) => <li key={l}><div className="flex justify-between text-sm"><span>{l}</span><span className="font-semibold tabular-nums">{mil(v)}</span></div><div className="relative mt-1 h-3 rounded-full bg-white/10" aria-hidden="true"><span className="block h-full rounded-full bg-[#3987e5]" style={{ width: at(v) }} /><span className="absolute inset-y-[-3px] w-0.5 bg-white" style={{ left: at(p.salary) }} /></div></li>)}</ul>
      <p className="mt-2 text-xs text-slate-400">The white line is his real salary.</p>
      <dl className="mt-5 grid grid-cols-3 gap-3 text-sm">{p.ranks.map((r) => <div key={r.label}><dt className="text-xs text-slate-400">{r.label}</dt><dd className="font-semibold tabular-nums">{r.rank} of {players.length}</dd></div>)}</dl>
      {p.contract && <p className="mt-4 text-sm text-slate-300">{p.contract === 'Rookie contract' ? 'His pay is set by where he was drafted, not by how he plays.' : p.contract === 'Maximum extension' ? 'He is on a maximum deal, so the league’s rules limited his pay when he signed.' : `Current deal: ${p.contract.toLowerCase()}.`}{p.next ? ` ${p.next}.` : ''}</p>}
    </section>

    <section className={panel} aria-labelledby="co-h"><h2 id="co-h" className={H} style={{ color: 'var(--team-accent)' }}>Similar players</h2>
      <p className="mt-1 text-sm text-slate-300">Same type of position, closest in age, minutes and numbers this season. The middle salary is used.</p>
      <ul className="mt-2 divide-y divide-white/10">{p.comps.map((c) => <li key={c.id}><button type="button" onClick={() => { choose(c.id); window.scrollTo({ top: 0 }) }} className="flex min-h-14 w-full items-center gap-3 py-2 text-left hover:bg-white/5"><PlayerHeadshot id={c.id} nbaId={c.nba ? Number(c.nba) : undefined} name={c.name} team={c.team} size={40} /><span className="min-w-0 flex-1"><span className="block text-sm font-medium">{c.name} <span className="font-normal text-slate-400">{c.team}, {c.age}</span></span><span className="block text-xs text-slate-400">{c.line}</span></span><span className={`shrink-0 text-sm tabular-nums ${c.salary === p.comp ? 'font-bold' : 'text-slate-300'}`}>{mil(c.salary)}<NowLine now={c.salary} /></span></button></li>)}</ul></section>

    <section className={panel} aria-labelledby="of-h"><h2 id="of-h" className={H} style={{ color: 'var(--team-accent)' }}>If he signed today</h2>
      <p className="mt-1 text-sm text-slate-300">A fair new contract, allowing for how players usually change with age.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-sm">Length<select value={years} onChange={(e) => setYears(Number(e.target.value))} className={field}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'year' : 'years'}</option>)}</select></label>
        <label className="text-sm">Years in the league<select value={tier.id} onChange={(e) => setService(e.target.value as ServiceId)} className={field}>{SERVICE.map((s) => <option key={s.id} value={s.id}>{s.label}{service === null && s.id === tier.id ? ' (guess from his age)' : ''}</option>)}</select></label></div>
      <p className="mt-4 text-3xl font-bold tabular-nums">{mil(deal.total)}</p><p className="text-sm text-slate-300">over {years} {years === 1 ? 'year' : 'years'}{years > 1 ? `, ${mil(deal.average)} a year` : ''}</p>
      {deal.capped && <p className="mt-2 text-sm text-amber-200">He is worth more than teams may pay. With {tier.label} in the league his first-year limit is {mil(deal.ceiling)}, so that is used.</p>}
      {years > 1 && <ol className="mt-3 divide-y divide-white/10 text-sm">{deal.yearly.map((n, i) => <li key={i} className="flex justify-between py-2"><span>Year {i + 1}, age {p.age + i}</span><span className="tabular-nums">{mil(n)}</span></li>)}</ol>}
      <p className="mt-3 text-xs text-slate-400">In this season’s dollars, with no allowance for a rising cap. Real contracts usually go up each year; this shows what he should be worth in each one.</p></section>

    <p className="flex flex-wrap gap-4 text-sm">{p.nba && <Link href={`/player/${p.nba}`} className="underline underline-offset-4">{p.name}’s full profile</Link>}<Link href="/player-salary" className="underline underline-offset-4">All player salaries</Link></p>
    <CpiNote current className="" />
    <p className="text-xs text-slate-400"><DataBadge label="Estimated" /> A model of basketball value, not a prediction of what a team will offer. {season} statistics through {statsAsOf}. Only this season counts; playoff performance is left out. <a className="underline" href="/methodology#player-worth">How it works</a>.</p>
  </div>
}
