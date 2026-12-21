'use client'

import { useCallback, useEffect, useState } from 'react'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { DataStamp } from '@/components/data/data-stamp'
import { Leaderboards } from '@/components/league/leaderboards'
import { Standings } from '@/components/league/standings'
import { CURRENT } from '@/lib/shooting/data'
import { LAB_ROWS, LAB_SNAPSHOT } from '@/lib/analytics-lab/data'
import { DELAYED_AFTER_MS, isDelayed, type BoxScore, type Envelope, type LiveGame, type ScheduledGame } from '@/lib/live/nba'

type Resp<T> = Omit<Envelope<T | null>, 'fetchedAt'> & { fetchedAt: string | null }
const LIVE_POLL_MS = 30_000
const IDLE_POLL_MS = 5 * 60_000

function Freshness({ fetchedAt, stale, error, maxAge = DELAYED_AFTER_MS }: { fetchedAt: string | null; stale: boolean; error?: string; maxAge?: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15_000)
    return () => clearInterval(t)
  }, [])
  if (!fetchedAt) return <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-2 py-0.5 text-[11px] text-amber-200">Unavailable{error ? `: ${error}` : ''}</span>
  const delayed = stale || isDelayed(fetchedAt, now, maxAge)
  return (
    <span className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
      Last successful update {new Date(fetchedAt).toLocaleTimeString()}
      <span className={`rounded-full border px-2 py-0.5 text-[11px] ${delayed ? 'border-amber-300/40 bg-amber-300/10 text-amber-200' : 'border-emerald-300/40 bg-emerald-300/10 text-emerald-200'}`}>
        {delayed ? `Delayed${stale && error ? ' (source unreachable; showing last good data)' : ''}` : 'Live'}
      </span>
    </span>
  )
}

function GameCard({ g, onOpen, open }: { g: LiveGame; onOpen: () => void; open: boolean }) {
  const start = g.startUtc ? new Date(g.startUtc).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : ''
  const row = (t: LiveGame['home']) => (
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-2"><TeamLogo team={t.tricode} size={24} /><span className="font-medium">{t.tricode}</span><span className="text-xs text-slate-400">{t.wins !== null ? `${t.wins}-${t.losses}` : ''}</span></span>
      <span className="text-lg font-bold tabular-nums">{g.status === 'scheduled' ? '' : t.score ?? '—'}</span>
    </div>
  )
  return (
    <li className="rounded-xl border border-white/10 bg-white/5 p-3">
      <p className="mb-2 flex items-center justify-between text-xs">
        <span className={g.status === 'live' ? 'font-semibold text-red-300' : 'text-slate-400'}>{g.status === 'live' ? `● ${g.statusText}` : g.status === 'final' ? g.statusText : start || g.statusText}</span>
        {g.status !== 'scheduled' && (
          <button type="button" onClick={onOpen} aria-expanded={open} className="min-h-9 rounded-full border border-white/20 px-3 hover:border-[var(--team-accent)]">{open ? 'Hide box score' : 'Box score'}</button>
        )}
      </p>
      <div className="space-y-1">{row(g.away)}{row(g.home)}</div>
    </li>
  )
}

function BoxScoreView({ gameId }: { gameId: string }) {
  const [resp, setResp] = useState<Resp<BoxScore> | null>(null)
  useEffect(() => {
    let alive = true
    const load = () => fetch(`/api/nba/boxscore/${gameId}`).then((r) => r.json()).then((j) => alive && setResp(j)).catch(() => alive && setResp({ data: null, fetchedAt: null, source: '', stale: true, error: 'Network error' }))
    load()
    const t = setInterval(load, LIVE_POLL_MS)
    return () => { alive = false; clearInterval(t) }
  }, [gameId])
  if (!resp) return <p className="text-sm text-slate-400">Loading box score…</p>
  if (!resp.data) return <Freshness fetchedAt={null} stale error={resp.error} />
  const box = resp.data
  return (
    <div className="space-y-4">
      <Freshness fetchedAt={resp.fetchedAt} stale={resp.stale} error={resp.error} />
      {[box.away, box.home].map((t) => (
        <div key={t.tricode} className="overflow-x-auto">
          <h4 className="mb-1 flex items-center gap-2 font-semibold"><TeamLogo team={t.tricode} size={20} />{t.name} {t.score ?? ''}</h4>
          <table className="w-full min-w-[720px] text-sm">
            <caption className="sr-only">{t.name} box score</caption>
            <thead className="text-xs uppercase text-slate-400">
              <tr className="border-b border-white/10">{['Player', 'MIN', 'PTS', 'REB', 'AST', 'STL', 'BLK', 'TO', 'FG', '3P', 'FT', '+/-'].map((h) => <th key={h} scope="col" className={`py-1 ${h === 'Player' ? 'text-left' : 'text-right'}`}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {t.players.filter((p) => p.played).map((p) => (
                <tr key={`${p.personId}-${p.name}`} className="border-b border-white/5">
                  <td className="py-1"><span className="flex items-center gap-2"><PlayerHeadshot id={p.personId ? `nba-${p.personId}` : p.name} name={p.name} team={t.tricode} nbaId={p.personId} size={30}/><span>{p.name}{p.starter ? <span className="ml-1 text-[10px] text-slate-400">{p.position}</span> : ''}</span></span></td>
                  <td className="text-right tabular-nums">{p.minutes ?? '—'}</td>
                  <td className="text-right font-semibold tabular-nums">{p.pts ?? '—'}</td>
                  <td className="text-right tabular-nums">{p.reb ?? '—'}</td>
                  <td className="text-right tabular-nums">{p.ast ?? '—'}</td>
                  <td className="text-right tabular-nums">{p.stl ?? '—'}</td>
                  <td className="text-right tabular-nums">{p.blk ?? '—'}</td>
                  <td className="text-right tabular-nums">{p.tov ?? '—'}</td>
                  <td className="text-right tabular-nums">{p.fgm ?? '—'}-{p.fga ?? '—'}</td>
                  <td className="text-right tabular-nums">{p.tpm ?? '—'}-{p.tpa ?? '—'}</td>
                  <td className="text-right tabular-nums">{p.ftm ?? '—'}-{p.fta ?? '—'}</td>
                  <td className="text-right tabular-nums">{p.plusMinus ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  )
}

type Play = { order: number; period: string; clock: string; text: string; home: number | null; away: number | null; scoring: boolean; team: string }
function PlaysView({ gameId }: { gameId: string }) {
  const [resp, setResp] = useState<Resp<Play[]> | null>(null)
  useEffect(() => {
    let alive = true
    const load = () => fetch(`/api/nba/plays/${gameId}`).then((r) => r.json()).then((j) => alive && setResp(j)).catch(() => alive && setResp({ data: null, fetchedAt: null, source: '', stale: true, error: 'network error' }))
    load()
    const t = setInterval(load, LIVE_POLL_MS)
    return () => { alive = false; clearInterval(t) }
  }, [gameId])
  return (
    <div className="mt-4 border-t border-white/10 pt-3">
      <h4 className="mb-2 font-semibold">Play-by-play</h4>
      {!resp ? <p className="text-sm text-slate-400">Loading plays…</p> : <Freshness fetchedAt={resp.fetchedAt} stale={resp.stale} error={resp.error} />}
      {resp?.data && <ol className="mt-2 max-h-96 divide-y divide-white/5 overflow-y-auto text-sm">{resp.data.map((p) => <li key={p.order} className="grid grid-cols-[4.5rem_minmax(0,1fr)_4rem] gap-2 py-1.5"><span className="text-xs text-slate-400">{p.period} {p.clock}</span><span className={p.scoring ? 'font-medium' : 'text-slate-300'}>{p.text}</span><span className="text-right tabular-nums">{p.away ?? '—'}-{p.home ?? '—'}</span></li>)}</ol>}
    </div>
  )
}

export function StatsCenter() {
  const [scores, setScores] = useState<Resp<{ gameDate: string | null; games: LiveGame[] }> | null>(null)
  const [schedule, setSchedule] = useState<Resp<ScheduledGame[]> | null>(null)
  const [openGame, setOpenGame] = useState<string | null>(null)

  const loadScores = useCallback(async () => {
    try {
      setScores(await (await fetch('/api/nba/scoreboard')).json())
    } catch {
      setScores((s) => s ?? { data: null, fetchedAt: null, source: '', stale: true, error: 'Network error' })
    }
  }, [])

  useEffect(() => {
    loadScores()
    fetch('/api/nba/schedule').then((r) => r.json()).then(setSchedule).catch(() => setSchedule({ data: null, fetchedAt: null, source: '', stale: true, error: 'Network error' }))
  }, [loadScores])

  const anyLive = scores?.data?.games.some((g) => g.status === 'live') ?? false
  useEffect(() => {
    const t = setInterval(loadScores, anyLive ? LIVE_POLL_MS : IDLE_POLL_MS)
    return () => clearInterval(t)
  }, [anyLive, loadScores])

  return (
    <div className="flex flex-col gap-6">
      <DataStamp ids={['scores', 'standings', 'season-stats', 'advanced']} />
      <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6" aria-labelledby="scores-h">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="scores-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Scores{scores?.data?.gameDate ? ` · ${scores.data.gameDate}` : ''}</h2>
          {scores && <Freshness fetchedAt={scores.fetchedAt} stale={scores.stale} error={scores.error} maxAge={anyLive ? DELAYED_AFTER_MS : 2 * IDLE_POLL_MS} />}
        </div>
        {!scores ? <p className="mt-3 text-sm text-slate-400">Loading…</p> : !scores.data ? (
          <p className="mt-3 text-sm text-slate-300">Live scores are unavailable right now. Nothing is shown rather than old or guessed scores. Check <a href="https://sleeper.com/" target="_blank" rel="noreferrer" className="underline">Sleeper</a> or <a href="https://www.realapp.com/" target="_blank" rel="noreferrer" className="underline">Real</a> independently for live coverage.</p>
        ) : scores.data.games.length === 0 ? (
          <p className="mt-3 text-sm text-slate-300">No games today.</p>
        ) : (
          <>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {scores.data.games.map((g) => <GameCard key={g.gameId} g={g} open={openGame === g.gameId} onOpen={() => setOpenGame((o) => (o === g.gameId ? null : g.gameId))} />)}
            </ul>
            {openGame && <div className="mt-4 rounded-xl border border-white/10 p-3"><BoxScoreView gameId={openGame} /><PlaysView gameId={openGame} /></div>}
          </>
        )}
        <p className="mt-3 text-xs text-slate-400">Source: <a className="underline" href="https://nba.balldontlie.io/">BALLDONTLIE NBA API</a>. Refreshes every 30 seconds during live games, every 5 minutes otherwise.</p>
      </section>

      <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6" aria-labelledby="sched-h">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="sched-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Next 7 days</h2>
          {schedule && <Freshness fetchedAt={schedule.fetchedAt} stale={schedule.stale} error={schedule.error} maxAge={3 * 3_600_000} />}
        </div>
        {!schedule ? <p className="mt-3 text-sm text-slate-400">Loading…</p> : !schedule.data ? (
          <p className="mt-3 text-sm text-slate-300">Schedule unavailable right now.</p>
        ) : (
          <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
            {schedule.data.slice(0, 40).map((g) => (
              <li key={g.gameId} className="flex items-center gap-2 border-b border-white/5 py-1.5">
                <span className="w-32 shrink-0 text-xs text-slate-400">{g.startUtc ? new Date(g.startUtc).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''}</span>
                <TeamLogo team={g.away} size={18} />{g.away} @ <TeamLogo team={g.home} size={18} />{g.home}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6" aria-labelledby="stand-h">
        <h2 id="stand-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Standings</h2>
        <Standings />
      </section>

      <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6" aria-labelledby="lead-h">
        <h2 id="lead-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>{CURRENT.season} leaders</h2>
        <div className="mt-3"><Leaderboards /></div>
      </section>

      <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-4 text-sm text-slate-300 md:p-6" aria-labelledby="sample-h">
        <h2 id="sample-h" className="text-lg font-semibold text-white">Checked player box-score sample</h2>
        <p className="mt-2">Individually verified regular-season totals matching the {LAB_SNAPSHOT.season} snapshot. This is a selected player sample, not a league leaderboard or live feed.</p>
        {LAB_ROWS.filter(r=>r.season===LAB_SNAPSHOT.season&&r.checkedSource).length===0?<p className="mt-2 text-amber-200">No individually checked sample matches the latest snapshot.</p>:<div className="mt-3 overflow-x-auto"><table className="w-full min-w-[620px] text-right"><thead className="text-slate-400"><tr><th className="p-2 text-left">Player</th>{['GP','PPG','RPG','APG','SPG','BPG','Source'].map(t=><th className="p-2" key={t}>{t}</th>)}</tr></thead><tbody>{LAB_ROWS.filter(r=>r.season===LAB_SNAPSHOT.season&&r.checkedSource).map(r=><tr className="border-t border-white/10" key={r.playerId}><td className="p-2 text-left"><span className="flex items-center gap-2"><PlayerHeadshot id={r.playerId} name={r.name} team={r.team} nbaId={r.nbaId} size={32}/>{r.name}</span></td><td className="p-2">{r.g}</td>{[r.pts,r.trb,r.ast,r.stl,r.blk].map((n,i)=><td className="p-2 tabular-nums" key={i}>{n==null?'—':(n/r.g).toFixed(1)}</td>)}<td className="p-2"><a href={r.checkedSource!.url} target="_blank" rel="noreferrer" className="underline">{r.checkedAsOf}</a></td></tr>)}</tbody></table></div>}
        <p className="mt-3"><a href="/analytics-lab" className="underline">Explore advanced metrics, team rankings, contract efficiency and trends in the Analytics Lab.</a></p>
      </section>

      <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-4 text-sm text-slate-300 md:p-6" aria-labelledby="soon-h">
        <h2 id="soon-h" className="text-lg font-semibold text-white">Further historical research</h2>
        <p className="mt-2">
          Career milestones, all-time lists and 30- to 70-point game lists need historical game logs that no permitted source here provides. For those, use <a href="https://www.sports-reference.com/stathead/basketball/" target="_blank" rel="noreferrer" className="underline">Stathead Basketball</a> for historical searches and <a href="https://www.basketball-reference.com/" target="_blank" rel="noreferrer" className="underline">Basketball-Reference</a> for player and team records.
        </p>
      </section>
    </div>
  )
}

