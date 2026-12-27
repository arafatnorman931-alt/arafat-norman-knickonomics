'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { PlayerHeadshot } from '@/components/media'
import { HistoryLink } from '@/components/records/say'
import { RankingBadge } from '@/components/awards/ranking-badge'
import { AWARDS, type AwardId } from '@/lib/awards/types'
import { AWARD_WINNERS, TIER, WINNERS_RETRIEVED, mostWins, seasonOf, winnersSource, type Winner } from '@/lib/awards/winners'
import { AWARD_LIST, awardHref, wonIn } from '@/lib/awards/lists'
import { returning } from '@/lib/records/return'
import { fold } from '@/lib/players/search.mjs'

const LIST = AWARDS.filter((a) => AWARD_WINNERS[a.id])
const field = 'mt-1 block h-11 w-full rounded-lg border border-white/20 bg-slate-950 px-2 text-base'
const PAGE = 15

function Name({ w }: { w: { id: string; name: string } }) {
  return w.id ? <Link href={`/player/${w.id}`} className="inline-flex min-h-9 items-center underline decoration-white/30 underline-offset-4 hover:decoration-white">{w.name}</Link> : <span className="inline-flex min-h-9 items-center">{w.name}</span>
}

/** Every official winner by season, with the most frequent winners beside it. */
export function AwardWinners({ votesFor }: { votesFor: (award: AwardId, season: string) => (() => void) | null }) {
  const [award, setAward] = useState<AwardId>('mvp')
  const [decade, setDecade] = useState('all')
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState(PAGE)
  const info = LIST.find((a) => a.id === award)!
  const all = AWARD_WINNERS[award]!
  const teams = all.some((w) => w.tier > 0)
  const decades = useMemo(() => [...new Set(all.map((w) => Math.floor((w.end - 1) / 10) * 10))].sort((a, b) => b - a), [all])
  const top = useMemo(() => mostWins(all), [all])
  const list = AWARD_LIST[award], tab = JSON.stringify({ award, decade, query, shown })
  // Coming back from a list: the same award, years, name and number of seasons as before.
  useEffect(() => { const l = returning(); if (!l?.key.startsWith('win-') || !l.tab) return; try { const t = JSON.parse(l.tab); if (!AWARD_WINNERS[t.award as AwardId]) return; setAward(t.award); setDecade(t.decade); setQuery(t.query); setShown(t.shown) } catch { /* an old visit */ } }, [])
  const pick = (a: AwardId) => { setAward(a); setShown(PAGE); if (decade !== 'all' && !AWARD_WINNERS[a]!.some((w) => Math.floor((w.end - 1) / 10) * 10 === Number(decade))) setDecade('all') }

  const seasons = useMemo(() => {
    const q = fold(query.trim())
    const by = new Map<number, Winner[]>()
    for (const w of all) if (decade === 'all' || Math.floor((w.end - 1) / 10) * 10 === Number(decade)) by.set(w.end, [...(by.get(w.end) ?? []), w])
    return [...by].filter(([, ws]) => !q || ws.some((w) => fold(w.name).includes(q))).sort((a, b) => b[0] - a[0])
  }, [all, decade, query])
  const src = winnersSource(award)
  const hit = (w: Winner) => query.trim() !== '' && fold(w.name).includes(fold(query.trim()))

  return (
    <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6" aria-labelledby="winners-h">
      <h2 id="winners-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Winners by season</h2>
      <p className="mt-1 text-sm text-slate-300">Every official winner since each award began. <RankingBadge kind="official" /></p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <label className="text-sm">Winners of<select value={award} onChange={(e) => pick(e.target.value as AwardId)} className={field}>{LIST.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
        <label className="text-sm">Years<select value={decade} onChange={(e) => { setDecade(e.target.value); setShown(PAGE) }} className={field}><option value="all">All seasons</option>{decades.map((d) => <option key={d} value={d}>{d}s</option>)}</select></label>
        <label className="text-sm">{award === 'coy' ? 'Coach' : award === 'eoy' ? 'Executive' : 'Player'}<input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setShown(PAGE) }} placeholder="Any name" className={field} /></label>
      </div>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div>
          <p className="text-sm text-slate-400" role="status">{seasons.length} {seasons.length === 1 ? 'season' : 'seasons'}</p>
          <ul className="mt-1 divide-y divide-white/10" aria-label={`${info.name} winners`}>
            {seasons.slice(0, shown).map(([end, ws]) => {
              const open = votesFor(award, seasonOf(end))
              return (
                <li key={end} data-h={`win-${end}`} data-tab={tab} className="flex gap-3 py-2 text-sm">
                  <span className="w-16 shrink-0 pt-2 tabular-nums text-slate-400">{seasonOf(end)}</span>
                  {teams ? (
                    <dl className="min-w-0 flex-1 space-y-1">
                      {[1, 2, 3].filter((t) => ws.some((w) => w.tier === t)).map((t) => (
                        <div key={t}>
                          <dt className="text-xs text-slate-400">{TIER[t]}</dt>
                          <dd className="flex flex-wrap gap-x-3">{ws.filter((w) => w.tier === t).map((w) => <span key={w.name} className={hit(w) ? 'font-semibold text-emerald-200' : ''}><Name w={w} />{w.tie ? ' (tie)' : ''}</span>)}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <div className="min-w-0 flex-1 space-y-1">
                      {ws.map((w) => (
                        <div key={w.name} className="flex items-center gap-2">
                          {w.id && <PlayerHeadshot id={w.id} name={w.name} team={w.team} nbaId={Number(w.id)} size={32} />}
                          <span className="min-w-0 flex-1 font-medium"><Name w={w} />{w.tie ? <span className="text-slate-400"> (shared)</span> : ''}</span>
                          {w.id && list && <HistoryLink href={awardHref(award, w.id)!} label={`${info.name}, ${seasonOf(end)}`} className="inline-flex min-h-9 items-center text-xs tabular-nums text-slate-300 underline decoration-white/35 underline-offset-4 hover:text-[var(--team-accent)]">{(() => { const e = wonIn(award, w.id); return e.length > 1 ? `Win ${e.indexOf(end) + 1} of ${e.length}` : '1 win' })()}<span className="sr-only">, {w.name}</span></HistoryLink>}
                          <span className="w-10 text-right text-slate-400">{w.team}</span>
                        </div>
                      ))}
                      {open && <button type="button" onClick={open} className="min-h-9 text-xs underline underline-offset-4">See the full vote</button>}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {!seasons.length && <p className="mt-2 rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-slate-300">No winner matches. Try another name or choose all seasons.</p>}
          {seasons.length > shown && <button type="button" onClick={() => setShown((n) => n + 30)} className="mt-3 h-11 rounded-lg border border-white/20 px-4 text-sm hover:bg-white/5">Show more seasons</button>}
        </div>
        <div>
          <h3 className="font-semibold">{teams ? 'Most selections' : 'Most wins'}</h3>
          <ol className="mt-1 divide-y divide-white/10 text-sm">
            {top.slice(0, 10).map((t) => (
              <li key={t.id || t.name} data-h={`win-top-${t.id || t.name}`} data-tab={tab} className="flex items-center justify-between gap-3 py-1">
                <Name w={t} />
                <span className="shrink-0 text-right tabular-nums"><span className="font-semibold">{t.id && list ? <HistoryLink href={awardHref(award, t.id)!} label={`${info.name}, ${t.name}`}>{t.count}</HistoryLink> : t.count}</span>{teams && <span className="block text-xs text-slate-400">{t.id && list && t.tiers[1] ? <HistoryLink href={awardHref(award, t.id, true)!} label={`${info.name}, ${t.name}`}>{t.tiers[1]} First Team</HistoryLink> : `${t.tiers[1]} First Team`}</span>}</span>
              </li>
            ))}
          </ol>
          {list && <p data-h="win-all" data-tab={tab} className="mt-3"><HistoryLink href={awardHref(award)!} label={info.name} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--team-accent)] px-5 text-sm font-semibold text-slate-950 hover:brightness-110">Full list: {list.title}<ArrowRight aria-hidden="true" className="size-4 shrink-0" /></HistoryLink></p>}
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-400">
        Source: <a className="underline" href={src.url} target="_blank" rel="noopener noreferrer">{src.label}</a> (checked {WINNERS_RETRIEVED}). Names through 2009–10 were checked against season rosters in the archive.
        {award === 'all-nba' && ' NBA.com misprints Richie Guerin as “Richie Griffin” for 1959–60; it is corrected here.'}
        {' '}Players are listed under the name they are best known by. A winner is listed for every season; full vote counts are loaded for only a few.
      </p>
    </section>
  )
}
