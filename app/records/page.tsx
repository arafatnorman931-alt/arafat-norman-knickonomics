import type { Metadata } from 'next'
import Link from 'next/link'
import { TeamLogo } from '@/components/media'
import { DataStamp } from '@/components/data/data-stamp'
import { Pager, control, one, pageOf, submit } from '@/components/history/controls'
import { LeaderPoster } from '@/components/records/leader-poster'
import { AwardRaces, RaceStrip, RecordRaces } from '@/components/records/races'
import { UniqueSeasons } from '@/components/records/unique-seasons'
import { RecordCard } from '@/components/records/record-card'
import { seasonLabel } from '@/lib/history/engine'
import { nameOf } from '@/lib/history/store'
import { easternDate } from '@/lib/live/nba'
import { fold } from '@/lib/players/search.mjs'
import { ARCHIVE, EVENTS, NEAR, NOW, TEAM_EVENTS, eventCard, inSection, nearCard, onThisDay } from '@/lib/records/store'
import { CAT_FILTERS, SECTIONS, TYPES, longDay, type Card, type Section } from '@/lib/records/words'
import { MAIN, POSTER_VIEWS, posters, type PosterView } from '@/lib/records/posters'
import { HistoryLink } from '@/components/records/say'
import { teamStory } from '@/lib/records/stories'
import { TEAM_NOW } from '@/lib/salary/team-names'

export const metadata: Metadata = { title: 'NBA Records and Milestones | A Basketball Omnia', description: 'Every record, milestone and all-time ranking change since 2001–02, found automatically from box scores, plus what is about to happen.' }
type Search = Record<string, string | string[] | undefined>
const SIZE = 24, DAY = /^\d{4}-\d{2}-\d{2}$/

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams, teams = one(sp.view) === 'teams', lists = one(sp.view) === 'leaders', races = one(sp.view) === 'races', only = one(sp.view) === 'unique', own = lists ? 'leaders' : races ? 'races' : only ? 'unique' : '', view = (SECTIONS.find((s) => s[0] === one(sp.view))?.[0] ?? (one(sp.q) || one(sp.date) || one(sp.season) ? 'all' : 'close')) as Section | 'all'
  const q = one(sp.q).slice(0, 60), team = TEAM_NOW[one(sp.team)] ? one(sp.team) : '', cat = CAT_FILTERS.some((c) => c[0] === one(sp.stat)) ? one(sp.stat) : '', type = TYPES.some((t) => t[0] === one(sp.type)) ? one(sp.type) : '', date = DAY.test(one(sp.date)) ? one(sp.date) : '', y = Number(one(sp.season)), season = Number.isInteger(y) && y >= ARCHIVE.since && y <= NOW.season ? y : null, order = one(sp.order) === 'new' ? 'new' : 'big'
  const term = fold(q.trim()), who = (id: string) => !term || fold(nameOf(id)).includes(term)
  const front = !own && !teams && view === 'close' && !['view', 'q', 'team', 'stat', 'type', 'page'].some((k) => one(sp[k]))
  let cards: (() => Card)[] = []
  if (own) cards = []
  else if (view === 'close') cards = NEAR.filter((u) => who(u.id) && (!team || u.team === team || u.fran === team) && (!cat || u.c === cat) && (!type || (u.kind === 'count' ? 'mile' : u.kind) === type)).map((u) => () => nearCard(u))
  else if (view === 'day') cards = onThisDay(date || easternDate(), 40).filter((c) => who(c.id) && (!team || c.team === team) && (!cat || c.cat === cat)).map((c) => () => c)
  else {
    const kind = (k: string) => ({ tierecord: 'record', tie: 'rank', lead: 'rank', count: 'mile' })[k] ?? k
    const wide = !!(season || date || term || view === 'all')
    const l = EVENTS.filter((e) => (view === 'all' || (view === 'today' ? e.d === (date || NOW.through) : inSection(e, view))) && (!date || e.d === date) && (!season || e.y === season) && (wide || view === 'today' || e.y === NOW.season) && who(e.id) && (!team || e.t === team) && (!cat || e.c === cat) && (!type || kind(e.k) === type))
    if (order === 'big' || view === 'today') l.sort((a, b) => b.s - a.s || (a.d < b.d ? 1 : -1))
    cards = l.map((e) => () => eventCard(e))
  }
  const { page, pages } = pageOf(sp.page, cards.length, SIZE), rows = cards.slice((page - 1) * SIZE, page * SIZE).map((f) => f())
  const params = { view, q, team, stat: cat, type, date, season: season ? String(season) : '', order: order === 'new' ? 'new' : '' }
  const tab = (k: string, t: string) => <Link key={k} href={`/records?${new URLSearchParams(Object.entries({ ...params, view: k }).filter(([, v]) => v))}`} aria-current={(own || (teams ? 'teams' : view)) === k ? 'page' : undefined} className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm ${(own || (teams ? 'teams' : view)) === k ? 'border-white bg-white font-semibold text-slate-950' : 'border-white/25 hover:border-white/60'}`}>{t}</Link>
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header><h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">Records and milestones</h1><p className="mt-3 max-w-3xl text-slate-300">ABO compares every current player with everyone who has played since 1946–47, after every game. This is all of it: what is close, and what has been done since 2001–02. For full lists, open the <Link href="/record-books" className="underline underline-offset-4">Record Books</Link>.</p></header>
      <DataStamp ids={['records']} className="mt-5" />
      {front && <><LeaderStrip /><RaceStrip /></>}
      <nav aria-label="Kind of history" className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:flex-wrap md:px-0">{tab('leaders', 'All-Time Leaders')}{tab('races', 'Races')}{tab('unique', 'One of a Kind')}{SECTIONS.map(([k, t]) => tab(k, t))}{tab('teams', 'Team Records')}{tab('all', 'Everything')}</nav>
      {lists ? <AllTimeLeaders list={one(sp.list)} /> : races ? <><RecordRaces /><AwardRaces /></> : only ? <UniqueSeasons /> : <>
      <form action="/records" className="mt-3 grid grid-cols-2 gap-3 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:grid-cols-4 md:p-6">
        <input type="hidden" name="view" value={teams ? 'teams' : view} />
        <label className="col-span-2 text-sm">Player<input type="search" name="q" defaultValue={q} placeholder="Any player" className={control} /></label>
        <label className="text-sm">Team<select name="team" defaultValue={team} className={control}><option value="">All teams</option>{Object.entries(TEAM_NOW).sort((a, b) => a[1].localeCompare(b[1])).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <label className="text-sm">Statistic<select name="stat" defaultValue={cat} className={control}><option value="">Any</option>{CAT_FILTERS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
        <label className="text-sm">Type<select name="type" defaultValue={type} className={control}><option value="">Any</option>{TYPES.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
        {view !== 'close' && <><label className="text-sm">Season<select name="season" defaultValue={season ?? ''} className={control}><option value="">{view === 'all' || view === 'day' ? 'Any' : seasonLabel(NOW.season)}</option>{Array.from({ length: NOW.season - ARCHIVE.since + 1 }, (_, i) => NOW.season - i).map((s) => <option key={s} value={s}>{seasonLabel(s)}</option>)}</select></label>
          <label className="text-sm">Date<input type="date" name="date" defaultValue={date} min="2001-10-30" max={NOW.through} className={control} /></label>
          <label className="text-sm">Order<select name="order" defaultValue={order} className={control}><option value="big">Most important first</option><option value="new">Newest first</option></select></label></>}
        <div className="col-span-2 flex items-end gap-3"><button type="submit" className={submit}>Show</button><Link href="/records" className="inline-flex min-h-11 items-center px-2 text-sm underline underline-offset-4">Reset</Link></div>
      </form>
      {!teams && <>
      <h2 className="mt-8 text-xl font-semibold md:text-2xl">{SECTIONS.find((s) => s[0] === view)?.[1] ?? 'Everything on file'}{view === 'today' && `, ${longDay(date || NOW.through)}`}{view === 'day' && `, ${longDay(date || easternDate(), { month: 'long', day: 'numeric' })}`}</h2>
      <p className="mt-1 text-sm text-slate-300">{cards.length.toLocaleString('en-US')} {cards.length === 1 ? 'entry' : 'entries'}{view === 'close' ? ', the most important first. Important marks show up from further away.' : view === 'all' || season || date ? '.' : `, from ${seasonLabel(NOW.season)}. Choose a season to go back to 2001–02.`}</p>
      </>}
      {teams ? <TeamRecords team={team} season={season} date={date} /> : rows.length ? <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{rows.map((c) => <RecordCard key={c.key} c={c} />)}</div> : <p className="mt-4 rounded-2xl border border-white/15 p-6 text-slate-300">Nothing matches. Try another section, or clear a filter.</p>}
      {!teams && <Pager base="/records" params={params} page={page} pages={pages} />}
      </>}
      <p className="mt-6 text-xs text-slate-400">Statistics are final box scores through {longDay(NOW.through)}, added each morning. The league can still correct a box score, and then the entry here corrects itself. <Link className="underline" href="/methodology#records">How it works, and what is missing</Link>.</p>
    </main>
  )
}

function LeaderStrip() {
  return (
    <section aria-labelledby="atl-h" className="mt-8">
      <div className="flex items-end justify-between gap-3"><h2 id="atl-h" className="text-xl font-semibold md:text-2xl">All-time leaders</h2><Link href="/records?view=leaders" className="inline-flex min-h-11 shrink-0 items-center text-sm underline underline-offset-4">See every list</Link></div>
      <ul tabIndex={0} aria-label="All-time leaders, scroll sideways" className="relative -mx-4 mt-2 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-4 pb-3 md:mx-0 md:px-0">{posters('career', MAIN).map((p) => <li key={p.id} className="flex w-[21.5rem] max-w-[88vw] shrink-0 snap-center"><LeaderPoster p={p} /></li>)}</ul>
    </section>
  )
}

function AllTimeLeaders({ list }: { list: string }) {
  const v = POSTER_VIEWS.find((x) => x.id === list) ?? POSTER_VIEWS[0], all = posters(v.id as PosterView)
  return (
    <section aria-labelledby="atl-h" className="mt-6">
      <h2 id="atl-h" className="text-2xl font-semibold md:text-3xl">All-time leaders</h2>
      <p className="mt-1 max-w-3xl text-sm text-slate-300">The top 50 in NBA history. Ten show first; open a list to see the rest. The highlighted player climbed most this season, or is the highest one still active.</p>
      <nav aria-label="Kind of list" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">{POSTER_VIEWS.map((x) => <Link key={x.id} href={`/records?view=leaders${x.id === 'career' ? '' : `&list=${x.id}`}`} aria-current={x.id === v.id ? 'page' : undefined} className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm ${x.id === v.id ? 'border-[var(--team-accent)] bg-[var(--team-accent)] font-semibold text-slate-950' : 'border-white/25 hover:border-white/60'}`}>{x.label}</Link>)}</nav>
      <nav aria-label="Jump to a list" className="mt-3 flex flex-wrap gap-x-4 text-sm">{all.map((p) => <a key={p.id} href={`#top-${p.id}`} className="inline-flex min-h-11 items-center text-slate-200 underline underline-offset-4">{p.label}</a>)}</nav>
      <ul className="mt-3 grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">{all.map((p) => <li key={p.id} id={`top-${p.id}`} className="flex scroll-mt-24"><LeaderPoster p={p} /></li>)}</ul>
      {v.id === 'career' && <p className="mt-5 text-sm text-slate-300">Double-doubles and games won are not here, because no open source has every game before 2001–02. The counts since then are in the <Link href="/record-books?board=dd" className="underline underline-offset-4">Record Books</Link>.</p>}
      {v.id === 'averages' && <p className="mt-5 text-sm text-slate-300">Places are decided by the full figure, so two players can show the same rounded number.</p>}
    </section>
  )
}

function TeamRecords({ team, season, date }: { team: string; season: number | null; date: string }) {
  const l = TEAM_EVENTS.filter((e) => (!team || e.t === team) && (!season || e.y === season) && (!date || e.d === date)).slice(0, 60).map(teamStory)
  return <><h2 className="mt-8 text-xl font-semibold md:text-2xl">Team records</h2><p className="mt-1 text-sm text-slate-300">Most points, threes and assists in a game, biggest wins and longest winning runs. Counted from box scores, which begin in 2001–02, so older marks can be higher.</p>
    {l.length ? <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{l.map((s) => <li key={s.key} data-h={s.key} className="rounded-2xl border border-white/15 bg-slate-950/80 p-4"><p className="flex items-center gap-2 text-xs text-slate-300"><TeamLogo team={s.team} size={20} />{longDay(s.date)}</p><h3 className="mt-2 text-lg font-semibold leading-snug"><HistoryLink href={s.list} label={s.headline}>{s.headline}</HistoryLink></h3><p className="mt-1.5 text-sm text-slate-200">{s.text} {s.why[0]}</p></li>)}</ul> : <p className="mt-4 rounded-2xl border border-white/15 p-6 text-slate-300">No team record matches. Clear a filter and try again.</p>}</>
}
