import type { Metadata } from 'next'
import Link from 'next/link'
import { DataStamp } from '@/components/data/data-stamp'
import { DataBadge } from '@/components/data-badge'
import { PlayerHeadshot } from '@/components/media'
import { Pager, control, one, pageOf, submit } from '@/components/history/controls'
import { seasonLabel } from '@/lib/history/engine'
import { LIVE_DATE, THROUGH, bioOf, nameOf, playerOf } from '@/lib/history/store'
import { franchiseAbbr } from '@/lib/media'
import { positionLabel } from '@/lib/players/search.mjs'
import { NOT_ON_FILE, allBoards, gapNote, boardOf, careerYears, table, type Phase } from '@/lib/records/books'
import { honorsLine } from '@/lib/records/honors'
import { FINALS_NOTE } from '@/lib/records/words'
import { TEAM_NOW } from '@/lib/salary/team-names'

type Search = Record<string, string | string[] | undefined>
export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> { const b = boardOf(one((await searchParams).board)); return { title: `${b.title} | NBA Record Books | A Basketball Omnia`, description: 'All-time NBA record books: careers, seasons, single games, playoffs, Finals, awards, longevity and exclusive clubs.' } }
const PHASES: [string, string][] = [['', 'Regular season'], ['playoffs', 'Playoffs'], ['finals', 'NBA Finals'], ['all', 'Regular season and playoffs']]
const DECADES: [string, string, number, number][] = [['1950s', 'To 1959–60', 1947, 1960], ...[1960, 1970, 1980, 1990, 2000, 2010].map((d) => [`${d}s`, `${d}s`, d + 1, d + 10] as [string, string, number, number]), ['2020s', '2020s', 2021, 9999]]
const AGES: [string, string][] = [['u21', '21 or younger'], ['22', '22 to 25'], ['26', '26 to 29'], ['30', '30 to 34'], ['35', '35 or older']]
const SIZE = 100

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams, b = boardOf(one(sp.board)), asked = PHASES.findIndex((p) => p[0] === one(sp.games)), phase = (b.phases.includes(asked as Phase) ? asked : 0) as Phase
  const dec = b.decades && phase !== 2 ? DECADES.find((d) => d[0] === one(sp.decade)) : undefined, yr = Number(one(sp.season)), single = b.season && b.decades && Number.isInteger(yr) && yr >= 1947 && yr <= THROUGH ? yr : null
  const team = TEAM_NOW[one(sp.team)] ? one(sp.team) : '', pos = ['G', 'F', 'C'].includes(one(sp.pos)) ? one(sp.pos) : '', status = ['active', 'retired'].includes(one(sp.status)) ? one(sp.status) : '', age = b.season && AGES.some((a) => a[0] === one(sp.age)) ? one(sp.age) : ''
  const all = table(b, { phase, from: single ?? dec?.[2] ?? 1947, to: single ?? Math.min(dec?.[3] ?? THROUGH, THROUGH), team }, { pos, status, age })
  const { page, pages } = pageOf(sp.page, all.length, SIZE), rows = all.slice((page - 1) * SIZE, page * SIZE)
  const params = { board: b.id, games: PHASES[phase][0], decade: dec?.[0] ?? '', season: single ? String(single) : '', team, pos, status, age }
  const boards = allBoards(), groups = [...new Set(boards.map((x) => x.group))]
  const gap = (n: number) => (n === 0 ? 'Tied' : `${Number.isInteger(n) ? n.toLocaleString('en-US') : n < 1 ? (n * (b.id.startsWith('pct') || b.id.includes('-pct') ? 100 : 1)).toFixed(2) : n.toFixed(1)} behind`)
  const showGap = !b.low && !b.season
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header><h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">NBA Record Books</h1><p className="mt-3 max-w-3xl text-slate-300">{boards.length} all-time lists, updated every morning. The top 100 show first, and every player who qualifies is there. <Link href="/records" className="underline underline-offset-4">See what is about to change</Link>.</p></header>
      <DataStamp ids={['records']} className="mt-5" />
      <form action="/record-books" className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:grid-cols-4 md:p-6">
        <label className="col-span-2 text-sm">Record<select name="board" defaultValue={b.id} className={control}>{groups.map((g) => <optgroup key={g} label={g}>{boards.filter((x) => x.group === g).map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</optgroup>)}</select></label>
        {b.phases.length > 1 && <label className="col-span-2 text-sm">Games<select name="games" defaultValue={PHASES[phase][0]} className={control}>{b.phases.map((p) => <option key={p} value={PHASES[p][0]}>{PHASES[p][1]}</option>)}</select></label>}
        {b.decades && phase !== 2 && <label className="text-sm">Decade<select name="decade" defaultValue={dec?.[0] ?? ''} className={control}><option value="">All time</option>{DECADES.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>}
        {b.season && b.decades && <label className="text-sm">One season<select name="season" defaultValue={single ?? ''} className={control}><option value="">Any</option>{Array.from({ length: THROUGH - 1946 }, (_, i) => THROUGH - i).map((y) => <option key={y} value={y}>{seasonLabel(y)}</option>)}</select></label>}
        {b.season && <label className="text-sm">Age<select name="age" defaultValue={age} className={control}><option value="">Any</option>{AGES.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>}
        <label className="text-sm">Franchise<select name="team" defaultValue={team} className={control}><option value="">All</option>{Object.entries(TEAM_NOW).sort((x, y) => x[1].localeCompare(y[1])).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <label className="text-sm">Position<select name="pos" defaultValue={pos} className={control}><option value="">All</option>{['G', 'F', 'C'].map((p) => <option key={p} value={p}>{positionLabel(p)}</option>)}</select></label>
        <label className="text-sm">Players<select name="status" defaultValue={status} className={control}><option value="">Everyone</option><option value="active">Active</option><option value="retired">Retired</option></select></label>
        <div className="col-span-2 flex items-end gap-3"><button type="submit" className={submit}>Show list</button><Link href={`/record-books?board=${b.id}`} className="inline-flex min-h-11 items-center px-2 text-sm underline underline-offset-4">Clear filters</Link></div>
      </form>

      <section aria-labelledby="rb-h" className="mt-8">
        <h2 id="rb-h" className="text-balance text-2xl font-semibold md:text-3xl">{b.title}</h2>
        <p className="mt-1 text-sm text-slate-300">{[PHASES[phase][1], single ? seasonLabel(single) : dec?.[1], team && (b.teams && phase === 0 ? `with the ${TEAM_NOW[team]}` : b.season ? `for the ${TEAM_NOW[team]}` : `players who have been with the ${TEAM_NOW[team]}`), pos && `${positionLabel(pos).toLowerCase()}s`, status, age && AGES.find((a) => a[0] === age)![1].toLowerCase()].filter(Boolean).join(', ')}. {all.length.toLocaleString('en-US')} {all.length === 1 ? 'entry' : 'entries'}. Kept since {b.since}.{b.rule ? ` Minimum: ${b.rule}.` : ''} {b.tag && <DataBadge label={b.tag} />}</p>
        {(b.note || phase === 2 || gapNote(b.id, phase)) && <p className="mt-2 rounded-lg border border-amber-300/30 bg-amber-300/5 p-3 text-sm">{[b.note, gapNote(b.id, phase), phase === 2 && !b.note?.includes('2001–02') ? FINALS_NOTE : ''].filter(Boolean).join(' ')}</p>}
        {!rows.length ? <p className="mt-4 rounded-2xl border border-white/15 p-6 text-slate-300">No player on file meets these filters. Clear one and try again.</p> : (
          <ol className="mt-4 divide-y divide-white/10 rounded-2xl border border-white/15 bg-slate-950/80">{rows.map((r, i) => {
            const p = playerOf(r.id)!, code = franchiseAbbr(p.team || r.team || bioOf(r.id)?.teams.at(-1) || '') ?? undefined, honors = honorsLine(r.id)
            return <li key={r.id + (r.end ?? '') + i}><Link href={`/player/${r.id}#history`} className="flex items-start gap-3 px-3 py-3 hover:bg-white/5 md:px-5">
              <span className="w-9 shrink-0 pt-2 text-right tabular-nums"><span className="block text-sm text-slate-200">{r.rank}</span>{r.move ? <span className={`block text-xs ${r.move > 0 ? 'text-emerald-300' : 'text-rose-300'}`}><span className="sr-only">{r.move > 0 ? 'Up' : 'Down'} this season: </span>{r.move > 0 ? '▲' : '▼'}{Math.abs(r.move)}</span> : null}</span>
              <PlayerHeadshot id={`nba-${r.id}`} nbaId={Number(r.id)} name={nameOf(r.id)} team={code} size={44} />
              <span className="min-w-0 flex-1"><span className="block font-medium leading-tight">{nameOf(r.id)}{p.active && <span className="ml-2 inline-block rounded-full border border-emerald-300/50 px-1.5 text-[11px] font-normal text-emerald-200">Active</span>}</span>
                <span className="mt-0.5 block text-xs text-slate-400">{[r.sub, careerYears(r.id), r.g !== null ? `${r.g.toLocaleString('en-US')} games` : ''].filter(Boolean).join(' · ')}</span>{honors && <span className="mt-0.5 block text-xs text-amber-100/80">{honors}</span>}</span>
              <span className="shrink-0 text-right"><span className="block text-lg font-semibold tabular-nums">{r.show}</span>{r.avg && <span className="block text-xs tabular-nums text-slate-300">{r.avg.includes('%') ? r.avg : `${r.avg} a game`}</span>}{showGap && r.behind !== null && <span className="block text-xs tabular-nums text-slate-400">{gap(r.behind)}</span>}</span>
            </Link></li> })}</ol>
        )}
        <Pager base="/record-books" params={params} page={page} pages={pages} />
        <p className="mt-4 text-xs text-slate-400">{showGap && 'The small grey number is the distance to the next player up. '}{rows.some((r) => r.move) && 'Arrows show places gained or lost since this season began. '}{LIVE_DATE && `Regular-season career lists run through ${LIVE_DATE}. `}Sources and rules are on the <Link className="underline" href="/methodology#records">methodology page</Link>.</p>
      </section>

      <section aria-labelledby="all-h" className="mt-12"><h2 id="all-h" className="text-xl font-semibold md:text-2xl">All record books</h2>
        <div className="mt-3 grid gap-x-10 md:grid-cols-2">{groups.map((g) => <details key={g} open={g === b.group} className="border-t border-white/15 py-1"><summary className="min-h-11 cursor-pointer py-2.5 font-semibold">{g} <span className="font-normal text-slate-400">{boards.filter((x) => x.group === g).length}</span></summary><ul className="pb-3">{boards.filter((x) => x.group === g).map((x) => <li key={x.id}><Link href={`/record-books?board=${x.id}`} aria-current={x.id === b.id ? 'page' : undefined} className={`flex min-h-10 items-center text-sm hover:underline ${x.id === b.id ? 'font-semibold' : 'text-slate-300'}`}>{x.title}</Link></li>)}</ul></details>)}</div>
        <h3 className="mt-6 font-semibold">Not on file</h3><dl className="mt-2 grid gap-x-10 gap-y-3 text-sm md:grid-cols-2">{NOT_ON_FILE.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="text-slate-400">{v}</dd></div>)}</dl>
      </section>
    </main>
  )
}
