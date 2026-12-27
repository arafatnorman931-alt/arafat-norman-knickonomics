'use client'

import { CalendarDays, ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { HistoryLink } from '@/components/records/say'
import { PANEL } from '@/components/records/panel'
import { Portrait } from '@/components/records/portrait'
import { nick, recap, tip } from '@/lib/holiday/games'
import { firstSlide, nextReel, standouts, toLine, words, type BoxLine, type Line, type Reel, type ShowDay, type ShowGame } from '@/lib/highlights/types'
import type { LiveTeam } from '@/lib/live/nba'
import { teamTheme } from '@/lib/teams'

const TURN_MS = 12_000
const NBA_CHANNEL = 'https://www.youtube.com/@NBA'
const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' })
const shift = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
const round = 'grid size-11 shrink-0 place-items-center rounded-full border border-white/30 hover:border-white disabled:opacity-30'

function State({ g }: { g: ShowGame }) {
  if (g.status === 'live') return <span className="inline-flex items-center gap-2 rounded-full bg-[#c81e2b] px-3 py-1 text-base font-semibold text-white"><span aria-hidden="true" className="size-2 rounded-full bg-white motion-safe:animate-pulse" />Live, {g.clock ?? g.statusText}</span>
  if (g.status === 'final') return <span className="rounded-full bg-white/15 px-3 py-1 text-base font-semibold">{g.statusText || 'Final'}</span>
  return <span className="rounded-full border border-white/40 px-3 py-1 text-base font-semibold">{g.statusText === 'Postponed' ? 'Postponed' : `Upcoming, ${tip(g.startUtc)}`}</span>
}
/** The sharp thumbnail does not exist for every video. YouTube then sends a tiny grey one, so the smaller size is used. */
function Thumb({ id, eager }: { id: string; eager: boolean }) {
  const [small, setSmall] = useState(false), ref = useRef<HTMLImageElement>(null)
  const check = (i: HTMLImageElement | null) => { if (i?.complete && i.naturalWidth > 0 && i.naturalWidth <= 120) setSmall(true) }
  useEffect(() => check(ref.current), [])
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src={`https://i.ytimg.com/vi/${id}/${small ? 'hqdefault' : 'maxresdefault'}.jpg`} alt="" loading={eager ? undefined : 'lazy'} onLoad={(e) => check(e.currentTarget)} onError={() => setSmall(true)} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none" />
}
type Face = { id: string; name: string; text: string; team: string }
/** Each team's best player, away first: tonight's lines once they are in, his season before that. */
function facesOf(g: ShowGame, rows: Line[] | null): (Face | null)[] {
  const best = rows ? standouts(rows) : []
  return [g.away, g.home].map((t, i) => {
    const l = best.find((x) => x.team === t.tricode && x.id), s = g.stars[i]
    if (l) return { id: String(l.id), name: l.name, text: words(l), team: t.tricode }
    return s && { id: s.id, name: s.name, text: `${s.ppg.toFixed(1)} points a game${g.status === 'scheduled' && !s.sure ? '. Expected to play' : ''}`, team: t.tricode }
  })
}
function Screen({ g, faces, near, here, playing, onPlay, onStop, old }: { g: ShowGame; faces: (Face | null)[]; /** On screen or one turn away, so big photos load only when needed. */ near: boolean; here: boolean; playing: Reel | null; onPlay: (r: Reel) => void; onStop: () => void; old: boolean }) {
  const a = teamTheme(g.away.tricode).primary, b = teamTheme(g.home.tricode).primary
  return (
    <div className="relative aspect-video w-full overflow-hidden bg-black" style={{ backgroundImage: `linear-gradient(105deg, ${a} 0%, #07090d 50%, ${b} 100%)` }}>
      {playing && here ? (
        <>
          <iframe src={`https://www.youtube-nocookie.com/embed/${playing.id}?autoplay=1&rel=0&playsinline=1`} title={playing.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="absolute inset-0 h-full w-full" />
          <button type="button" onClick={onStop} aria-label="Close the video" className="absolute right-2 top-2 grid size-11 place-items-center rounded-full bg-black/80 text-white hover:bg-black"><X aria-hidden="true" className="size-5" /></button>
        </>
      ) : g.video ? (
        <button type="button" onClick={() => onPlay(g.video!)} className="group absolute inset-0 h-full w-full"><Thumb id={g.video.id} eager={here} /><span className="absolute inset-0 grid place-items-center"><span className="grid size-16 place-items-center rounded-full bg-black/75 ring-2 ring-white md:size-20"><Play aria-hidden="true" className="ml-1 size-7 fill-white md:size-9" /></span></span><span className="sr-only">Play video: {g.video.title}</span></button>
      ) : (
        <div className={`absolute inset-0 flex flex-col items-center gap-3 px-4 pb-3 text-center md:pb-5 ${faces.some(Boolean) ? 'justify-end' : 'justify-center'}`}>
          {faces.some(Boolean) ? faces.map((f, i) => <span key={i} className="contents">{f ? near && <Portrait id={f.id} name={f.name} className={`!absolute bottom-0 h-[94%] w-[58%] [mask-image:linear-gradient(180deg,#000_72%,transparent)] ${i ? '-right-[4%]' : '-left-[4%]'}`} /> : null}<span className={`absolute top-3 md:top-5 ${i ? 'right-3 md:right-5' : 'left-3 md:left-5'}`}><TeamLogo team={(i ? g.home : g.away).tricode} size={44} /></span></span>)
            : <span className="flex items-center gap-6 md:gap-12"><TeamLogo team={g.away.tricode} size={84} /><TeamLogo team={g.home.tricode} size={84} /></span>}
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/85 to-transparent" />
          <p className="relative text-xl font-bold leading-tight md:text-3xl">{g.status === 'final' ? (old ? 'No highlights on file' : 'Highlights coming soon') : g.status === 'live' ? 'Game in progress' : g.statusText === 'Postponed' ? 'Postponed' : `Tips off at ${tip(g.startUtc)}`}</p>
          {g.status === 'final' && old && <a href={`${NBA_CHANNEL}/search?query=${encodeURIComponent(`${nick(g.away)} at ${nick(g.home)} full game highlights`)}`} target="_blank" rel="noreferrer" className="relative inline-flex min-h-11 items-center text-lg underline underline-offset-4">Search the NBA’s channel</a>}
        </div>
      )}
    </div>
  )
}
function Score({ t, o, g }: { t: LiveTeam; o: LiveTeam; g: ShowGame }) {
  const lost = g.status === 'final' && (t.score ?? 0) < (o.score ?? 0)
  return <div className={`flex items-center justify-between gap-3 ${lost ? 'text-slate-400' : ''}`}><span className="flex min-w-0 items-center gap-3"><TeamLogo team={t.tricode} size={40} /><span className="truncate text-3xl font-bold leading-none">{nick(t)}</span></span>{g.status !== 'scheduled' && <span className="text-5xl font-bold leading-none tabular-nums">{t.score ?? '—'}</span>}</div>
}
type Boxes = Record<string, BoxLine[]> | null | undefined
function Info({ g, faces, rows, late, open, onBox, onPlay }: { g: ShowGame; faces: (Face | null)[]; rows: Line[] | null; late: boolean; open: boolean; onBox: () => void; onPlay: (r: Reel) => void }) {
  const best = rows ? standouts(rows) : [], line = recap(g)
  return (
    <div className="flex flex-1 flex-col gap-4 px-4 py-4 md:px-6 lg:py-6">
      <p><State g={g} /></p>
      <div className="space-y-3"><Score t={g.away} o={g.home} g={g} /><Score t={g.home} o={g.away} g={g} /></div>
      {g.note && <p className="text-xl font-semibold leading-snug">{g.note.title}. <a href={g.note.source.url} target="_blank" rel="noreferrer" className="text-base font-normal text-slate-400 underline underline-offset-2">{g.note.source.label}</a></p>}
      {best.length > 0 ? <ul aria-label="Standout performances" className="space-y-2.5">{best.map((l) => <li key={l.name + l.team} className="flex items-center gap-3"><PlayerHeadshot id={l.id ? `nba-${l.id}` : l.name} nbaId={l.id || null} name={l.name} team={l.team} size={46} /><span className="min-w-0"><span className="block truncate text-xl font-semibold leading-tight">{l.id ? <a href={`/player/${l.id}`} className="hover:underline">{l.name}</a> : l.name}</span><span className="block text-lg leading-tight text-slate-300">{words(l)}</span></span></li>)}</ul>
        : faces.some(Boolean) && (g.video
          ? <ul aria-label="Best players" className="space-y-2.5">{faces.map((f) => f && <li key={f.id} className="flex items-center gap-3"><PlayerHeadshot id={`nba-${f.id}`} nbaId={Number(f.id)} name={f.name} team={f.team} size={46} /><span className="min-w-0"><a href={`/player/${f.id}`} className="block truncate text-xl font-semibold leading-tight hover:underline">{f.name}</a><span className="block text-lg leading-tight text-slate-300">{f.text}</span></span></li>)}</ul>
          : <ul aria-label="Best players" className="grid grid-cols-2 gap-4">{faces.map((f, i) => f && <li key={f.id} className={i ? 'col-start-2 text-right lg:text-left' : ''}><a href={`/player/${f.id}`} className="block text-balance text-xl font-semibold leading-tight hover:underline">{f.name}</a><span className="mt-1 block text-pretty text-lg leading-tight text-slate-300">{f.text}</span></li>)}</ul>)}
      {best.length === 0 && !g.note && line && <p className="text-lg leading-snug text-slate-200">{line}</p>}
      {g.records.length > 0 && <ul aria-label="Records and milestones" className="space-y-1.5 border-t border-white/10 pt-3">{g.records.map((r) => <li key={r.id + r.title} className="text-lg leading-snug"><HistoryLink href={r.href} label={r.title} className="text-[var(--team-accent)] underline decoration-white/30 underline-offset-4 hover:decoration-white">{r.title}</HistoryLink></li>)}</ul>}
      <p className="mt-auto flex flex-wrap gap-2.5 pt-1">
        {rows && <button type="button" onClick={onBox} aria-expanded={open} className="min-h-11 rounded-md border border-white/40 px-4 text-lg font-semibold hover:border-white">{open ? 'Hide box score' : 'Box score'}</button>}
        {g.extended && <button type="button" onClick={() => onPlay(g.extended!)} className="min-h-11 rounded-md border border-white/40 px-4 text-lg font-semibold hover:border-white">Extended highlights</button>}
      </p>
      {g.status === 'final' && late && <p className="text-base text-slate-400">Player stats arrive soon after the game, or by the next morning.</p>}
    </div>
  )
}
function Box({ g, rows }: { g: ShowGame; rows: Line[] }) {
  return (
    <div className={`${PANEL} mt-4 space-y-6 px-3 py-4 sm:px-5`}>
      {[g.away, g.home].map((t) => <div key={t.tricode} className="overflow-x-auto"><h4 className="mb-2 flex items-center gap-2 text-2xl font-bold"><TeamLogo team={t.tricode} size={28} />{nick(t)} {t.score}</h4>
        <table className="w-full min-w-[640px] text-lg tabular-nums"><caption className="sr-only">{t.name} box score</caption><thead className="text-base text-slate-400"><tr>{['Player', 'Min', 'Pts', 'Reb', 'Ast', 'Stl', 'Blk', 'TO', 'FG', '3P', 'FT'].map((h, i) => <th key={h} scope="col" className={`py-1 font-medium ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
          <tbody>{rows.filter((l) => l.team === t.tricode).map((l) => <tr key={l.name} className="border-t border-white/10"><th scope="row" className="whitespace-nowrap py-1.5 pr-3 text-left font-semibold">{l.id ? <a href={`/player/${l.id}`} className="hover:underline">{l.name}</a> : l.name}{l.start && <span className="ml-1.5 hidden text-sm font-normal text-slate-400 sm:inline">starter</span>}</th><td className="text-right">{l.min}</td><td className="text-right font-bold">{l.pts}</td>{[l.trb, l.ast, l.stl, l.blk, l.tov].map((v, i) => <td key={i} className="text-right">{v}</td>)}{[[l.fg, l.fga], [l.tp, l.tpa], [l.ft, l.fta]].map(([m, a], i) => <td key={i} className="pl-2 text-right">{m}–{a}</td>)}</tr>)}</tbody></table></div>)}
      <p className="text-base text-slate-400">Box scores: <a className="underline" href="https://github.com/sportsdataverse/hoopR-nba-data" target="_blank" rel="noreferrer">SportsDataverse (CC BY 4.0)</a>, and <a className="underline" href="https://highlightly.net/nba-api/" target="_blank" rel="noreferrer">Highlightly</a> on the night of the game. Standouts are ranked by game score, and each team’s best is always shown.</p>
    </div>
  )
}

export function Highlights({ today, days, first, stats }: { today: string; days: string[]; first: ShowDay; /** Box scores are on file through this day. */ stats: string }) {
  const [date, setDate] = useState(first.date), [show, setShow] = useState<ShowDay | null>(first), [failed, setFailed] = useState(false)
  const [at, setAt] = useState(() => firstSlide(first.games)), [auto, setAuto] = useState(false), [playing, setPlaying] = useState<Reel | null>(null), [open, setOpen] = useState(false)
  const [boxes, setBoxes] = useState<Record<string, Boxes>>({})
  const track = useRef<HTMLUListElement>(null), strip = useRef<HTMLUListElement>(null), stage = useRef<HTMLDivElement>(null), hold = useRef(false), touched = useRef(false), playRef = useRef(false)
  playRef.current = !!playing
  const games = useMemo(() => show?.games ?? [], [show]), g = games[at], recent = date === today || date === shift(today, -1)
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const go = useCallback((i: number, jump = false) => { const el = track.current; if (el) el.scrollTo({ left: i * el.clientWidth, behavior: jump || calm() ? 'auto' : 'smooth' }) }, [])
  useEffect(() => { setAuto(!calm()) }, [])

  // Scores and new videos. Often while games are on or a reel is due, seldom otherwise.
  useEffect(() => {
    let on = true, timer: ReturnType<typeof setTimeout> | undefined, quick = 0, last = date === first.date ? firstSlide(first.games) : -1
    const load = async () => {
      let wait = 30 * 60_000
      try {
        const r = await fetch(`/api/highlights/${date}`); if (!r.ok) throw new Error(String(r.status))
        const d = await r.json() as ShowDay & { stale?: boolean }; if (!on) return
        setFailed(false); setShow(d)
        // The slide stays where the visitor left it. Before that it opens on the newest reel.
        const i = firstSlide(d.games), move = last < 0 || (i !== last && !touched.current && !playRef.current)
        if (move) { setAt(i); requestAnimationFrame(() => go(i, last < 0)) }
        last = i
        if (recent) wait = d.stale && quick++ < 2 ? 4_000 : d.games.some((x) => x.status === 'live') ? 30_000 : d.games.some((x) => x.status === 'final' && !x.video) ? 2 * 60_000 : 5 * 60_000
      } catch { if (on) { setFailed(true); wait = 60_000 } }
      if (on) timer = setTimeout(load, wait)
    }
    load(); return () => { on = false; clearTimeout(timer) }
  }, [date, recent, first, go])
  useEffect(() => {
    if (date in boxes || date > stats) return
    let on = true; fetch(`/boxes/${date}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => on && setBoxes((b) => ({ ...b, [date]: j }))); return () => { on = false }
  }, [date, stats, boxes])
  // Opens on the right slide without a visible jump, and again when the screen turns.
  const atRef = useRef(at); atRef.current = at
  useEffect(() => { go(atRef.current, true); const f = () => go(atRef.current, true); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [go])
  useEffect(() => { const s = strip.current, c = s?.children[at] as HTMLElement | undefined; if (s && c) s.scrollTo({ left: c.offsetLeft - (s.clientWidth - c.clientWidth) / 2, behavior: calm() ? 'auto' : 'smooth' }) }, [at, date])

  // Read through a ref, so a score update does not restart the count.
  const list = useRef(games); list.current = games
  // Turns to the next reel while the section is on screen and nobody is watching or using it.
  useEffect(() => {
    if (!auto || playing || open) return
    let seen = false; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting }, { threshold: 0.4 }); if (stage.current) io.observe(stage.current)
    const id = setInterval(() => { const n = nextReel(list.current, at); if (seen && !hold.current && !document.hidden && n !== null) go(n) }, TURN_MS)
    return () => { clearInterval(id); io.disconnect() }
  }, [auto, playing, open, at, go])

  const pick = (d: string) => { if (!d || d === date) return; touched.current = false; setPlaying(null); setOpen(false); setAt(0); setShow(null); setFailed(false); setDate(d) }
  const use = (i: number) => { touched.current = true; setPlaying(null); go((i + games.length) % games.length) }
  const before = days.findLast((d) => d < date), after = days.find((d) => d > date), yesterday = shift(today, -1)
  const rowsFor = (id: string) => { const l = boxes[date]?.[id]; return l ? l.map(toLine) : null }
  const tab = (d: string, label: string) => <button type="button" onClick={() => pick(d)} aria-pressed={date === d} className={`min-h-11 rounded-full px-4 text-base font-semibold ${date === d ? 'bg-[var(--team-accent)] text-slate-950' : 'border border-white/30 hover:border-white'}`}>{label}</button>
  const rows = g ? rowsFor(g.gameId) : null
  return (
    <section data-h="highlights" aria-labelledby="hl-h" className="mb-14">
      <h2 id="hl-h" className="text-3xl font-black tracking-tight md:text-5xl">Game Highlights</h2>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {tab(today, 'Today')}{tab(yesterday, 'Yesterday')}
        <span className="flex items-center gap-2"><button type="button" className={round} aria-label="Previous game day" disabled={!before} onClick={() => pick(before!)}><ChevronLeft aria-hidden="true" className="size-5" /></button>
          <label className="relative flex min-h-11 items-center gap-2 rounded-full border border-white/30 px-3 focus-within:border-white hover:border-white"><CalendarDays aria-hidden="true" className="size-4 shrink-0" /><span className="sr-only">Choose a date</span><input type="date" value={date} min={days[0]} max={days[days.length - 1]} onChange={(e) => { const d = e.target.value; if (d >= days[0] && d <= days[days.length - 1]) pick(d) }} className="min-h-11 bg-transparent text-base outline-none [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0" /></label>
          <button type="button" className={round} aria-label="Next game day" disabled={!after} onClick={() => pick(after!)}><ChevronRight aria-hidden="true" className="size-5" /></button></span>
      </div>
      <p className="mt-3 text-lg text-slate-200" aria-live="polite">{longDate(date)}{show ? `, ${games.length || 'no'} ${games.length === 1 ? 'game' : 'games'}` : ''}</p>
      {!show ? <div className={`${PANEL} mt-3 grid aspect-video place-items-center text-xl text-slate-300 lg:aspect-[2.6]`}>{failed ? (days.includes(date) ? 'These games did not load. Trying again.' : 'No games on this date.') : 'Loading games'}</div>
        : !g ? <div className={`${PANEL} mt-3 grid min-h-48 place-items-center text-xl text-slate-300`}>No games on this date.</div> : (
        <div onMouseEnter={() => { hold.current = true }} onMouseLeave={() => { hold.current = false }} onFocus={() => { hold.current = true }} onBlur={() => { hold.current = false }}>
          <div ref={stage} role="group" aria-roledescription="carousel" aria-label="Games" className={`${PANEL} mt-3`}>
            <ul ref={track} onPointerDown={() => { touched.current = true }} onScroll={(e) => { const w = e.currentTarget.clientWidth, i = Math.round(e.currentTarget.scrollLeft / w); if (i !== at && games[i] && Math.abs(e.currentTarget.scrollLeft - i * w) < w * 0.2) { setAt(i); setPlaying(null); setOpen(false) } }} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {games.map((x, i) => <li key={x.gameId} inert={i !== at} aria-roledescription="slide" aria-label={`${x.away.name} at ${x.home.name}`} data-highlight={x.gameId} className="flex w-full shrink-0 snap-center snap-always flex-col lg:grid lg:grid-cols-[1.75fr_1fr]" style={{ backgroundImage: `radial-gradient(80% 90% at 100% 0%, ${teamTheme(x.home.tricode).primary}55 0%, transparent 70%), radial-gradient(80% 90% at 0% 100%, ${teamTheme(x.away.tricode).primary}55 0%, transparent 70%)` }}>
                <div className="lg:self-center"><Screen g={x} faces={facesOf(x, rowsFor(x.gameId))} near={Math.abs(i - at) < 2} here={i === at} playing={playing} onPlay={(r) => { touched.current = true; setPlaying(r) }} onStop={() => setPlaying(null)} old={date < yesterday} /></div>
                <Info g={x} faces={facesOf(x, rowsFor(x.gameId))} rows={rowsFor(x.gameId)} late={date > stats} open={open && i === at} onBox={() => { touched.current = true; setOpen(!open) }} onPlay={(r) => { touched.current = true; setPlaying(r) }} />
              </li>)}
            </ul>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button type="button" className={round} aria-label="Previous game" disabled={games.length < 2} onClick={() => use(at - 1)}><ChevronLeft aria-hidden="true" className="size-5" /></button>
            <ul ref={strip} aria-label="Choose a game" className="relative flex min-w-0 flex-1 gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{games.map((x, i) => <li key={x.gameId} className="shrink-0"><button type="button" onClick={() => use(i)} aria-current={i === at ? 'true' : undefined} aria-label={`${nick(x.away)} at ${nick(x.home)}`} className={`grid min-h-14 grid-cols-[auto_auto] items-center gap-x-2 rounded-md border bg-[#07090d] px-3 py-1.5 text-left text-base tabular-nums [font-family:var(--font-condensed),var(--font-geist-sans)] ${i === at ? 'border-white' : 'border-white/15 hover:border-white/50'}`}>
              <span className="grid gap-1"><span className="flex items-center gap-1.5"><TeamLogo team={x.away.tricode} size={18} /><b className="font-semibold">{x.away.tricode}</b>{x.status !== 'scheduled' && x.away.score}</span><span className="flex items-center gap-1.5"><TeamLogo team={x.home.tricode} size={18} /><b className="font-semibold">{x.home.tricode}</b>{x.status !== 'scheduled' && x.home.score}</span></span>
              <span className={`flex items-center gap-1 text-sm ${x.status === 'live' ? 'font-semibold text-red-300' : 'text-slate-400'}`}>{x.status === 'live' ? 'Live' : x.status === 'final' ? 'Final' : x.statusText === 'Postponed' ? 'Postponed' : tip(x.startUtc).replace(' ET', '')}{x.video && <Play aria-hidden="true" className="size-3 fill-current" />}</span></button></li>)}</ul>
            <button type="button" className={round} aria-label="Next game" disabled={games.length < 2} onClick={() => use(at + 1)}><ChevronRight aria-hidden="true" className="size-5" /></button>
            <button type="button" className={round} aria-label={auto ? 'Stop the games from changing' : 'Change games by themselves'} onClick={() => setAuto(!auto)}>{auto ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}</button>
          </div>
          {open && rows && <Box g={g} rows={rows} />}
        </div>
      )}
      <p className="mt-3 text-xs text-slate-400">Videos play from the <a className="underline" href={NBA_CHANNEL} target="_blank" rel="noreferrer">NBA’s official YouTube channel</a>. Scores: <a className="underline" href="https://nba.balldontlie.io/">BALLDONTLIE</a>. Dates and times are Eastern.{failed && show ? ' The last check did not answer, so this may be behind.' : ''}</p>
    </section>
  )
}
