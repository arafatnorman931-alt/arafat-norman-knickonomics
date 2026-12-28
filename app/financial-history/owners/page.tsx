import type { Metadata } from 'next'
import Link from 'next/link'
import { DataBadge } from '@/components/data-badge'
import { HistoryPhoto } from '@/components/finhist/photo'
import { Facts, Shell, Sources } from '@/components/finhist/shell'
import { TeamLogo } from '@/components/media'
import { DUMP_ROWS } from '@/lib/dumps/data'
import { OWNERS, spanLabel } from '@/lib/finhist/owners'
import { mil, panel } from '@/lib/salary/format'
export const metadata: Metadata = { title: 'NBA Owners and Their Financial Decisions | A Basketball Omnia', description: 'What Jerry Buss, Jerry Reinsdorf, Mark Cuban, Joe Lacob, Steve Ballmer and other NBA owners spent, said and decided about players, tax and titles.' }
const neg = (n: number) => (n < 0 ? `−${mil(n)}` : mil(n))
export default function Page() {
  return (
    <Shell active="owners" title="Owners and the bill" intro="What nine owners spent, what they said about it, and the players they kept or let go. Motives are shown only when someone stated or reported them.">
      <nav aria-label="Owners" className="mb-6"><ul className="flex flex-wrap gap-2">{OWNERS.map((o) => <li key={o.slug}><a href={`#${o.slug}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-4 text-sm hover:border-white/50"><TeamLogo team={o.abbr} size={22} />{o.name}</a></li>)}</ul></nav>
      <div className="grid gap-6">{OWNERS.map((o) => { const s = o.stats; return (
        <article key={o.slug} id={o.slug} className={`${panel} scroll-mt-20`}>
          <div className={o.photo ? 'grid gap-6 md:grid-cols-[minmax(0,1fr)_220px]' : ''}><div>
            <h2 className="flex items-center gap-3 text-2xl font-semibold md:text-3xl"><TeamLogo team={o.abbr} size={40} />{o.name}</h2>
            <p className="mt-1 text-sm text-slate-400">{o.years}. {o.titles}.</p><p className="mt-3 text-lg text-slate-200">{o.summary}</p>
            {o.words.length > 0 && <ul className="mt-3 space-y-2 text-slate-300">{o.words.map((w) => <li key={w.text} className="border-l-2 border-white/25 pl-3">{w.text} <a className="text-xs text-slate-400 underline" href={w.source.url} target="_blank" rel="noreferrer">{w.source.label}</a></li>)}</ul>}
          </div>{o.photo && <HistoryPhoto id={o.photo} ratio="4 / 5" className="max-w-[220px]" />}</div>
          <h3 className="mt-5 font-semibold">The record, {spanLabel(o)}</h3>
          <div className="mt-2"><Facts rows={[
            ['Player pay: average payroll rank', `${s.rank.toFixed(0)} of about 30`], ['Luxury tax paid', s.tax ? mil(s.tax) : '$0'], ['Seasons over the line', `${s.taxed} of ${s.taxed + s.under}`], ['Largest bill', s.biggest ? `${mil(s.biggest[1])}, ${s.biggest[0]}` : 'None'],
            ['Cost of an average title', s.perTitle ? `${mil(s.perTitle)}, from ${s.titlesOnFile} since 1996–97` : 'No title since 1996–97'], ['Revenue', s.revenue ? `${mil(s.revenue[1])} to ${mil(s.revenue[3])}, ${s.revenue[0]} to ${s.revenue[2]}` : 'Not on file by team'], ['Operating profit', s.operating !== null ? `${neg(s.operating)} over ${s.operatingYears} seasons` : 'Not on file'], ['Paid for the team', <a key="p" className="underline" href={o.paidSource.url} target="_blank" rel="noreferrer">{o.paid}</a>],
          ]} /></div>
          <h3 className="mt-6 font-semibold">Decisions with money in them</h3>
          <ul className="mt-2 divide-y divide-white/10">{o.moves.map((m) => <li key={m.title} className="py-3"><p className="text-sm text-slate-400">{m.when}. {m.kind}.</p><p className="font-medium">{m.title}</p><p className="mt-1 text-slate-300">{m.text}</p><p className="mt-1 text-slate-300"><span className="text-slate-400">{m.proof === 'Stated by the owner or team' ? 'Reason given: ' : m.proof === 'Reported' ? 'Reported: ' : 'From the numbers: '}</span>{m.reason}</p><Sources list={m.sources} className="mt-1.5" /></li>)}</ul>
          <p className="mt-2 text-xs text-slate-400"><DataBadge label="Calculated" /> Totals are added up from this site’s payroll, tax and Forbes records. {o.limits}</p>
          <p className="mt-1 flex flex-wrap gap-x-5 text-sm"><Link className="inline-flex min-h-11 items-center underline underline-offset-4" href={`/financial-history/luxury-tax?team=${o.abbr}`}>Every tax bill</Link><Link className="inline-flex min-h-11 items-center underline underline-offset-4" href={`/financial-history/franchises?team=${o.abbr}`}>Franchise value</Link></p>
        </article>) })}</div>
      <section className={`${panel} mt-6`} aria-labelledby="sd-h"><h2 id="sd-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>More trades made for money</h2><p className="mt-2 text-slate-300">{DUMP_ROWS.length} trades made mainly to move a salary are researched one by one on ABO, with the draft picks they cost.</p><Link href="/salary-dumps" className="mt-2 inline-flex min-h-11 items-center underline underline-offset-4">Open Salary Dumps</Link></section>
    </Shell>
  )
}
