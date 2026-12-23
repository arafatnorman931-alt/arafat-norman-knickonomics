import type { Metadata } from 'next'
import { DataStamp } from '@/components/data/data-stamp'
import { PlayerSalary } from '@/components/salary/player-salary'
import { UNDERPAID } from '@/lib/finessors/underpaid'
import { META, PAST, RATED, SALARIES, TWO_WAYS } from '@/lib/salary/data'

export const metadata: Metadata = { title: 'Player Salary | A Basketball Omnia', description: 'Every listed NBA salary ranked, with estimated production value, ABO ROI, a salary-versus-production chart and the best bargain contracts.' }
export default function Page() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6"><p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia</p><h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">Player Salary</h1><p className="mt-3 max-w-2xl text-pretty text-slate-300 md:text-lg">Who gets paid the most, and who gives the most back on the court.</p></header>
      <DataStamp ids={['contracts', 'salary-value']} className="mb-6" />
      <PlayerSalary rows={[...SALARIES, ...TWO_WAYS]} past={PAST} meta={META} rated={RATED} legends={UNDERPAID} />
    </main>
  )
}
