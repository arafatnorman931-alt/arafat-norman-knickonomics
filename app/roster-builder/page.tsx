import type { Metadata } from 'next'
import { DataStamp } from '@/components/data/data-stamp'
import { RosterBuilder } from '@/components/roster/roster-builder'
import { FRANCHISES } from '@/lib/franchises'
import { LINES, POOL, REAL, TAX_BRACKET } from '@/lib/roster/data'
import { META } from '@/lib/salary/data'

export const metadata: Metadata = { title: 'Build Your Own Roster | A Basketball Omnia', description: 'Build an NBA team under the 2026–27 salary cap, or run a real team with real trade, tax and apron rules, and see how many games it would win.' }
export default function Page() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6"><p className="text-sm font-medium text-[var(--team-accent)]">Team Salary</p><h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">Build Your Own Roster</h1><p className="mt-3 max-w-2xl text-pretty text-slate-300 md:text-lg">Pick {META.season} players at their real salaries and see how many games your team would win.</p></header>
      <DataStamp ids={['contracts', 'roster-builder']} className="mb-6" />
      <RosterBuilder pool={POOL} real={REAL} lines={LINES} bracket={TAX_BRACKET} names={Object.fromEntries(FRANCHISES.map((f) => [f.abbr, f.name]))} season={META.season} statsAsOf={META.statsAsOf} />
    </main>
  )
}
