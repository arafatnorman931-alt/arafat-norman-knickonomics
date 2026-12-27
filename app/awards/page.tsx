import type { Metadata } from 'next'
import { RaceHub } from '@/components/awards/race/hub'
import { AwardsCenter } from '@/components/awards/awards-center'
import { voteLines } from '@/lib/awards/lines'

export const metadata: Metadata = {
  title: 'NBA Awards: Voting History & Races | A Basketball Omnia',
  description: 'Every NBA award winner by season, official vote shares, current award races with ABO win estimates, and fan voting, each clearly labelled.',
}

export default function AwardsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6">
        <p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia · Awards</p>
        <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">Awards</h1>
        <p className="mt-3 max-w-3xl text-slate-300">
          ABO’s own Player of the Year, predictions for every NBA award, and the NBA award voting of the past.
          Official results, ABO’s predictions and fan votes are kept strictly apart.
        </p>
      </header>
      <RaceHub />
      <AwardsCenter lines={voteLines()} />
    </main>
  )
}
