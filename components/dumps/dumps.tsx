'use client'
import { useEffect, useMemo, useState } from 'react'
import { SourceLink } from '@/components/data-badge'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { CpiNote, NowLine } from '@/components/salary/salary-now'
import { field, mil, panel, pct } from '@/components/salary/parts'
import type { DumpRow } from '@/lib/dumps/data'
import type { Goal } from '@/lib/dumps/trades'

type Sort = 'share' | 'salary' | 'salaryNow' | 'low' | 'lowNow' | 'net' | 'price' | 'new' | 'old'
const picks = (d: DumpRow) => d.firsts * 10 + d.seconds
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const cost = (d: DumpRow) => [d.firsts ? count(d.firsts, 'first') : '', d.seconds ? count(d.seconds, 'second') : ''].filter(Boolean).join(', ') || 'No picks'
const SORTS: Record<Sort, { label: string; get: (d: DumpRow) => number | string | null; show: (d: DumpRow) => string; sub: string }> = {
  share: { label: 'Largest share of the salary cap', get: (d) => d.share, show: (d) => pct(d.share * 100), sub: 'of that cap' },
  salary: { label: 'Original Salary, high to low', get: (d) => d.salary, show: (d) => mil(d.salary), sub: 'that season' },
  salaryNow: { label: 'Salary Now, high to low', get: (d) => d.now, show: (d) => mil(d.salary), sub: 'that season' },
  low: { label: 'Original Salary, low to high', get: (d) => d.salary, show: (d) => mil(d.salary), sub: 'that season' },
  lowNow: { label: 'Salary Now, low to high', get: (d) => d.now, show: (d) => mil(d.salary), sub: 'that season' },
  net: { label: 'Most salary removed', get: (d) => d.net, show: (d) => (d.net === null ? '—' : mil(d.net)), sub: 'removed' },
  price: { label: 'Most picks given up', get: picks, show: cost, sub: 'given up' },
  new: { label: 'Newest first', get: (d) => d.date, show: (d) => mil(d.salary), sub: 'that season' },
  old: { label: 'Oldest first', get: (d) => d.date, show: (d) => mil(d.salary), sub: 'that season' },
}
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

type Span = 'now' | 'last' | 'all'
export function Dumps({ rows, now }: { rows: DumpRow[]; /** End year of this season. */ now: number }) {
  const [span, setSpan] = useState<Span>('now'), [sort, setSort] = useState<Sort>('new'), [goal, setGoal] = useState<'' | Goal>(''), [team, setTeam] = useState(''), [q, setQ] = useState(''), [open, setOpen] = useState('')
  useEffect(() => {
    const go = () => { const s = window.location.hash.slice(1); if (rows.some((d) => d.slug === s)) { setSpan('all'); setOpen(s); requestAnimationFrame(() => document.getElementById(s)?.scrollIntoView({ block: 'center' })) } }
    go(); window.addEventListener('hashchange', go)
    return () => window.removeEventListener('hashchange', go)
  }, [rows])
  const teams = useMemo(() => [...new Map(rows.flatMap((d) => [[d.from, d.fromName], [d.to, d.toName]] as const))].sort((a, b) => a[1].localeCompare(b[1])), [rows])
  const list = useMemo(() => {
    const get = SORTS[sort].get, need = plain(q.trim())
    return rows.filter((d) => (span === 'all' || d.end === (span === 'now' ? now : now - 1)) && (!goal || d.goal === goal) && (!team || d.from === team || d.to === team) && (!need || plain(`${d.players.map((p) => p.name).join(' ')} ${d.fromName} ${d.toName} ${d.back} ${d.price}`).includes(need)))
      .sort((a, b) => { const x = get(a), y = get(b); if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1; return (['old', 'low', 'lowNow'].includes(sort) ? 1 : -1) * (x < y ? -1 : x > y ? 1 : 0) || b.share - a.share })
  }, [rows, now, span, sort, goal, team, q])
  return (
    <section className={panel} aria-labelledby="sd-h">
      <h2 id="sd-h" className="text-xl font-semibold md:text-2xl" style={{ color: 'var(--team-accent)' }}>The trades</h2>
      <p className="mt-1 text-sm text-slate-300">Tap a trade for the full deal and its sources. {rows.length} are on file, from 2007 on. There have been many more.</p>
      <div role="group" aria-label="Which trades" className="mt-4 flex flex-wrap gap-2">{([['now', 'This season'], ['last', 'Last season'], ['all', 'All time']] as [Span, string][]).map(([k, t]) => <button key={k} type="button" aria-pressed={span === k} onClick={() => { setSpan(k); setSort(k === 'all' ? 'share' : 'new') }} className={`min-h-11 rounded-full border px-4 text-sm ${span === k ? 'border-white bg-white/15 font-semibold' : 'border-white/20 hover:border-white/60'}`}>{t} ({k === 'all' ? rows.length : rows.filter((d) => d.end === (k === 'now' ? now : now - 1)).length})</button>)}</div>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <label className="col-span-2 text-sm md:col-span-1">Search<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Player or team" className={field} /></label>
        <label className="col-span-2 text-sm md:col-span-1">Rank by<select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={field}>{Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select></label>
        <label className="text-sm">Reason<select value={goal} onChange={(e) => setGoal(e.target.value as '' | Goal)} className={field}><option value="">Any</option><option>Cap space</option><option>Luxury tax</option><option>Lower payroll</option></select></label>
        <label className="text-sm">Team<select value={team} onChange={(e) => setTeam(e.target.value)} className={field}><option value="">All teams</option>{teams.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      </div>
      <p role="status" className="mt-3 text-sm text-slate-400">{list.length} {list.length === 1 ? 'trade' : 'trades'}</p>
      <ol className="mt-1 divide-y divide-white/10">{list.map((d, i) => { const on = open === d.slug; return (
        <li key={d.slug} id={d.slug}>
          <button type="button" aria-expanded={on} onClick={() => setOpen(on ? '' : d.slug)} className="flex min-h-16 w-full items-center gap-3 py-3 text-left hover:bg-white/5">
            <span className="w-5 shrink-0 text-right text-sm tabular-nums text-slate-400">{i + 1}</span>
            <PlayerHeadshot id={`nba-${d.players[0].id}`} name={d.players[0].name} team={d.from} size={40} />
            <span className="min-w-0 flex-1"><span className="block font-medium leading-tight">{d.players.map((p) => p.name).join(', ')}</span>
              <span className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-400"><span className="inline-flex items-center gap-1 whitespace-nowrap"><TeamLogo team={d.from} size={16} />{d.from} to <TeamLogo team={d.to} size={16} />{d.to}</span><span className="whitespace-nowrap">{d.when}</span></span></span>
            <span className="shrink-0 text-right"><span className="block font-semibold tabular-nums">{SORTS[sort].show(d)}</span>{sort === 'net' && d.netNow !== null && <NowLine now={d.netNow} />}{!['net', 'price', 'share'].includes(sort) && <NowLine now={d.now} />}<span className="block text-xs text-slate-400">{d.average && !['net', 'price'].includes(sort) ? 'yearly average' : SORTS[sort].sub}</span>{['share', 'price'].includes(sort) && <span className="mt-1 block text-xs tabular-nums text-slate-300">{mil(d.salary)}<NowLine now={d.now} /></span>}</span>
            <span aria-hidden="true" className={`text-slate-400 transition-transform ${on ? 'rotate-90' : ''}`}>›</span>
          </button>
          {on && <div className="pb-5 pl-8">
            <p>{d.why}</p>{d.mixed && <p className="mt-2 text-sm text-slate-300">{d.mixed}</p>}
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              {([[`${d.fromName} gave up`, `${d.players.map((p) => p.name).join(', ')}. ${d.price}.`], [`${d.fromName} got back`, `${d.back}.`],
                [d.average ? `Original Salary, yearly average from ${d.season}` : `Original Salary sent out, ${d.season}`, `${mil(d.salary)}, ${pct(d.share * 100)} of the cap`], ['Salary Now', mil(d.now)], ['Still owed in all, several seasons', d.owed ? mil(d.owed) : 'Not in these sources'],
                ['Salary removed that season', d.net === null ? 'Not in these sources' : `${mil(d.net)}, now ${mil(d.netNow!)}`], [`Games for the ${d.toName}`, d.played.map((p) => (d.played.length > 1 ? `${p.name} ${p.games}` : `${p.games}`)).join(', ')]] as [string, string][]).map(([k, v]) => <div key={k}><dt className="text-slate-400">{k}</dt><dd className={`mt-0.5 ${k === 'Salary Now' ? 'font-semibold text-sky-300' : ''}`}>{v}</dd></div>)}
            </dl>
            {d.after && <p className="mt-3 text-sm"><span className="font-semibold">What happened next:</span> {d.after}</p>}
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">{d.sources.map((s) => <SourceLink key={s.url} label={s.label} url={s.url} />)}{d.players.map((p) => <a key={p.id} href={`/player/${p.id}`} className="underline underline-offset-4">{p.name}’s profile</a>)}</p>
          </div>}
        </li>) })}</ol>
      {!list.length && <p className="mt-2 text-sm text-slate-300">No trade matches. Try “All time”, clear a filter or use another name.</p>}
      <CpiNote current />
    </section>
  )
}
