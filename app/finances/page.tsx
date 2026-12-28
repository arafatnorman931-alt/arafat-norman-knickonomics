import { DataStamp } from '@/components/data/data-stamp'
import { FORBES_SEASONS } from '@/lib/franchises'
import type { Metadata } from 'next'
import { FinancesDashboard } from '@/components/finances-dashboard'
import { NOW } from '@/lib/contracts'
import { PAYROLL_HISTORY } from '@/lib/salary/history'
import { CORRECTED, PAYROLLS, PAYROLL_META, TAX_TRACKER_SOURCE } from '@/lib/team-payroll'

export const metadata: Metadata = {
  title: 'Team Finances | A Basketball Omnia',
  description: 'Revenue, expenses, estimated financial statements, ownership and franchise valuation for all 30 NBA teams.',
}

export default function FinancesPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-8">
        <p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia · Team finances</p>
        <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">How NBA franchises make and spend money</h1>
        <p className="mt-3 max-w-2xl text-pretty text-base text-slate-300 md:text-lg">
          Revenue, operating income, estimated financial statements and franchise valuations for every NBA team, built
          from Forbes&apos; published estimates and labelled line by line.
        </p>
      </header>
      <DataStamp ids={['finances', 'contracts']} className="mb-6" />
      <FinancesDashboard history={PAYROLL_HISTORY.filter((r) => FORBES_SEASONS.some((s) => s === r.season))} payroll={{ payrolls: PAYROLLS, ...PAYROLL_META, taxSource: TAX_TRACKER_SOURCE, corrected: CORRECTED, lines: { cap: NOW.cap, tax: NOW.tax!, apron1: NOW.apron1!, apron2: NOW.apron2! } }} />
      <a href="/financial-history/franchises" className="mt-6 flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-white/20 bg-slate-950/80 px-5 py-3 hover:border-[var(--team-accent)]"><span><span className="block font-semibold">Franchise values since 2015–16</span><span className="block text-sm text-slate-300">Eleven seasons of value, revenue and profit</span></span><span aria-hidden="true">›</span></a>
    </main>
  )
}
