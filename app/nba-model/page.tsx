import type { Metadata } from 'next'
import { DataStamp } from '@/components/data/data-stamp'

export const metadata: Metadata = {
  title: 'NBA Player Model 2026–27 | A Basketball Omnia',
  description:
    'Player rankings, award races, head-to-head comparisons, team rankings, 2026–27 salaries and cap manager, injury report with salary lost, trade machine and trade block.',
}

export default function NbaModelPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8 md:py-8">
      <header className="mb-4">
        <p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia · 2026–27 season</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight md:text-4xl">NBA Player Model</h1>
        <p className="mt-2 max-w-3xl text-slate-300">
          Rankings, award races, head-to-head, team rankings, salaries and cap manager, injuries, trade machine and
          trade block. Stats from Basketball-Reference.{' '}
          <a href="/nba-model/index.html" target="_blank" rel="noopener" className="underline underline-offset-4">
            Open full screen
          </a>
        </p>
        <DataStamp ids={['season-stats', 'advanced', 'contracts', 'injuries', 'trades']} className="mt-4" />
      </header>
      <iframe
        src="/nba-model/index.html"
        title="NBA Player Model"
        className="h-[calc(100dvh-7rem)] min-h-[640px] w-full rounded-xl border border-white/10 bg-white"
        loading="eager"
      />
    </main>
  )
}
