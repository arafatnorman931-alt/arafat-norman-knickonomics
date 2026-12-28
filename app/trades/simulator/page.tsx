import type { Metadata } from 'next'
import Link from 'next/link'
import { Simulator } from '@/components/trades/simulator'
import { TEAM_NOW } from '@/lib/salary/team-names'
import { ASSETS, CLUBS, DEADLINE, LINES, NETS, TODAY } from '@/lib/trades/data'

export const metadata: Metadata = { title: 'Trade Simulator | A Basketball Omnia', description: 'Build a trade with two to four NBA teams, check it against the salary rules, and see both rosters before and after.' }
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = (await searchParams).player, start = ASSETS.find((a) => a.id === p) ?? null
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-12">
      <p className="text-sm"><Link href="/trades" className="inline-flex min-h-11 items-center underline underline-offset-4">Trade watch</Link></p>
      <header><h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">Trade simulator</h1><p className="mt-3 max-w-3xl text-slate-300">Pick two to four teams and tap the players who move. ABO checks the salary rules and shows each team before and after.</p></header>
      <Simulator assets={ASSETS} clubs={CLUBS} lines={LINES} nets={NETS} today={TODAY} deadline={DEADLINE} names={TEAM_NOW} start={start?.id ?? null} />
      <p className="mt-6 max-w-3xl text-sm text-slate-400">ABO checks salary matching, the aprons, combined salaries, minimum deals, roster size and December trades. It cannot check who owns which picks, trade exceptions, no-trade clauses or trade bonuses, so a real deal could still fail. <Link href="/trades#method" className="underline">How the score works</Link>.</p>
      <a href="/financial-history/calculators?tool=trade" className="mt-6 flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-white/20 bg-slate-950/80 px-5 py-3 hover:border-[var(--team-accent)]"><span><span className="block font-semibold">What would a trade cost in tax?</span><span className="block text-sm text-slate-300">Change the salaries and see the bill</span></span><span aria-hidden="true">›</span></a>
    </main>
  )
}
