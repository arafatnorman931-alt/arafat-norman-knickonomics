'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { HistoryLink, Say } from '@/components/records/say'
import { longDay, type Card } from '@/lib/records/words'
import { franchiseAbbr } from '@/lib/media'
import { teamTheme } from '@/lib/teams'

export type LiveBox = Map<string, Record<string, number | null>>
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').replace(/ (jr|sr|ii|iii|iv)$/, '')
/**
 * Live box scores for the teams on screen. Works only while a live feed with player statistics is connected;
 * without one it asks once, stops, and the cards show this morning's numbers.
 */
export function useLive(teams: string[]) {
  const [live, setLive] = useState<{ teams: Set<string>; box: LiveBox; at: string | null }>({ teams: new Set(), box: new Map(), at: null })
  const key = [...new Set(teams)].sort().join()
  useEffect(() => {
    if (!key) return
    let on = true, timer: ReturnType<typeof setTimeout> | undefined
    const want = new Set(key.split(','))
    const load = async () => {
      try {
        const r = await fetch('/api/nba/scoreboard'), j = await r.json()
        if (!r.ok || !j.data || j.stale) return // not connected
        const games = j.data.games.filter((g: { status: string; home: { tricode: string }; away: { tricode: string } }) => g.status === 'live' && (want.has(g.home.tricode) || want.has(g.away.tricode)))
        const box: LiveBox = new Map()
        for (const g of games) { const b = await fetch(`/api/nba/boxscore/${g.gameId}`).then((x) => x.json()).catch(() => null); for (const side of b?.data && !b.stale ? [b.data.home, b.data.away] : []) for (const p of side.players) box.set(plain(p.name), p) }
        if (on) { setLive({ teams: new Set(games.flatMap((g: { home: { tricode: string }; away: { tricode: string } }) => [g.home.tricode, g.away.tricode])), box, at: j.fetchedAt }); timer = setTimeout(load, games.length ? 45_000 : 300_000) }
      } catch { /* offline: keep the stored numbers */ }
    }
    void load()
    return () => { on = false; clearTimeout(timer) }
  }, [key])
  return live
}

const tone: Record<string, string> = { 'History Made': 'bg-emerald-300 text-emerald-950', 'Record Surpassed': 'bg-amber-300 text-amber-950', 'Record Tied': 'bg-amber-200 text-amber-950', 'Within Reach': 'bg-sky-300 text-sky-950', 'In Progress': 'bg-red-400 text-red-950', 'Approaching History': 'border border-sky-300/60 text-sky-200', 'Born on this day': 'border border-white/30 text-slate-200' }
export const Status = ({ s }: { s: string }) => <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone[s] ?? 'border border-white/30'}`}>{s === 'In Progress' && <span aria-hidden="true">● </span>}{s}</span>

export function RecordCard({ c, live, lead = false, tab }: { c: Card; live?: ReturnType<typeof useLive>; lead?: boolean; /** The tab it sits in, so coming back opens it again. */ tab?: string }) {
  const p = c.progress, abbr = franchiseAbbr(c.team) ?? c.team, t = teamTheme(abbr), playing = !!p && !!live?.teams.has(abbr), row = playing ? live!.box.get(plain(c.name)) : undefined
  const extra = p?.field && row ? Number(row[p.field] ?? 0) : 0, have = p ? p.have + extra : 0, done = !!p && have >= p.target
  const status = !p ? c.status : done ? 'History Made' : row ? 'In Progress' : c.status
  const pct = p ? Math.max(2, Math.min(100, (100 * (have - p.from)) / Math.max(1, p.target - p.from))) : 0
  return (
    <article data-h={c.key} data-tab={tab} className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950" style={{ backgroundImage: `linear-gradient(150deg, ${t.primary}66 0%, transparent ${lead ? 55 : 45}%)` }}>
      <div className={`flex flex-1 flex-col ${lead ? 'p-5 md:p-7' : 'p-4'}`}>
        <div className="flex items-center gap-3">
          <PlayerHeadshot id={`nba-${c.id}`} nbaId={Number(c.id)} name={c.name} team={abbr || undefined} size={lead ? 84 : 56} />
          <div className="min-w-0"><Status s={status} />
            <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-300">{abbr && <TeamLogo team={abbr} size={14} />}<span className="font-medium text-white">{c.name}</span>{c.date ? <span>{longDay(c.date, { month: 'short', day: 'numeric', year: 'numeric' })}</span> : null}{c.phase && c.phase !== 'Regular season' && <span>{c.phase}</span>}</p></div>
        </div>
        <h3 className={`mt-3 text-balance font-semibold leading-snug ${lead ? 'text-2xl md:text-3xl' : 'text-lg'}`}><HistoryLink href={c.href} label={c.title}>{c.title}</HistoryLink></h3>
        {p && <div className="mt-3">
          <div className="h-2.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={p.from} aria-valuemax={p.target} aria-valuenow={have} aria-label={`${c.name}, ${p.unit}`}><div className="h-full rounded-full transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${pct}%`, background: t.accent }} /></div>
          <p className="mt-1 flex justify-between text-xs tabular-nums text-slate-300"><span>{have.toLocaleString('en-US')}{extra > 0 ? ` (+${extra} tonight)` : ''}</span><span>{p.target.toLocaleString('en-US')}</span></p>
          {done && row && <p className="mt-1 text-xs text-amber-200">From the live box score. ABO confirms it tomorrow morning.</p>}
          <p className="mt-1 text-sm text-slate-200">{playing ? 'Playing now.' : p.next ? `Next game: ${longDay(p.next.date, { weekday: 'short', month: 'short', day: 'numeric' })} ${p.next.home ? 'against' : 'at'} ${p.next.opp}.` : 'No game scheduled.'}{p.injury ? <span className="text-amber-200"> Injury report: {p.injury.toLowerCase()}.</span> : ''}</p>
        </div>}
        <p className="mt-2 text-sm text-slate-200"><Say text={c.text} marks={c.marks} label={c.title} /></p>
        {c.why && <p className={`mt-1.5 ${lead ? '' : 'text-sm'} font-medium text-white`}><Say text={c.why} marks={c.marks} label={c.title} /></p>}
        {(c.facts.length > 0 || c.peers.length > 0) && <details className="mt-2 text-sm"><summary className="min-h-9 cursor-pointer py-2 text-slate-300 hover:text-white">More about this</summary>
          {c.facts.length > 0 && <dl className="grid grid-cols-2 gap-x-4 gap-y-2 pb-2">{c.facts.map(([k, v]) => <div key={k}><dt className="text-xs text-slate-400">{k}</dt><dd className="tabular-nums">{v}</dd></div>)}</dl>}
          {c.peers.length > 0 && <p className="pb-2 text-slate-300">{c.type === 'rank' || c.type === 'fran' || c.type === 'pos' ? (p ? 'Next ahead: ' : 'Passed: ') : 'Also on the list: '}{c.peers.map((q, i) => <span key={q.id + i}>{i ? ', ' : ''}<Link href={`/player/${q.id}`} className="underline underline-offset-4">{q.name}</Link>{q.note ? ` (${q.note})` : ''}</span>)}</p>}
        </details>}
        <p className="mt-auto flex flex-wrap items-center gap-x-4 pt-2 text-sm"><Link href={`/player/${c.id}#history`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Learn more about {c.name}</Link><HistoryLink href={c.board} label={c.title} className="inline-flex min-h-11 items-center text-slate-300 underline underline-offset-4 hover:text-white">Full list</HistoryLink></p>
      </div>
    </article>
  )
}
