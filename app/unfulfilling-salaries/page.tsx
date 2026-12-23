import type { Metadata } from 'next'
import { DataStamp } from '@/components/data/data-stamp'
import { Finessors } from '@/components/finessors/finessors'
import { FINESSORS } from '@/lib/finessors/data'
import { META, SALARIES, TEAMS } from '@/lib/salary/data'
import { teamTheme } from '@/lib/teams'

export const metadata: Metadata = { title: 'Unfulfilling Salaries | A Basketball Omnia', description: 'NBA contracts that paid far more than the production they returned: rankings, the ABO Finesse Index, records and the story behind each deal.' }
export default function Page() {
  const played = new Map(TEAMS.map((t) => [t.team, t.w + t.l]))
  const now = SALARIES.filter((r) => r.worth && r.games && r.worth.high < r.salary).map((r) => ({ id: r.id, bref: r.bref, name: r.name, team: r.team, pos: r.pos, salary: r.salary, value: r.worth!.value, high: r.worth!.high, gap: -r.worth!.surplus, games: r.games!, injury: r.injury, perGame: (r.salary * (played.get(r.team) ?? 0)) / 82 / r.games! })).sort((a, b) => b.gap - a.gap).slice(0, 60)
  const idle = SALARIES.filter((r) => !r.games && r.salary >= 5e6).map(({ id, bref, name, team, salary, injury }) => ({ id, bref, name, team, salary, injury }))
  const colors = Object.fromEntries([...new Set(FINESSORS.map((f) => f.team))].map((t) => [t, teamTheme(t).accent]))
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6"><p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia</p><h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">Unfulfilling Salaries</h1><p className="mt-3 max-w-2xl text-pretty text-slate-300 md:text-lg">The contracts that paid far more than the production they got back.</p><p className="mt-2 max-w-2xl text-sm text-slate-400">This measures money against basketball. Getting hurt or playing worse is not dishonest, and these players were owed every dollar they signed for.</p></header>
      <DataStamp ids={['finessors', 'contracts']} className="mb-6" />
      <Finessors rows={FINESSORS} now={now} idle={idle} colors={colors} meta={META} />
    </main>
  )
}
