import Link from 'next/link'
import { HistoryLink } from '@/components/records/say'
import { RecordCard } from '@/components/records/record-card'
import { Timeline } from '@/components/records/timeline'
import { portfolio, timeline } from '@/lib/records/portfolio'
import { NOW, ord } from '@/lib/records/store'
import { longDay } from '@/lib/records/words'

const H = ({ id, children }: { id: string; children: React.ReactNode }) => <h2 id={id} className="text-xl font-semibold md:text-2xl" style={{ color: 'var(--team-accent)' }}>{children}</h2>
const Links = ({ list }: { list: { text: string; href: string }[] }) => <ul className="mt-2 divide-y divide-white/10">{list.map((x) => <li key={x.text} data-h={x.text}><HistoryLink href={x.href} label={x.text} className="flex min-h-11 items-center py-1.5 text-sm hover:text-[var(--team-accent)] hover:underline">{x.text}</HistoryLink></li>)}</ul>
/** Where he stands in history, and every season of his career. */
export function HistoryPortfolio({ id, name, className }: { id: string; name: string; className: string }) {
  const p = portfolio(id); if (!p) return null
  const years = timeline(id), top = p.ranks.slice(0, 12), more = p.ranks.slice(12)
  const Rank = ({ r }: { r: (typeof p.ranks)[number] }) => <li data-h={r.cat + r.phase}><HistoryLink href={r.href} label={`${name}, ${ord(r.rank)} in ${r.cat}`} className="block rounded-xl border border-white/10 bg-white/5 p-3 hover:border-white/40"><span className="block text-2xl font-bold tabular-nums">{ord(r.rank)}</span><span className="block text-sm">{r.phase === 'Playoffs' ? 'Playoff ' : ''}{r.phase === 'Playoffs' ? r.cat : r.cat[0].toUpperCase() + r.cat.slice(1)}</span><span className="block text-xs tabular-nums text-slate-400">{r.value.toLocaleString('en-US')}</span></HistoryLink></li>
  return (
    <>
      <section id="history" className={`${className} scroll-mt-20`} aria-labelledby="pf-h">
        <H id="pf-h">Place in NBA history</H>
        <p className="mt-3 max-w-3xl text-pretty text-slate-200">{p.bio}</p>
        {top.length > 0 && <><h3 className="mt-6 font-semibold">All-time rankings</h3><ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">{top.map((r) => <Rank key={r.cat + r.phase} r={r} />)}</ul>{more.length > 0 && <details className="mt-2"><summary className="min-h-11 cursor-pointer py-2.5 text-sm underline underline-offset-4">{more.length} more rankings</summary><ul className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">{more.map((r) => <Rank key={r.cat + r.phase} r={r} />)}</ul></details>}</>}
        <div className="mt-6 grid gap-x-10 gap-y-6 md:grid-cols-2">
          {p.held.length > 0 && <div><h3 className="font-semibold">Records he holds</h3><Links list={p.held} /></div>}
          {p.former.length > 0 && <div><h3 className="font-semibold">Records he used to hold</h3><Links list={p.former} /></div>}
          {p.team.length > 0 && <div><h3 className="font-semibold">Franchise rankings</h3><Links list={p.team.slice(0, 10).map((t) => ({ text: `${ord(t.rank)} in ${t.team} history in ${t.cat}, ${t.value.toLocaleString('en-US')}`, href: t.href }))} /></div>}
          {p.clubs.length > 0 && <div><h3 className="font-semibold">Exclusive clubs</h3><Links list={p.clubs.map((c) => ({ text: `${c.name}: ${c.size === 1 ? 'the only member' : `one of ${c.size.toLocaleString('en-US')}`}`, href: `/record-books?board=${c.id}&focus=${id}` }))} /></div>}
        </div>
        {!top.length && !p.team.length && !p.clubs.length && <p className="mt-3 text-sm text-slate-300">{name} is not in the top 250 of any major career list on file.</p>}
        {p.near.length > 0 && <><h3 className="mt-7 font-semibold">What he is chasing</h3><div className="mt-2 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{p.near.map((c) => <RecordCard key={c.key} c={c} />)}</div></>}
        {p.season.length > 0 && <><h3 className="mt-7 font-semibold">History made this season</h3><div className="mt-2 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{p.season.slice(0, 6).map((c) => <RecordCard key={c.key} c={c} />)}</div><p className="mt-3 text-sm"><Link className="underline underline-offset-4" href={`/records?q=${encodeURIComponent(name)}`}>Everything ABO has recorded for {name}</Link></p></>}
        <p className="mt-4 text-xs text-slate-400">Counted from final box scores through {longDay(NOW.through)}. <Link className="underline" href="/methodology#records">How ABO finds records</Link></p>
      </section>
      <section id="timeline" className={`${className} scroll-mt-20`} aria-labelledby="tl-h">
        <H id="tl-h">Career, year by year</H>
        <Timeline years={years} />
        <p className="mt-5 text-xs text-slate-400">Single games, streaks and exact dates start in 2001–02, when open box scores begin. Earlier seasons show totals, awards, titles and where he stood when the season ended. League-leading averages use one ABO rule for every year.</p>
      </section>
    </>
  )
}
