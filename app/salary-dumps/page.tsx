import type { Metadata } from 'next'
import { Dumps } from '@/components/dumps/dumps'
import { DUMP_ROWS } from '@/lib/dumps/data'

export const metadata: Metadata = { title: 'Salary Dumps | A Basketball Omnia', description: 'NBA trades made mainly to move salary: what was sent out, what it cost in draft picks, why, and what happened next.' }
export default function Page() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6"><p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia</p><h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">Salary Dumps</h1><p className="mt-3 max-w-2xl text-pretty text-slate-300">Trades where a team’s main goal was to get a salary off its books. Often it had to add draft picks so someone would take it.</p></header>
      <Dumps rows={DUMP_ROWS} />
      <section aria-labelledby="how-h" className="mt-8 rounded-2xl border border-white/15 bg-slate-950/80 p-4 text-sm md:p-6">
        <h2 id="how-h" className="text-lg font-semibold">How trades get on this list</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-slate-300">
          <li>A published report must say the trade was made to clear cap space, cut luxury tax or remove a contract. ABO does not guess at a team’s motive.</li>
          <li>Salaries are the figures those reports gave, and many are rounded. ABO calculates only the share of that season’s salary cap.</li>
          <li>“Salary removed” subtracts what the team took back. It is left out when the reports do not say.</li>
          <li>This describes a team’s money decision. It says nothing about the player’s effort or character.</li>
        </ul>
        <p className="mt-3"><a href="/unfulfilling-salaries" className="underline underline-offset-4">Unfulfilling Salaries</a> covers contracts that returned less than they cost.</p>
      </section>
    </main>
  )
}
