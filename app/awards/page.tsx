import type { Metadata } from 'next'
import { AwardsCenter } from '@/components/awards/awards-center'

export const metadata: Metadata = {
  title: 'NBA Awards: Voting History & Races | A Basketball Omnia',
  description: 'Every NBA award winner by season, official vote shares, current award races with ABO win estimates, and fan voting, each clearly labelled.',
}

export default function AwardsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6">
        <p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia · Awards</p>
        <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">NBA award voting</h1>
        <p className="mt-3 max-w-3xl text-slate-300">
          Every winner since each award began, exact vote shares for recent ballots, and ABO’s estimate of who wins next.
          Official results, ABO’s estimates and fan votes are kept strictly apart.
        </p>
      </header>
      <AwardsCenter />
    </main>
  )
}
