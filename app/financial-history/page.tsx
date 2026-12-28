import type { Metadata } from 'next'
import Link from 'next/link'
import { EraSlider, type EraRow } from '@/components/finhist/era-slider'
import { HistoryPhoto } from '@/components/finhist/photo'
import { Shell, Stat } from '@/components/finhist/shell'
import { championSeasons } from '@/lib/champions'
import { toNow } from '@/lib/cpi'
import { EVENTS } from '@/lib/finhist/events'
import { JORDAN } from '@/lib/finhist/jordan'
import { BASE, SECTIONS } from '@/lib/finhist/sections'
import { TAX_ALL, TAX_BY_TEAM, TAX_TOTALS } from '@/lib/finhist/tax'
import { CAP_SEASONS } from '@/lib/contracts'
import { franchiseAbbr } from '@/lib/media'
import { mil, panel } from '@/lib/salary/format'
import { ALL, PAYROLL_HISTORY } from '@/lib/salary/history'
import { TEAMS } from '@/lib/salary/data'
import { TEAM_NOW } from '@/lib/salary/team-names'
import { PAYROLLS, PAYROLL_META } from '@/lib/team-payroll'

export const metadata: Metadata = { title: 'NBA Financial History | A Basketball Omnia', description: 'How money shaped the NBA: the salary cap, luxury tax, lockouts, Michael Jordan’s contracts, owners’ decisions, the price of a title and franchise values.' }
const rows: EraRow[] = [...CAP_SEASONS].reverse().map((s) => {
  const now = s.season === PAYROLL_META.season, pay = now ? [...PAYROLLS.flatMap((t) => t.sure.map((p) => ({ name: p.name, amount: p.amount, abbr: t.team })))].sort((a, b) => b.amount - a.amount)[0] : ALL.filter((r) => r.year === s.end && r.salary).map((r) => ({ name: r.name, amount: r.salary!, abbr: r.abbr ?? '' })).sort((a, b) => b.amount - a.amount)[0]
  const roll = now ? { team: TEAM_NOW[TEAMS[0].team], amount: TEAMS[0].payroll, abbr: TEAMS[0].team } : PAYROLL_HISTORY.filter((r) => r.year === s.end).map((r) => ({ team: r.team, amount: r.payroll, abbr: r.abbr })).sort((a, b) => b.amount - a.amount)[0], champ = championSeasons.find((c) => c.endYear === s.end)
  return { season: s.season, cap: s.cap, capNow: toNow(CAP_SEASONS.at(-1)!.cap, CAP_SEASONS.at(-1)!.end)!, line: s.end === 2005 ? null : s.tax, pay: s.end >= 1991 ? pay ?? null : null, payroll: roll ?? null, tax: TAX_TOTALS.find((t) => t.end === s.end)?.total || null, champion: champ ? franchiseAbbr(champ.abbr) : null }
})
export default function Page() {
  const mj = JORDAN.find((r) => r.end === 1997)!, top = TAX_BY_TEAM[0]
  return (
    <Shell title="NBA Financial History" intro="How contracts, owners, taxes and labor deals shaped the league, from a $3.6 million salary cap to $10 billion franchises.">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section className={panel} aria-labelledby="mj-h">
          <div className="grid gap-5 sm:grid-cols-[190px_minmax(0,1fr)]"><HistoryPhoto id="jordan" ratio="4 / 5" className="max-w-[260px]" />
            <div className="flex flex-col"><p className="text-6xl font-bold tabular-nums md:text-7xl">{Math.round(mj.share * 100)}%</p><h2 id="mj-h" className="mt-2 text-2xl font-semibold leading-tight">Michael Jordan earned more than the entire salary cap</h2><p className="mt-2 text-slate-300">In 1996–97 the Bulls paid him {mil(mj.salary)}. The cap for a whole team was {mil(mj.cap)}, and {mj.below} of {mj.teams} teams paid their full roster less.</p><Link href={`${BASE}/jordan`} className="mt-auto inline-flex min-h-11 items-center pt-2 underline underline-offset-4">See how it happened</Link></div></div>
          <dl className="mt-6 grid grid-cols-2 gap-5 border-t border-white/10 pt-5 md:grid-cols-3"><Stat label="Luxury tax paid since 2002–03" value={mil(TAX_ALL)} /><Stat label="Most by one team" value={mil(top.total)} note={top.name} /><Stat label="Events on the timeline" value={String(EVENTS.length)} note="Each with sources" /></dl>
        </section>
        <EraSlider rows={rows} />
      </div>
      <h2 className="mb-4 mt-10 text-xl font-semibold tracking-tight md:text-2xl">Explore</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{SECTIONS.map((s) => <li key={s.id}><Link href={`${BASE}/${s.id}`} className="group flex h-full min-h-28 items-center justify-between gap-4 rounded-2xl border border-white/15 bg-slate-950/75 p-5 transition-colors hover:border-[var(--team-accent)] hover:bg-slate-900"><span><span className="block text-lg font-semibold leading-tight">{s.title}</span><span className="mt-1 block text-sm text-slate-300">{s.detail}</span></span><span aria-hidden="true" className="text-2xl text-slate-400 group-hover:text-white">›</span></Link></li>)}</ul>
      <section className={`${panel} mt-10`} aria-labelledby="hn-h"><h2 id="hn-h" className="text-lg font-semibold">How to read the numbers</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-slate-300"><li>Every figure links to its source. Anything ABO worked out is marked Calculated or Estimated.</li><li>Team value and revenue are Forbes estimates. NBA teams do not publish audited accounts.</li><li>“Not proven” marks what people say about an owner’s motive that the sources do not show.</li><li>Payroll adds up listed salaries. The league’s own tax count can differ slightly.</li></ul>
        <p className="mt-3 flex flex-wrap gap-x-5 text-sm">{[['Player salaries', '/player-salary'], ['Team salaries', '/team-salary'], ['Champions', '/champions'], ['Trades', '/trades'], ['Salary dumps', '/salary-dumps'], ['Methodology', '/methodology#financial-history']].map(([l, h]) => <Link key={h} href={h} className="inline-flex min-h-11 items-center underline underline-offset-4">{l}</Link>)}</p></section>
    </Shell>
  )
}
