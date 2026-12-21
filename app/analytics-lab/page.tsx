import { DataStamp } from '@/components/data/data-stamp'
import type { Metadata } from 'next'
import { AnalyticsLab } from '@/components/analytics-lab'

export const metadata: Metadata = {
  title: 'NBA Analytics Lab | A Basketball Omnia',
  description: 'Explore player rankings, customizable statistical models, comparisons, award races and salary efficiency with transparent data coverage.',
}
export default function AnalyticsLabPage() {
  return <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
    <header className="mb-8">
      <p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia · Research &amp; analytics</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-5xl">NBA Analytics Lab</h1>
      <p className="mt-3 max-w-3xl text-slate-300">Build your own statistical model, compare players and connect on-court production to the economics of basketball. Every score is explained and missing data stays missing.</p>
    </header>
      <DataStamp ids={['season-stats', 'advanced', 'value', 'contracts']} className="mb-6" />
    <AnalyticsLab/>
  </main>
}
