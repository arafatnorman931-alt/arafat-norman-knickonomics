import type { Metadata } from 'next'
import { DataStamp } from '@/components/data/data-stamp'
import { PlayerWorth } from '@/components/worth/player-worth'
import { EXCEPTIONS } from '@/lib/roster/model'
import { META, SALARY_FLOOR } from '@/lib/salary/data'
import { UNRATED, VALUED } from '@/lib/worth/data'

export const metadata: Metadata = { title: 'What Is This Player Worth? | A Basketball Omnia', description: 'Pick an NBA player and see an estimated fair salary, how it compares with his real pay, similar players, and what a new contract might be worth.' }
export default function Page() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6"><p className="text-sm font-medium text-[var(--team-accent)]">Player Salary</p><h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">What Is This Player Worth?</h1><p className="mt-3 max-w-2xl text-pretty text-slate-300 md:text-lg">Pick a player to see a fair salary for the way he is playing this season.</p></header>
      <DataStamp ids={['contracts', 'player-worth']} className="mb-6" />
      <PlayerWorth players={VALUED} unrated={UNRATED} cap={META.cap} floor={SALARY_FLOOR} veteranMinimum={EXCEPTIONS.minimum} season={META.season} statsAsOf={META.statsAsOf} />
    </main>
  )
}
