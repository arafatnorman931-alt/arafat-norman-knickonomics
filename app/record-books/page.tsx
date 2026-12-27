import type { Metadata } from 'next'
import Link from 'next/link'
import { DataStamp } from '@/components/data/data-stamp'
import { DataBadge } from '@/components/data-badge'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { Pager, control, one, pageOf, submit } from '@/components/history/controls'
import { BackBar, FocusScroll } from '@/components/records/return'
import { seasonLabel } from '@/lib/history/engine'
import { LAST, LIVE_DATE, THROUGH, nameOf, playerOf, rowsOf } from '@/lib/history/store'
import { franchiseAbbr } from '@/lib/media'
import { fold, positionLabel } from '@/lib/players/search.mjs'
import { NOT_ON_FILE, allBoards, gapNote, boardOf, careerYears, type Board, type BoardRow } from '@/lib/records/books'
import { PHASE_KEYS, around, contextOf, locate, read, rowsFor, type Around, type Context } from '@/lib/records/focus'
import { honorsLine } from '@/lib/records/honors'
import { listHref } from '@/lib/records/links'
import { NOW, n0, ord } from '@/lib/records/store'
import { homeTeam } from '@/lib/records/posters'
import { FINALS_NOTE, longDay } from '@/lib/records/words'
import { TEAM_NOW } from '@/lib/salary/team-names'

type Search = Record<string, string | string[] | undefined>
export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> { const b = boardOf(one((await searchParams).board)); return { title: `${b.title} | NBA Record Books | A Basketball Omnia`, description: 'All-time NBA record books: careers, seasons, single games, playoffs, Finals, awards, longevity and exclusive clubs.', alternates: { canonical: `/record-books?board=${b.id}` } } }
const PHASES = ['Regular season', 'Playoffs', 'NBA Finals', 'Regular season and playoffs']
const DECADES: [string, string, number, number][] = [['1950s', 'To 1959–60', 1947, 1960], ...[1960, 1970, 1980, 1990, 2000, 2010].map((d) => [`${d}s`, `${d}s`, d + 1, d + 10] as [string, string, number, number]), ['2020s', '2020s', 2021, 9999]]
const AGES: [string, string][] = [['u21', '21 or younger'], ['22', '22 to 25'], ['26', '26 to 29'], ['30', '30 to 34'], ['35', '35 or older']]
const SIZE = 100
const link = 'underline decoration-white/35 underline-offset-4 hover:text-[var(--team-accent)] hover:decoration-[var(--team-accent)]'
/** Ways to order a list, only the ones it has figures for. */
const SORTS: { id: string; label: string; can: (b: Board, r: BoardRow) => boolean; by: (a: BoardRow, b: BoardRow) => number }[] = [
  { id: 'new', label: 'Newest first', can: (_, r) => !!(r.date || r.end), by: (a, b) => (when(b) < when(a) ? -1 : when(b) > when(a) ? 1 : 0) },
  { id: 'old', label: 'Oldest first', can: (_, r) => !!(r.date || r.end), by: (a, b) => (when(a) < when(b) ? -1 : when(a) > when(b) ? 1 : 0) },
  { id: 'games', label: 'Most games played', can: (_, r) => r.g !== null, by: (a, b) => (b.g ?? 0) - (a.g ?? 0) },
  { id: 'average', label: 'Highest average', can: (_, r) => !!r.avg && !r.avg.includes('%'), by: (a, b) => Number(b.avg) - Number(a.avg) },
  { id: 'name', label: 'Player name', can: (b) => !b.team, by: (a, b) => nameOf(a.id).localeCompare(nameOf(b.id)) },
]
const when = (r: BoardRow) => r.first ?? r.date ?? `${r.end ?? ''}`

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams, a = read((k) => (sp[k] === undefined ? undefined : one(sp[k]))), { b, phase, team, pos } = a
  const dec = b.decades && phase !== 2 ? DECADES.find((d) => d[0] === one(sp.decade)) : undefined, yr = Number(one(sp.season)), single = b.season && b.decades && Number.isInteger(yr) && yr >= 1947 && yr <= THROUGH ? yr : null
  const status = ['active', 'retired'].includes(one(sp.status)) ? one(sp.status) : '', age = b.season && !b.team && AGES.some((x) => x[0] === one(sp.age)) ? one(sp.age) : ''
  const full = rowsFor(a, { from: single ?? dec?.[2] ?? 1947, to: single ?? Math.min(dec?.[3] ?? THROUGH, THROUGH), status, age }), info = around(a, full), ctx = contextOf(a, full)
  // Search and order come after ranking, so every row keeps its true place.
  const q = one(sp.q).trim().slice(0, 60), sorts = full.length ? SORTS.filter((s) => s.can(b, full[0])) : [], sort = sorts.find((s) => s.id === one(sp.sort)), title = (id: string) => (b.team ? TEAM_NOW[id] ?? id : nameOf(id))
  const found = q ? full.filter((r) => fold(title(r.id)).includes(fold(q))) : full, all = sort ? [...found].sort(sort.by) : found
  const me = locate(all, a), jump = me >= 0 && a.part !== 'above' && one(sp.page) === '' && a.part !== 'led'
  const { page, pages } = jump ? { page: Math.floor(me / SIZE) + 1, pages: Math.max(1, Math.ceil(all.length / SIZE)) } : pageOf(sp.page, all.length, SIZE), start = (page - 1) * SIZE, rows = all.slice(start, page * SIZE)
  const games = phase === (b.first ?? 0) ? '' : phase === 0 ? 'regular' : PHASE_KEYS[phase]
  const clubNote = team && b.teams && phase === 0 ? 'Some team totals can differ from the official ones. A few box scores are missing, which affects players traded during a season, and some older players have seasons missing from the team records.' : ''
  const own = { board: b.id, games, decade: dec?.[0] ?? '', season: single ? String(single) : '', team, pos, status, age }, params = { ...own, q, sort: sort?.id ?? '', focus: a.focus, on: a.on, y: a.y ? String(a.y) : '', part: a.part }
  const boards = allBoards(), groups = [...new Set(boards.map((x) => x.group))], known = boards.some((x) => x.id === b.id), showGap = !b.low && !b.season && !sort && !q
  const gap = (n: number) => (n === 0 ? 'Tied' : `${amount(b, n)} behind`)
  const filters = (
    <form action="/record-books" className="grid grid-cols-2 gap-3 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:grid-cols-4 md:p-6">
      <label className="col-span-2 text-sm">Record<select name="board" defaultValue={b.id} className={control}>{!known && <optgroup label="This list"><option value={b.id}>{b.title}</option></optgroup>}{groups.map((g) => <optgroup key={g} label={g}>{boards.filter((x) => x.group === g).map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</optgroup>)}</select></label>
      {b.phases.length > 1 && <label className="col-span-2 text-sm">Games<select name="games" defaultValue={phase === 0 ? 'regular' : PHASE_KEYS[phase]} className={control}>{b.phases.map((p) => <option key={p} value={p === 0 ? 'regular' : PHASE_KEYS[p]}>{PHASES[p]}</option>)}</select></label>}
      {b.decades && phase !== 2 && <label className="text-sm">Decade<select name="decade" defaultValue={dec?.[0] ?? ''} className={control}><option value="">All time</option>{DECADES.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>}
      {b.season && b.decades && <label className="text-sm">One season<select name="season" defaultValue={single ?? ''} className={control}><option value="">Any</option>{Array.from({ length: THROUGH - 1946 }, (_, i) => THROUGH - i).map((y) => <option key={y} value={y}>{seasonLabel(y)}</option>)}</select></label>}
      {b.season && !b.team && <label className="text-sm">Age<select name="age" defaultValue={age} className={control}><option value="">Any</option>{AGES.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>}
      <label className="text-sm">Franchise<select name="team" defaultValue={team} className={control}><option value="">All</option>{Object.entries(TEAM_NOW).sort((x, y) => x[1].localeCompare(y[1])).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      {!b.team && <><label className="text-sm">Position<select name="pos" defaultValue={pos} className={control}><option value="">All</option>{['G', 'F', 'C'].map((p) => <option key={p} value={p}>{positionLabel(p)}</option>)}</select></label>
        <label className="text-sm">Players<select name="status" defaultValue={status} className={control}><option value="">Everyone</option><option value="active">Active</option><option value="retired">Retired</option></select></label></>}
      <div className="col-span-2 flex items-end gap-3"><button type="submit" className={submit}>Show list</button><Link href={`/record-books?board=${b.id}`} className="inline-flex min-h-11 items-center px-2 text-sm underline underline-offset-4">Clear filters</Link></div>
    </form>)
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <BackBar />
      {a.focus
        ? <p className="text-sm text-slate-300"><Link href="/record-books" className={link}>NBA Record Books</Link></p>
        : <><header><h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">NBA Record Books</h1><p className="mt-3 max-w-3xl text-slate-300">{boards.length} lists, updated every morning. The top 100 show first, and every player who qualifies is there. <Link href="/records" className="underline underline-offset-4">See what is about to change</Link>.</p></header>
          <DataStamp ids={['records']} className="mt-5" /><div className="mt-6">{filters}</div></>}

      <section aria-labelledby="rb-h" className={a.focus ? 'mt-2' : 'mt-8'}>
        {a.focus ? <h1 id="rb-h" className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">{b.title}</h1> : <h2 id="rb-h" className="text-balance text-2xl font-semibold md:text-3xl">{b.title}</h2>}
        <p className="mt-2 text-sm text-slate-300">{[PHASES[phase], single ? seasonLabel(single) : dec?.[1], team && (b.team ? TEAM_NOW[team] : b.teams && phase === 0 ? `with the ${TEAM_NOW[team]}` : b.season ? `for the ${TEAM_NOW[team]}` : `players who have been with the ${TEAM_NOW[team]}`), pos && `${positionLabel(pos).toLowerCase()}s`, status, age && AGES.find((x) => x[0] === age)![1].toLowerCase()].filter(Boolean).join(', ')}. {full.length.toLocaleString('en-US')} {full.length === 1 ? 'entry' : 'entries'}. Kept since {b.since}.{b.rule ? ` Minimum: ${b.rule}.` : ''} {b.tag && <DataBadge label={b.tag} />}</p>
        {(b.note || phase === 2 || gapNote(b.id, phase) || clubNote) && <p className="mt-2 rounded-lg border border-amber-300/30 bg-amber-300/5 p-3 text-sm">{[b.note, gapNote(b.id, phase), clubNote, phase === 2 && !b.note?.includes('2001–02') ? FINALS_NOTE : ''].filter(Boolean).join(' ')}</p>}
        {info && <Focus a={a} info={info} title={title(a.focus)} total={full.length} />}
        {(ctx.facts.length > 0 || ctx.led.length > 0) && <About ctx={ctx} open={a.part === 'led' || !a.focus} b={b} />}

        <form action="/record-books" role="search" className="mt-6 flex flex-wrap items-end gap-3">
          {Object.entries({ ...own, focus: a.focus, on: a.on, y: a.y ? String(a.y) : '' }).filter(([, v]) => v).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}<input type="hidden" name="page" value="1" />
          <label className="min-w-0 flex-1 basis-52 text-sm">Find a {b.team ? 'team' : 'player'} on this list<input type="search" name="q" defaultValue={q} placeholder={b.team ? 'Any team' : 'Any player'} className={control} /></label>
          {sorts.length > 0 && <label className="flex-1 basis-40 text-sm sm:flex-none">Order<select name="sort" defaultValue={sort?.id ?? ''} className={control}><option value="">{b.low ? 'Lowest first' : 'By rank'}</option>{sorts.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>}
          <button type="submit" className={submit}>Show</button>
        </form>
        {(q || sort) && <p className="mt-3 text-sm text-slate-300">{q && <>{all.length.toLocaleString('en-US')} {all.length === 1 ? 'entry' : 'entries'} for “{q}”. </>}{sort && <>{sort.label}. </>}The number on the left is still the place on the full list. <Link href={`/record-books?${new URLSearchParams(Object.entries({ ...params, q: '', sort: '' }).filter(([, v]) => v))}`} className={link}>Show it by rank</Link></p>}

        {!rows.length ? <p className="mt-4 rounded-2xl border border-white/15 p-6 text-slate-300">{q ? `Nobody called “${q}” is on this list.` : 'No player on file meets these filters. Clear one and try again.'}</p> : (
          <ol className="mt-4 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/15 bg-slate-950/80">{rows.map((r, i) => <Row key={r.id + (r.date ?? '') + (r.end ?? '') + i} r={r} b={b} me={start + i === me} mine={r.id === a.focus} gap={showGap && r.behind !== null ? gap(r.behind) : ''} line={a.part === 'above' && start + i === me && me > 0 ? `The ${me === 1 ? 'player' : `${n0(me)} players`} above ${me === 1 ? 'is' : 'are'} ahead of ${title(a.focus)}` : ''} />)}</ol>
        )}
        <Pager base="/record-books" params={params} page={page} pages={pages} />
        <FocusScroll on={jump ? [b.id, phase, a.focus, a.on, a.y, sort?.id].join() : ''} />
        <p className="mt-4 text-xs text-slate-400">{showGap && 'The small grey number is the distance to the next player up. '}{rows.some((r) => r.move) && 'Arrows show places gained or lost since this season began. '}{LIVE_DATE && `Final box scores through ${longDay(NOW.through)}, added every morning. `}Sources and rules are on the <Link className="underline" href="/methodology#records">methodology page</Link>.</p>
      </section>

      {a.focus && <details className="mt-10 border-t border-white/15 pt-2"><summary className="min-h-11 cursor-pointer py-2.5 font-semibold">Filter this list, or open another</summary><div className="mt-2">{filters}</div></details>}
      <section aria-labelledby="all-h" className="mt-12"><h2 id="all-h" className="text-xl font-semibold md:text-2xl">All record books</h2>
        <div className="mt-3 grid gap-x-10 md:grid-cols-2">{groups.map((g) => <details key={g} open={!a.focus && g === b.group} className="border-t border-white/15 py-1"><summary className="min-h-11 cursor-pointer py-2.5 font-semibold">{g} <span className="font-normal text-slate-400">{boards.filter((x) => x.group === g).length}</span></summary><ul className="pb-3">{boards.filter((x) => x.group === g).map((x) => <li key={x.id}><Link prefetch={false} href={`/record-books?board=${x.id}`} aria-current={x.id === b.id ? 'page' : undefined} className={`flex min-h-10 items-center text-sm hover:underline ${x.id === b.id ? 'font-semibold' : 'text-slate-300'}`}>{x.title}</Link></li>)}</ul></details>)}</div>
        <h3 className="mt-6 font-semibold">Not on file</h3><dl className="mt-2 grid gap-x-10 gap-y-3 text-sm md:grid-cols-2">{NOT_ON_FILE.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="text-slate-400">{v}</dd></div>)}</dl>
      </section>
    </main>
  )
}
/** The team of that night or season; for a career, his team now or the one he gave the most games. */
const clubOf = (id: string, then = '') => franchiseAbbr((then !== 'TOT' && then) || playerOf(id)?.team || homeTeam(id)) ?? undefined
const amount = (b: Board, n: number) => (Number.isInteger(n) ? n.toLocaleString('en-US') : n < 1 ? (n * (b.id.startsWith('pct') || b.id.includes('-pct') ? 100 : 1)).toFixed(2) : n.toFixed(1))

function Row({ r, b, me, mine, gap, line }: { r: BoardRow; b: Board; me: boolean; mine: boolean; gap: string; line: string }) {
  const p = b.team ? null : playerOf(r.id)!, code = b.team ? r.id : clubOf(r.id, r.end ? r.team : ''), honors = b.team || b.season ? '' : honorsLine(r.id)
  return (
    <>
      {line && <li aria-hidden="true" className="bg-[color-mix(in_srgb,var(--team-accent)_16%,transparent)] px-4 py-1.5 text-center text-xs font-semibold">{line}</li>}
      <li id={me ? 'me' : undefined} aria-current={me ? 'true' : undefined} className={`relative scroll-mt-24 ${me ? 'bg-[linear-gradient(90deg,color-mix(in_srgb,var(--team-accent)_28%,transparent),color-mix(in_srgb,var(--team-accent)_7%,transparent))]' : mine ? 'bg-white/[0.06]' : ''}`}>
        {me && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-[var(--team-accent)]" />}
        <Link prefetch={false} href={b.team ? `/records?view=teams&team=${r.id}` : `/player/${r.id}#history`} className="group flex items-start gap-3 px-3 py-3 hover:bg-white/5 md:px-5">
          <span className="w-9 shrink-0 pt-2 text-right tabular-nums"><span className={`block text-sm ${me ? 'font-bold text-white' : 'text-slate-200'}`}>{r.rank.toLocaleString('en-US')}</span>{r.move ? <span className={`block text-xs ${r.move > 0 ? 'text-emerald-300' : 'text-rose-300'}`}><span className="sr-only">{r.move > 0 ? 'Up' : 'Down'} this season: </span>{r.move > 0 ? '▲' : '▼'}{Math.abs(r.move)}</span> : null}</span>
          {b.team ? <TeamLogo team={r.id} size={44} /> : <PlayerHeadshot id={`nba-${r.id}`} nbaId={Number(r.id)} name={nameOf(r.id)} team={code} size={44} />}
          <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-x-2 font-medium leading-tight"><span className="decoration-white/40 underline-offset-4 group-hover:underline">{b.team ? TEAM_NOW[r.id] ?? r.id : nameOf(r.id)}</span>{!b.team && code && <TeamLogo team={code} size={18} />}{p && (p.active ? <span className="rounded-full border border-emerald-300/50 px-1.5 text-[11px] font-normal text-emerald-200">Active</span> : <span className="text-[11px] font-normal text-slate-400">{(rowsOf(r.id, 0).at(-1)?.end ?? 0) >= LAST ? 'Not on a team' : 'Retired'}</span>)}</span>
            {r.line && <span className="mt-0.5 block text-sm text-slate-200">{r.line}</span>}
            <span className="mt-0.5 block text-xs text-slate-400">{[r.sub, b.team ? '' : b.season ? `career ${careerYears(r.id)}` : careerYears(r.id), r.g !== null ? `${r.g.toLocaleString('en-US')} games` : ''].filter(Boolean).join(' · ')}</span>{honors && <span className="mt-0.5 block text-xs text-amber-100/80">{honors}</span>}</span>
          <span className="shrink-0 text-right"><span className="block text-lg font-semibold tabular-nums">{r.show}</span>{r.avg && <span className="block text-xs tabular-nums text-slate-300">{r.avg.includes('%') ? r.avg : `${r.avg} a game`}</span>}{gap && <span className="block text-xs tabular-nums text-slate-400">{gap}</span>}</span>
        </Link>
      </li>
    </>
  )
}

/** Where the featured player stands, who is just above and below, and what he needs. */
function Focus({ a, info, title, total }: { a: ReturnType<typeof read>; info: Around; title: string; total: number }) {
  const { b, phase } = a, r = info.row, base = { board: b.id, games: phase === (b.first ?? 0) ? undefined : phase, team: a.team || undefined, pos: a.pos || undefined }
  const name = (id: string) => (b.team ? TEAM_NOW[id] ?? id : nameOf(id)), Who = ({ id }: { id: string }) => <Link prefetch={false} href={b.team ? `/records?view=teams&team=${id}` : `/player/${id}#history`} className={link}>{name(id)}</Link>
  const face = b.team ? <TeamLogo team={a.focus} size={64} /> : <PlayerHeadshot id={`nba-${a.focus}`} nbaId={Number(a.focus)} name={title} team={clubOf(a.focus)} size={64} />
  if (!r) return <div className="mt-5 flex items-center gap-4 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6">{face}<p><span className="block text-xl font-semibold">{title}</span><span className="mt-1 block text-sm text-slate-200">{info.short ? <>Has {n0(info.short.have)} and needs {n0(info.short.need)} more to join this list.</> : <>Is not on this list{a.team || a.pos ? ' with these filters' : ''}.</>}</span></p></div>
  const games = !!b.season, unit = b.unit && !games ? ` ${b.unit}` : ''
  const cell = 'pt-3 sm:border-l sm:border-white/10 sm:px-5 sm:pt-0 sm:first:border-l-0 sm:first:pl-0', behind = info.behind && info.passed?.ids[0] !== info.behind.row.id ? info.behind : null
  return (
    <div data-focus={a.focus} className="mt-5 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6" style={{ backgroundImage: 'linear-gradient(120deg, color-mix(in srgb, var(--team-accent) 18%, transparent) 0%, transparent 55%)' }}>
      <div className="flex items-center gap-4">{face}<div className="min-w-0"><p className="text-xl font-semibold leading-tight md:text-2xl"><Who id={a.focus} /></p><p className="mt-1 text-sm text-slate-200"><span className="font-semibold">{ord(r.rank)}</span> of {n0(total)}{games ? `. ${r.show}${/^\d+$/.test(r.show) && b.unit ? ` ${b.unit}` : ''}, ${r.sub}` : `, with ${r.show}${unit}`}{info.own > 1 ? `. He is on this list ${n0(info.own)} times`.replace('He is', b.team ? 'They are' : 'He is') : ''}.</p></div></div>
      {!games && (info.next || info.behind || info.passed) && <dl className="mt-4 grid grid-cols-2 gap-x-4 border-t border-white/10 text-sm sm:grid-cols-3 sm:gap-x-0 sm:border-t-0">
        {info.next && <div className={cell}><dt className="text-xs text-slate-400">Next ahead</dt><dd className="mt-0.5"><Who id={info.next.row.id} />, {info.next.row.show}</dd><dd className="mt-0.5 font-semibold">{b.low || !Number.isInteger(r.value) ? `${amount(b, info.next.need)} away` : playerOf(a.focus)?.active ? `${n0(info.next.need)} more to pass him` : `${n0(info.next.need - 1)} ahead`}</dd></div>}
        {info.passed && <div className={cell}><dt className="text-xs text-slate-400">Last passed, {longDay(info.passed.date, { month: 'short', day: 'numeric', year: 'numeric' })}</dt><dd className="mt-0.5">{info.passed.ids.map((id, i) => <span key={id}>{i > 0 && (i === info.passed!.ids.length - 1 && !info.passed!.more ? ' and ' : ', ')}<Who id={id} /></span>)}{info.passed.more > 0 && ` and ${info.passed.more} more`}</dd>{info.passed.to !== r.rank && <dd className="mt-0.5 text-slate-300">That made him {ord(info.passed.to)}. {r.rank > info.passed.to ? 'He has been passed since.' : ''}</dd>}</div>}
        {behind && <div className={cell}><dt className="text-xs text-slate-400">Next behind</dt><dd className="mt-0.5"><Who id={behind.row.id} />, {behind.row.show}</dd><dd className="mt-0.5 text-slate-300">{amount(b, behind.gap)} {b.low || !Number.isInteger(r.value) ? 'away' : 'behind'}</dd></div>}
      </dl>}
      <p className="mt-3 flex flex-wrap gap-x-5 text-sm"><Link prefetch={false} href={listHref({ ...base, focus: a.focus, on: a.on, y: a.y ?? undefined })} className={`inline-flex min-h-11 items-center ${link}`}>Go to {b.team ? 'their' : 'his'} place on the list</Link>{info.ahead > 0 && <Link prefetch={false} href={listHref({ ...base, focus: a.focus, on: a.on, y: a.y ?? undefined, part: 'above' })} className={`inline-flex min-h-11 items-center ${link}`}>{games ? 'Start from the top' : info.ahead === 1 ? 'See the player ahead of him' : `See the ${n0(info.ahead)} players ahead of him`}</Link>}{!b.team && <Link prefetch={false} href={`/player/${a.focus}#history`} className={`inline-flex min-h-11 items-center ${link}`}>His place in history</Link>}</p>
    </div>
  )
}

/** How often it has happened, who first, who last, who most. */
function About({ ctx, open, b }: { ctx: Context; open: boolean; b: Board }) {
  return (
    <section aria-label="How often it has happened" className="mt-5">
      {ctx.facts.length > 0 && <ul className="grid grid-cols-2 gap-x-5 gap-y-4 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:grid-cols-5 md:p-6">{ctx.facts.map((f) => <li key={f.label} className="min-w-0"><p className="text-xs text-slate-400">{f.label}</p><p className="mt-0.5 text-lg font-semibold leading-tight"><Link prefetch={false} href={f.href} className={link}>{f.value}</Link></p>{f.note && <p className="mt-0.5 text-xs text-slate-300">{f.note}</p>}</li>)}</ul>}
      {ctx.games && ctx.players && <p className="mt-2 flex flex-wrap gap-x-5 text-sm">{b.feat ? null : <Link prefetch={false} href={ctx.games} className={`inline-flex min-h-11 items-center ${link}`}>Every one of these games</Link>}<Link prefetch={false} href={`${ctx.games}&sort=old`} className={`inline-flex min-h-11 items-center ${link}`}>In the order they happened</Link><Link prefetch={false} href={ctx.players} className={`inline-flex min-h-11 items-center ${link}`}>Every player who has done it</Link></p>}
      {ctx.led.length > 0 && <details id="led" open={open && ctx.led.length < 12} className="mt-3 rounded-2xl border border-white/15 bg-slate-950/80 px-4 md:px-6"><summary className="min-h-12 cursor-pointer py-3 font-semibold">Who has led this list</summary><ol className="grid gap-x-8 pb-4 text-sm sm:grid-cols-2 lg:grid-cols-3">{ctx.led.map((x) => <li key={x.id + x.when} className="border-t border-white/10 py-2"><Link prefetch={false} href={`/player/${x.id}#history`} className={link}>{nameOf(x.id)}</Link><span className="block text-xs text-slate-400">First from {x.when}</span></li>)}</ol><p className="pb-4 text-xs text-slate-400">Before 2001–02 the day is not on file, so ABO shows the season. The first ten seasons of each statistic are left out.</p></details>}
    </section>
  )
}

