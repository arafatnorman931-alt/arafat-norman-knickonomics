import type { Metadata } from 'next'
import { StatsCenter } from '@/components/stats/stats-center'

export const metadata: Metadata = {
  title: 'NBA Stats Center | A Basketball Omnia',
  description: 'Live NBA scores and box scores, this week’s schedule and current-season leaders, with update times and delayed-data labels.',
}

export default function StatsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6">
        <p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia · Stats</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-5xl">NBA stats center</h1>
        <p className="mt-3 max-w-3xl text-slate-300">Live scores, box scores, the week ahead and current-season leaders. Every panel shows when it last updated and flags delayed data.</p>
        <a href="/analytics-lab" className="mt-4 inline-block rounded-xl border border-[var(--team-accent)] bg-slate-950/70 px-4 py-3 text-sm font-semibold hover:bg-white/10">Open NBA Analytics Lab</a>
      </header>
      <StatsCenter />
    </main>
  )
}
