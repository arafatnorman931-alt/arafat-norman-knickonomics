import type { Metadata } from 'next'
import { AwardsCenter } from '@/components/awards/awards-center'

export const metadata: Metadata = {
  title: 'NBA Awards: Voting History & Races | A Basketball Omnia',
  description: 'Official NBA award voting with exact vote shares, historical leaderboards, current award races and fan voting — each kind of ranking clearly labelled.',
}

export default function AwardsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6">
        <p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia · Awards</p>
        <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">NBA award voting</h1>
        <p className="mt-3 max-w-3xl text-slate-300">
          Every vote-getter, exact vote shares that add to 100.00%, and who has dominated the ballots — with official results,
          expert predictions, analytical rankings and fan votes kept strictly apart.
        </p>
      </header>
      <AwardsCenter />
    </main>
  )
}
