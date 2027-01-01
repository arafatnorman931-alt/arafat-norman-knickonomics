import type { Metadata } from 'next'
import { Dumps } from '@/components/dumps/dumps'
import { TeamLogo } from '@/components/media'
import { mil } from '@/lib/salary/format'
import { NOW_END, nameTeam } from '@/lib/ratings/store'
import { TAXED } from '@/lib/dumps/trades'
import { DUMP_ROWS } from '@/lib/dumps/data'

export const metadata: Metadata = { title: 'Salary Dumps | A Basketball Omnia', description: 'NBA trades made mainly to move salary: what was sent out, what it cost in draft picks, why, and what happened next.' }
export default function Page() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6"><p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia</p><h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">Salary Dumps</h1><p className="mt-3 max-w-2xl text-pretty text-slate-300">Trades where a team’s main goal was to get a salary off its books. Often it had to add draft picks so someone would take it.</p></header>
      <Dumps rows={DUMP_ROWS} now={NOW_END} />
      <section aria-labelledby="tax-h" className="mt-8 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6">
        <h2 id="tax-h" className="text-xl font-semibold">Over the luxury tax now</h2>
        <p className="mt-1 text-sm text-slate-300">{TAXED.length} teams are over the 2026–27 line. The bill depends on payroll at the end of the regular season, and the trade deadline is February 11. Being listed does not mean a team plans a trade.</p>
        <div className="relative mt-3 overflow-x-auto"><table className="w-full text-sm"><caption className="sr-only">Teams over the luxury tax line</caption>
          <thead><tr className="text-xs text-slate-300"><th scope="col" className="py-2 text-left font-medium">Team</th><th scope="col" className="px-2 py-2 text-right font-medium">Over the line</th><th scope="col" className="py-2 pl-2 text-right font-medium">Projected bill</th></tr></thead>
          <tbody className="divide-y divide-white/10">{TAXED.map(([t, over, bill]) => <tr key={t}><th scope="row" className="py-2 text-left font-medium"><span className="flex items-center gap-2"><TeamLogo team={t} size={22} />{nameTeam(t)}</span></th><td className="px-2 py-2 text-right tabular-nums">{mil(over)}</td><td className="py-2 pl-2 text-right tabular-nums">{mil(bill)}</td></tr>)}</tbody></table></div>
        <p className="mt-3 text-xs text-slate-400">From <a className="underline" href="https://www.salaryswish.com/luxury-tax" target="_blank" rel="noreferrer">SalarySwish</a>, read January 1, 2027. Other trackers can differ by a few million dollars. For example, ESPN put Denver’s bill at $29 million after the Aaron Gordon trade.</p>
      </section>
      <section aria-labelledby="how-h" className="mt-8 rounded-2xl border border-white/15 bg-slate-950/80 p-4 text-sm md:p-6">
        <h2 id="how-h" className="text-lg font-semibold">How trades get on this list</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-slate-300">
          <li>A published report must tie the trade to cap space, luxury tax or removing a contract. If money was only part of the reason, the trade says so. ABO does not guess at a team’s motive.</li>
          <li>Salaries are the figures those reports gave, and many are rounded. ABO calculates only the share of that season’s salary cap.</li>
          <li>“Salary removed” subtracts what the team took back. It is left out when the reports do not say.</li>
          <li>“This season” counts trades since June 2026 that changed 2026–27 payrolls. Boston, Denver, Philadelphia and Phoenix also made small tax trades in February 2026. They are not listed because these sources give no exact salaries. <a className="underline" href="https://www.hoopsrumors.com/2026/02/2026-nba-trade-deadline-recap.html" target="_blank" rel="noreferrer">See all deadline trades</a>.</li>
          <li>This describes a team’s money decision. It says nothing about the player’s effort or character.</li>
        </ul>
        <p className="mt-3"><a href="/unfulfilling-salaries" className="underline underline-offset-4">Unfulfilling Salaries</a> covers contracts that returned less than they cost.</p>
      </section>
      <a href="/financial-history/owners" className="mt-6 flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-white/20 bg-slate-950/80 px-5 py-3 hover:border-[var(--team-accent)]"><span><span className="block font-semibold">Owners and the bill</span><span className="block text-sm text-slate-300">What owners spent, and who they let go</span></span><span aria-hidden="true">›</span></a>
    </main>
  )
}
