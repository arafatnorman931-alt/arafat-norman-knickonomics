import type { Metadata } from 'next'
import { DataStamp } from '@/components/data/data-stamp'
import { TeamSalary } from '@/components/salary/team-salary'
import { FRANCHISES } from '@/lib/franchises'
import { META, STANDINGS_AT, TEAMS, TITLES } from '@/lib/salary/data'
import { TAX_TRACKER_SOURCE } from '@/lib/team-payroll'
import { teamTheme } from '@/lib/teams'

export const metadata: Metadata = { title: 'Team Salary | A Basketball Omnia', description: 'NBA payrolls since 1990–91 ranked in original and today’s dollars, payroll efficiency, the cost of a win, the price of the last 30 championships, and how each team divides its salaries.' }
export default function Page() {
  const names = Object.fromEntries(FRANCHISES.map((f) => [f.abbr, f.name]))
  const colors = Object.fromEntries([...new Set([...FRANCHISES.map((f) => f.abbr), ...TITLES.map((t) => t.abbr)])].map((a) => [a, teamTheme(a).accent]))
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6"><p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia</p><h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">Team Salary</h1><p className="mt-3 max-w-2xl text-pretty text-slate-300 md:text-lg">Which teams spend the most, and which get the most wins for their money.</p></header>
      <DataStamp ids={['contracts', 'cpi', 'standings', 'salary-value']} className="mb-6" />
      <TeamSalary teams={TEAMS} titles={TITLES} names={names} colors={colors} meta={{ ...META, taxSource: TAX_TRACKER_SOURCE, standingsAt: STANDINGS_AT }} />
      <a href="/financial-history/luxury-tax" className="mt-6 flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-white/20 bg-slate-950/80 px-5 py-3 hover:border-[var(--team-accent)]"><span><span className="block font-semibold">Every luxury-tax bill</span><span className="block text-sm text-slate-300">All teams, every season since 2002–03</span></span><span aria-hidden="true">›</span></a>
    </main>
  )
}
