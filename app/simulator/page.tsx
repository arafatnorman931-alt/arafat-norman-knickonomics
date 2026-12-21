import { DataStamp } from '@/components/data/data-stamp'
import type { Metadata } from 'next'
import { FinancialSimulator } from '@/components/financial-simulator'

export const metadata: Metadata = {
  title: 'Financial Simulator | A Basketball Omnia',
  description: 'Adjust ticket prices, attendance, salaries and costs to model an NBA team’s revenue, expenses, luxury tax and operating income.',
}

export default function SimulatorPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-8">
        <p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia · Interactive simulator</p>
        <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">Run an NBA team&apos;s P&amp;L</h1>
        <p className="mt-3 max-w-2xl text-pretty text-base text-slate-300 md:text-lg">
          Change ticket prices, attendance, sponsorship, salaries and operating costs. Revenue, expenses, luxury tax and
          profitability recalculate instantly, and the money-flow diagram shows where every dollar goes.
        </p>
      </header>
      <DataStamp ids={['finances']} className="mb-6" />
      <FinancialSimulator />
    </main>
  )
}
