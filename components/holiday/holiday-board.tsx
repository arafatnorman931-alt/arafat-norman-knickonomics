'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { TeamLogo } from '@/components/media'
import { PANEL } from '@/components/records/panel'
import { Portrait } from '@/components/records/portrait'
import { answered, leadOf, nick, overlay, pair, recap, tip } from '@/lib/holiday/games'
import type { Holiday, Note } from '@/lib/holiday/holidays'
import type { LiveGame, LiveTeam } from '@/lib/live/nba'
import { teamTheme } from '@/lib/teams'

type Star = { id: string; name: string; ppg?: number } | null
type Stars = Record<string, Star[]>
type Other = { date: string; game: LiveGame }
const dayName = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' })
const clock = (iso: string) => new Date(iso).toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

function State({ g }: { g: LiveGame }) {
  if (g.status === 'live') return <span className="inline-flex items-center gap-2 rounded-full bg-[#c81e2b] px-3 py-1 text-base font-semibold text-white"><span aria-hidden="true" className="size-2 rounded-full bg-white motion-safe:animate-pulse" />Live, {g.clock ?? g.statusText}</span>
  if (g.status === 'final') return <span className="rounded-full bg-white/15 px-3 py-1 text-base font-semibold">{g.statusText || 'Final'}</span>
  return <span className="rounded-full border border-[var(--team-accent)] px-3 py-1 text-base font-semibold text-[var(--team-accent)]">{g.statusText === 'Postponed' ? 'Postponed' : tip(g.startUtc)}</span>
}
function Row({ t, g, other, big }: { t: LiveTeam; g: LiveGame; other: LiveTeam; big?: boolean }) {
  const lost = g.status === 'final' && (t.score ?? 0) < (other.score ?? 0)
  return (
    <div className={`flex items-center justify-between gap-3 ${lost ? 'text-slate-400' : ''}`}>
      <span className="flex min-w-0 items-center gap-3"><TeamLogo team={t.tricode} size={big ? 44 : 32} /><span className={`truncate font-bold leading-none ${big ? 'text-3xl md:text-4xl' : 'text-2xl'}`}>{nick(t)}</span>{t.wins !== null && <span className="text-base text-slate-400">{t.wins}–{t.losses}</span>}</span>
      {g.status !== 'scheduled' && <span className={`font-bold leading-none tabular-nums ${big ? 'text-5xl md:text-6xl' : 'text-4xl'}`}>{t.score ?? '—'}</span>}
    </div>
  )
}
function Quarters({ g }: { g: LiveGame }) {
  const n = Math.max(g.away.periods.length, g.home.periods.length)
  if (g.status === 'scheduled' || !n) return null
  const played = (i: number) => g.status === 'final' || i < (g.period ?? n)
  return (
    <table className="w-full max-w-xs text-base tabular-nums"><caption className="sr-only">Points by quarter</caption>
      <thead className="text-slate-400"><tr><th scope="col" className="text-left font-medium"><span className="sr-only">Team</span></th>{Array.from({ length: n }, (_, i) => <th key={i} scope="col" className="w-10 text-right font-medium">{i < 4 ? i + 1 : `OT${i > 4 ? i - 3 : ''}`}</th>)}</tr></thead>
      <tbody>{[g.away, g.home].map((t) => <tr key={t.tricode}><th scope="row" className="text-left font-medium text-slate-300">{t.tricode}</th>{Array.from({ length: n }, (_, i) => <td key={i} className="text-right">{played(i) ? t.periods[i] ?? '—' : '—'}</td>)}</tr>)}</tbody>
    </table>
  )
}
function Story({ g, note, stars, big }: { g: LiveGame; note?: Note; stars: Star[]; big?: boolean }) {
  const auto = recap(g)
  if (note) return <div><h4 className={`text-balance font-bold leading-[1.02] ${big ? 'text-3xl md:text-4xl' : 'text-2xl'}`}>{note.title}</h4>{note.lines.map((l) => <p key={l} className="mt-2 text-lg leading-snug text-slate-200">{l}</p>)}{auto && <p className="mt-2 text-lg leading-snug text-slate-200">{auto}</p>}<p className="mt-2 text-base text-slate-400">Source: <a href={note.source.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{note.source.label}</a></p></div>
  if (auto) return <p className="text-lg leading-snug text-slate-200">{auto}</p>
  const ppg = stars.filter((s): s is NonNullable<Star> => !!s?.ppg)
  return ppg.length ? <p className="text-lg leading-snug text-slate-300">{ppg.map((s) => `${s.name}, ${s.ppg!.toFixed(1)} points a game`).join('. ')}.</p> : null
}
function Faces({ g, stars, className, eager }: { g: LiveGame; stars: Star[]; className: string; eager?: boolean }) {
  const a = teamTheme(g.away.tricode).primary, b = teamTheme(g.home.tricode).primary
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ backgroundImage: `radial-gradient(80% 110% at 15% 30%, ${a}cc 0%, transparent 70%), radial-gradient(80% 110% at 85% 30%, ${b}cc 0%, transparent 70%)` }}>
      {stars.map((s, i) => s && <Portrait key={s.id} id={s.id} name={s.name} lazy={!eager} className={`!absolute bottom-0 [mask-image:linear-gradient(180deg,#000_78%,transparent)] ${eager ? `aspect-[260/200] w-[72%] ${i ? '-right-[9%]' : '-left-[9%]'}` : `h-[98%] w-[58%] ${i ? 'right-0' : 'left-0'}`}`} />)}
    </div>
  )
}
function Card({ g, h, stars, big }: { g: LiveGame; h: Holiday; stars: Star[]; big?: boolean }) {
  const s = h.games[pair(g)], note = g.status === 'final' ? s?.after : s?.before
  return (
    <article data-game={pair(g)} aria-label={`${g.away.name} at ${g.home.name}`} className={`${PANEL} h-full ${big ? 'md:grid md:grid-cols-[1.1fr_1fr]' : ''}`}>
      <Faces g={g} stars={stars} eager={big} className={big ? 'h-60 md:h-full md:min-h-[26rem]' : 'h-44'} />
      <div className={`flex flex-col gap-4 px-4 pb-5 pt-3 ${big ? 'md:justify-center md:px-7 md:py-7' : ''}`}>
        <p><State g={g} /></p>
        <div className="space-y-3"><Row t={g.away} g={g} other={g.home} big={big} /><Row t={g.home} g={g} other={g.away} big={big} /></div>
        <Quarters g={g} />
        <Story g={g} note={note} stars={stars} big={big} />
      </div>
    </article>
  )
}
function Slim({ g }: { g: LiveGame }) {
  const won = (t: LiveTeam, o: LiveTeam) => g.status === 'final' && (t.score ?? 0) > (o.score ?? 0)
  const side = (t: LiveTeam, o: LiveTeam) => <span className={`flex items-center justify-between gap-2 ${won(o, t) ? 'text-slate-400' : ''}`}><span className="flex min-w-0 items-center gap-2"><TeamLogo team={t.tricode} size={24} /><span className="truncate text-xl font-semibold leading-tight">{nick(t)}</span></span>{g.status !== 'scheduled' && <span className="text-xl font-bold tabular-nums">{t.score ?? '—'}</span>}</span>
  return <li className={`${PANEL} grid grid-cols-[1fr_6.5rem] items-center gap-3 px-3 py-3`}><span className="grid gap-1.5">{side(g.away, g.home)}{side(g.home, g.away)}</span><span className={`text-right text-base ${g.status === 'live' ? 'font-semibold text-red-300' : 'text-slate-300'}`}>{g.status === 'live' ? g.clock ?? g.statusText : g.status === 'final' || g.statusText === 'Postponed' ? g.statusText : tip(g.startUtc)}</span></li>
}

export function HolidayBoard({ h, today, games, stars, others, storedAt }: { h: Holiday; today: string; games: LiveGame[]; stars: Stars; others: Other[]; storedAt: string | null }) {
  const [fresh, setFresh] = useState<LiveGame[]>([]), [at, setAt] = useState(storedAt), [late, setLate] = useState(true)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => {
    let on = true, quick = 0
    const load = async () => {
      let wait = 5 * 60_000
      try {
        const r = await (await fetch('/api/nba/scoreboard')).json()
        if (!on) return
        if (r.data?.games) {
          const l = answered(r.data)
          // Games stay after they drop off the feed's list for the day.
          setFresh((old) => [...overlay(old, l), ...l.filter((g) => !old.some((o) => o.gameId === g.gameId))])
          if (r.fetchedAt) setAt(r.fetchedAt)
          const soon = l.some((g) => g.status === 'live' || (g.status === 'scheduled' && g.startUtc && Date.parse(g.startUtc) - Date.now() < 10 * 60_000))
          if (soon) wait = 30_000
        }
        setLate(!!r.stale || !r.data)
        // The first visitor in a while gets the last answer while a new one is fetched, so ask again at once.
        if (r.stale && quick++ < 2) wait = 4_000
      } catch { if (on) setLate(true); wait = 30_000 }
      if (on) timer.current = setTimeout(load, wait)
    }
    load()
    return () => { on = false; clearTimeout(timer.current) }
  }, [])
  const now = useMemo(() => overlay(games, fresh), [games, fresh]), lead = leadOf(now)!
  const rest = useMemo(() => { const live = overlay(others.map((o) => o.game), fresh); return others.map((o, i) => ({ date: o.date, game: live[i] })) }, [others, fresh])
  const days = [...new Set(rest.map((o) => o.date))].filter((d) => d >= today || d > h.day), past = [...new Set(rest.map((o) => o.date))].filter((d) => !days.includes(d))
  const list = (d: string) => <div key={d}><h4 className="mb-2 text-lg font-semibold">{d === today ? `Today, ${dayName(d)}` : dayName(d)}</h4><ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{rest.filter((o) => o.date === d).map((o) => <Slim key={o.game.gameId} g={o.game} />)}</ul></div>
  return (
    <div>
      <p role="status" className="mb-3 text-sm text-slate-300">{at ? `Scores last updated ${clock(at)} ET.` : ''}{late ? ' Checking for newer scores.' : ' Refreshes by itself.'} Source: <a className="underline underline-offset-2" href="https://nba.balldontlie.io/">BALLDONTLIE</a></p>
      <Card g={lead} h={h} stars={stars[pair(lead)] ?? []} big />
      <ul className="mt-4 grid gap-4 md:grid-cols-2">{now.filter((g) => g !== lead).map((g) => <li key={g.gameId}><Card g={g} h={h} stars={stars[pair(g)] ?? []} /></li>)}</ul>
      {rest.length > 0 && <div className="mt-8"><h3 className="mb-3 text-2xl font-semibold tracking-tight">{h.more}</h3><div className="grid gap-6">{[...days, ...past].map(list)}</div></div>}
      <p className="mt-4"><a href="/stats" className="inline-flex min-h-11 items-center underline underline-offset-4">Standings, leaders and the full schedule</a></p>
    </div>
  )
}
