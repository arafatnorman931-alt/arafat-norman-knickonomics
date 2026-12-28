import type { Metadata } from 'next'
import { ContractsCenter, type ContractsProps } from '@/components/contracts/contracts-center'
import { DataStamp } from '@/components/data/data-stamp'
import { championSeasons } from '@/lib/champions'
import { CAREER_EARNINGS, EXTENSIONS, FIRST_ROUND_2026, ROOKIE_SCALE_2025 } from '@/lib/contracts'
import { LEAGUE } from '@/lib/league/store'
import { franchiseAbbr, nbaPersonId } from '@/lib/media'
import { fold } from '@/lib/players/search.mjs'
import { INDEX } from '@/lib/history/store'
import { careerNow } from '@/lib/salary/history'

export const metadata: Metadata = {
  title: 'NBA Contracts and Salary Cap | A Basketball Omnia',
  description: 'Salary cap, luxury tax and apron history, maximum and rookie contracts, contract extension values and timelines, career earnings, and a then-and-now salary converter.',
}

export default function ContractsPage() {
  const listed = new Map(LEAGUE.salaries.rows.map((r) => [fold((r as unknown as { name: string }).name) as string, r]))
  const known = new Map<string, string[]>()
  for (const p of INDEX) known.set(fold(p.name), [...(known.get(fold(p.name)) ?? []), p.id])
  const ids: ContractsProps['ids'] = {}
  for (const name of new Set([...EXTENSIONS.map((e) => e.name), ...ROOKIE_SCALE_2025.map((r) => r[0]), ...FIRST_ROUND_2026, ...CAREER_EARNINGS.map((r) => r[0])])) {
    const row = listed.get(fold(name)), same = known.get(fold(name)) ?? known.get(fold(`${name} III`)) ?? []
    const id = (row ? nbaPersonId(row.id) : null) ?? (same.length === 1 ? Number(same[0]) : null)
    if (id && INDEX.some((p) => p.id === String(id))) ids[name] = id
  }
  const rookies = FIRST_ROUND_2026.map((name, i) => { const r = listed.get(fold(name)); return { pick: i + 1, name, team: r ? franchiseAbbr(r.team) ?? r.team : '', salary: r?.amount ?? null } })
  // Example salaries come from the verified title-team records, never typed in here.
  const presets = ([['Michael Jordan', '1997–98'], ["Shaquille O'Neal", '2001–02'], ['Kobe Bryant', '2009–10'], ['Stephen Curry', '2017–18']] as const).flatMap(([name, season]) => {
    const amount = championSeasons.find((s) => s.season === season)?.players.find((p) => p.name === name)?.salary
    return amount ? [{ label: `${name}, ${season}`, season, amount }] : []
  })
  const earned = Object.fromEntries(CAREER_EARNINGS.map(([name, v]) => [name, careerNow(String(ids[name] ?? ''), v)]))
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-8">
        <p className="text-sm font-medium text-[var(--team-accent)]">A Basketball Omnia · Contracts</p>
        <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">NBA contracts and the salary cap</h1>
        <p className="mt-3 max-w-2xl text-pretty text-base text-slate-300 md:text-lg">What teams can spend, what players can sign for, and what past salaries would be worth now.</p>
      </header>
      <DataStamp ids={['contract-values', 'contracts']} className="mb-6" />
      <ContractsCenter ids={ids} rookies={rookies} presets={presets} asOf={LEAGUE.salaries.asOf} earned={earned} />
      <a href="/financial-history/rules" className="mt-6 flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-white/20 bg-slate-950/80 px-5 py-3 hover:border-[var(--team-accent)]"><span><span className="block font-semibold">The money rules, explained</span><span className="block text-sm text-slate-300">Cap, tax, aprons and exceptions, with real examples</span></span><span aria-hidden="true">›</span></a>
    </main>
  )
}
