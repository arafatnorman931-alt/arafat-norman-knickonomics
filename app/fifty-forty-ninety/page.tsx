import type { Metadata } from 'next'
import { FullHistory } from '@/components/shooting/full-history'
import { RULES_SOURCE, SCAN, SCAN_META } from '@/lib/shooting/archive-scan'
import { FiftyFortyNinety } from '@/components/shooting/fifty-forty-ninety'

export const metadata: Metadata = {
  title: '50–40–90 Club | A Basketball Omnia',
  description:
    'Every NBA 50–40–90 season with makes, attempts and qualification minimums, the closest misses of all time, active players who have done it, the current-season race, player profiles and season comparisons.',
}

export default function FiftyFortyNinetyPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6 flex flex-col gap-3">
        <p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia · Shooting</p>
        <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">The 50–40–90 Club</h1>
        <p className="max-w-3xl text-pretty text-base text-slate-300 md:text-lg">
          Shooting 50% from the field, 40% from three and 90% from the line in one season is the rarest efficiency feat in
          the NBA. Here is every member, every makes-and-attempts line, the seasons that missed by a shot or two, and who is
          chasing it right now.
        </p>
      </header>
      <FiftyFortyNinety><FullHistory rows={SCAN} meta={SCAN_META} source={RULES_SOURCE} /></FiftyFortyNinety>
    </main>
  )
}
