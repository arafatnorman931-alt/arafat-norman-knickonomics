import Link from 'next/link'
import { PlayerHeadshot } from '@/components/media'
import { HistoryLink, Say } from '@/components/records/say'
import type { Great } from '@/lib/records/portfolio'
import { teamTheme } from '@/lib/teams'

export function Greatness({ list }: { list: Great[] }) {
  return (
    <section aria-labelledby="wg-h" className="mb-12">
      <h2 id="wg-h" className="text-3xl font-bold tracking-tight md:text-5xl">Witnessing Greatness</h2>
      <p className="mt-2 max-w-2xl text-slate-300">The current players who stand highest in NBA history, and what each of them is chasing. <Link href="/methodology#records" className="underline underline-offset-4">How they are chosen</Link></p>
      <ul className="-mx-4 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 md:mx-0 md:px-0">{list.map((g) => { const t = teamTheme(g.team); return (
        <li key={g.id} className="w-[19rem] shrink-0 snap-start md:w-[22rem]"><article data-h={`great_${g.id}`} className="flex h-full flex-col rounded-2xl border border-white/15 bg-slate-950 p-5" style={{ backgroundImage: `linear-gradient(170deg, ${t.primary}88 0%, transparent 50%)` }}>
          <PlayerHeadshot id={`nba-${g.id}`} nbaId={Number(g.id)} name={g.name} team={g.team || undefined} size={96} />
          <h3 className="mt-4 text-balance text-xl font-bold leading-tight"><HistoryLink href={g.href} label={g.headline}>{g.headline}</HistoryLink></h3>
          <ul className="mt-3 space-y-1.5 text-sm text-slate-200">{g.points.map((p) => <li key={p}><Say text={p} marks={p.startsWith('In the playoffs') ? g.pmarks : g.marks} label={g.headline} /></li>)}</ul>
          {g.next && <p className="mt-3 border-l-2 pl-3 text-sm font-medium" style={{ borderColor: t.accent }}><HistoryLink href={g.nextHref} label={g.headline}>{g.next}</HistoryLink></p>}
          <p className="mt-auto flex flex-wrap gap-x-4 pt-4 text-sm"><Link href={`/player/${g.id}#history`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Learn more about {g.name}</Link><HistoryLink href={g.nextHref} label={g.headline} className="inline-flex min-h-11 items-center text-slate-300 underline underline-offset-4">Full list</HistoryLink></p>
        </article></li>) })}</ul>
    </section>
  )
}
