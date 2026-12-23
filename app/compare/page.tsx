import { DataStamp } from '@/components/data/data-stamp'
import type { Metadata } from 'next'
import { ChampionshipCompare } from '@/components/championship-compare'

export const metadata: Metadata = {
  title: 'Compare Champions | A Basketball Omnia',
  description: 'Compare NBA championship teams side by side: payroll, inflation-adjusted payroll, revenue, luxury tax, attendance and efficiency.',
}

export default function ComparePage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-8">
        <p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia · Championship comparison</p>
        <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">Compare championship teams across generations</h1>
        <p className="mt-3 max-w-2xl text-pretty text-base text-slate-300 md:text-lg">
          Payrolls are converted to today’s dollars with BLS CPI-U so a 1997 roster and a 2026 roster can be compared on
          purchasing power. Every cell shows its data label.
        </p>
      </header>
      <DataStamp ids={['finances']} className="mb-6" />
      <ChampionshipCompare />
    </main>
  )
}
