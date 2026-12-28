'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { DataBadge } from '@/components/data-badge'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { Sources } from '@/components/finhist/shell'
import { panel } from '@/lib/salary/format'
import type { Board, Entry } from '@/lib/finhist/records'
import type { BoardId } from '@/lib/finhist/sections'

const Face = ({ e, size }: { e: Entry; size: number }) => (e.player ? <PlayerHeadshot id={`nba-${e.player}`} name={e.name} team={e.abbr} size={size} /> : <TeamLogo team={e.abbr} size={size} />)
export function MoneyRecords({ boards, colors }: { boards: Board[]; colors: Record<string, string> }) {
  const [id, setId] = useState<BoardId | null>(null), [limit, setLimit] = useState(10), [q, setQ] = useState('')
  useEffect(() => { const read = () => { const b = new URLSearchParams(window.location.search).get('board'); setId(boards.find((x) => x.id === b)?.id ?? null) }; read(); window.addEventListener('popstate', read); return () => window.removeEventListener('popstate', read) }, [boards])
  const open = (b: BoardId | null) => { setId(b); setLimit(10); setQ(''); window.history.pushState(null, '', window.location.pathname + (b ? `?board=${b}` : '')); window.scrollTo({ top: 0 }) }
  const board = boards.find((b) => b.id === id)
  if (!board) return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{boards.map((b) => { const e = b.rows[0]; return (
      <li key={b.id}><button type="button" onClick={() => open(b.id)} className="flex h-full w-full flex-col gap-4 rounded-2xl border border-white/15 bg-slate-950/80 p-5 text-left hover:border-[var(--team-accent)]">
        <span className="text-sm text-slate-300">{b.title}</span><span className="text-4xl font-bold tabular-nums">{e.show}</span>
        <span className="mt-auto flex items-center gap-3"><Face e={e} size={40} /><span className="min-w-0"><span className="block font-semibold leading-tight">{e.name}</span><span className="block text-xs text-slate-400">{e.sub}</span></span></span><span className="text-sm underline underline-offset-4">See the full list</span>
      </button></li>) })}</ul>
  )
  const found = board.rows.map((e, i) => ({ e, rank: i + 1 })).filter(({ e }) => !q || `${e.name} ${e.sub}`.toLowerCase().includes(q.toLowerCase().replace(/-/g, '–'))), best = board.rows[0].value
  return (
    <section className={panel} aria-labelledby="mr-h">
      <button type="button" onClick={() => open(null)} className="min-h-11 text-sm underline underline-offset-4">‹ All records</button>
      <h2 id="mr-h" className="mt-1 text-2xl font-semibold md:text-3xl">{board.title}</h2>
      <p className="mt-2 text-slate-300">{board.intro}</p><p className="mt-1 text-sm text-slate-400">{board.coverage}</p>
      <label className="mt-4 block max-w-72 text-sm">Find a name or season<input type="search" value={q} onChange={(e) => setQ(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-white/20 bg-slate-950 px-3 text-base" /></label>
      {board.extra && <p className="mt-4 rounded-xl bg-amber-300/10 p-3 text-sm text-amber-100"><strong>Not ranked yet:</strong> {board.extra.name}, {board.extra.show}, {board.extra.sub}. {board.extra.detail} <a className="underline" href={board.extra.source.url} target="_blank" rel="noreferrer">{board.extra.source.label}</a></p>}
      <ol className="mt-3 divide-y divide-white/10">{found.slice(0, limit).map(({ e, rank }) => (
        <li key={`${rank}`}><details className="group"><summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 border-l-4 py-2 pl-2 hover:bg-white/5 [&::-webkit-details-marker]:hidden" style={{ borderLeftColor: colors[e.abbr] ?? '#475569' }}>
          <span className="w-6 shrink-0 text-right text-sm tabular-nums text-slate-400">{rank}</span><Face e={e} size={36} />
          <span className="min-w-0 flex-1"><span className="block font-medium leading-tight">{e.name}</span><span className="block text-xs text-slate-400">{[e.sub, e.tag].filter(Boolean).join(' · ')}</span>{board.id !== 'efficient' && <span aria-hidden="true" className="mt-1 block h-1.5 rounded-full bg-white/10"><span className="block h-full rounded-full" style={{ width: `${(e.value / best) * 100}%`, background: colors[e.abbr] ?? '#3987e5' }} /></span>}</span>
          <span className="shrink-0 text-lg font-semibold tabular-nums">{e.show}</span><span aria-hidden="true" className="shrink-0 text-slate-400 transition-transform group-open:rotate-90 motion-reduce:transition-none">›</span>
        </summary><div className="pb-4 pl-9 text-sm text-slate-300"><p>{e.detail}</p><div className="mt-2 flex flex-wrap items-center gap-2"><DataBadge label={e.label} /><Sources list={[e.source]} /></div>{e.href && <Link href={e.href} className="inline-flex min-h-11 items-center underline underline-offset-4">{e.player ? 'Player profile' : 'More about this'}</Link>}</div></details></li>))}</ol>
      {!found.length && <p role="status" className="mt-3 text-sm text-slate-300">Nothing on this list matches.</p>}
      {found.length > limit && <button type="button" onClick={() => setLimit(limit + 20)} className="mt-4 min-h-11 rounded-full border border-white/20 px-5 text-sm hover:border-white/50">Show more</button>}
    </section>
  )
}
