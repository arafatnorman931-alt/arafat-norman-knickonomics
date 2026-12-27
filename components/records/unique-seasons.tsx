import Link from 'next/link'
import { HistoryLink } from '@/components/records/say'
import { Portrait } from '@/components/records/portrait'
import { FADE, PANEL, glow } from '@/components/records/panel'
import { SEARCHED, uniques, type Unique } from '@/lib/records/unique'

function Item({ u }: { u: Unique }) {
  return (
    <article data-h={`one_${u.id}`} data-unique={u.id} className={`${PANEL} w-full`}>
      <div className="grid grid-cols-[37%_1fr]">
        <div style={glow(u.team)}><Portrait id={u.pid} name={u.name} lazy fit="object-cover object-bottom" className={`h-full min-h-60 ${FADE}`} /></div>
        <div className="min-w-0 border-l border-white/[0.12] px-3 pb-3 pt-3.5">
          <p className="text-base font-semibold text-[var(--team-accent)]">{u.season}{u.live && ', so far'}</p>
          <h3 className="mt-0.5 text-balance text-[1.65rem] font-bold uppercase leading-[0.96] tracking-tight"><HistoryLink href={`/record-books?board=one-${u.id}&focus=${u.pid}`} label={u.title}>{u.title}</HistoryLink></h3>
          <p className="mt-2 text-lg font-semibold leading-tight"><Link href={`/player/${u.pid}`} className="hover:underline">{u.name}</Link>{u.where && <span className="block text-base font-medium text-slate-400">{u.where}</span>}</p>
        </div>
      </div>
      <dl className="grid border-y border-white/[0.12]" style={{ gridTemplateColumns: `repeat(${u.stats.length}, minmax(0, 1fr))` }}>{u.stats.map(([v, k]) => <div key={k} className="flex flex-col-reverse justify-end px-1.5 py-2.5 first:pl-3"><dt className="text-sm leading-tight text-slate-400">{k}</dt><dd className="text-[1.35rem] font-bold leading-none tabular-nums">{v}</dd></div>)}</dl>
      <p className="px-3 pb-1 pt-2.5 text-lg leading-snug text-slate-200">{u.text}{u.more.length > 0 && ` He also did it in ${u.more.length > 1 ? `${u.more.slice(0, -1).join(', ')} and ${u.more.at(-1)}` : u.more[0]}.`}</p>
      <p className="px-3 pb-3 text-sm text-slate-400">{u.note}</p>
    </article>
  )
}

export function UniqueSeasons() {
  const l = uniques(), now = l.filter((u) => u.live), past = l.filter((u) => !u.live)
  const grid = (x: Unique[]) => <ul className="mt-4 grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">{x.map((u) => <li key={u.id} className="flex"><Item u={u} /></li>)}</ul>
  return (
    <section aria-labelledby="one-h" className="mt-6">
      <h2 id="one-h" className="text-2xl font-semibold md:text-3xl">One of a kind</h2>
      <p className="mt-1 max-w-3xl text-sm text-slate-300">Seasons only one player has ever had. ABO checked {SEARCHED.toLocaleString('en-US')} NBA regular seasons of at least 20 games, back to 1946–47. If a second player ever does it, the entry disappears by itself.</p>
      {now.length > 0 && <><h3 className="mt-6 text-xl font-semibold">Happening this season</h3>{grid(now)}</>}
      <h3 className="mt-8 text-xl font-semibold">In the books</h3>{grid(past)}
      <p className="mt-4 max-w-3xl text-sm text-slate-400">This season’s entries are not finished and can still fall out. Blocks and steals start in 1973–74 and three-pointers in 1979–80, so earlier players could not be counted in those. ABA seasons are not included. <Link href="/methodology#records" className="underline">How it works</Link>.</p>
    </section>
  )
}
