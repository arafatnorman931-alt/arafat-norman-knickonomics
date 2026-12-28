import { ChampionsDashboard } from '@/components/champions-dashboard'

export const metadata = { title: 'NBA Champions | A Basketball Omnia', description: 'Championship rosters, salaries, team finances and inflation-adjusted payrolls.' }

export default function ChampionsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-8 flex flex-col gap-3">
        <p className="text-sm font-medium text-foreground/90">
          <span className="text-[var(--team-accent)] transition-colors duration-500">A Basketball Omnia</span>
          <span aria-hidden="true"> — </span>
          Everything Basketball. Beyond the Numbers.
        </p>
        <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">
          What does it cost to build an NBA champion?
        </h1>
        <p className="max-w-2xl text-pretty text-base text-muted-foreground md:text-lg">
          Pick any of the last 30 championship seasons to see the title team&apos;s roster, every player&apos;s salary
          and share of payroll, staff pay, records, luxury tax and business results, in original and today’s dollars.
        </p>
        <a href="/analytics-lab" className="w-fit rounded-xl border border-[var(--team-accent)] bg-slate-950/70 px-4 py-3 text-sm font-semibold hover:bg-white/10">Explore the NBA Analytics Lab</a>
      </header>

      <ChampionsDashboard />
      <a href="/financial-history/champions" className="mt-6 flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-white/20 bg-slate-950/80 px-5 py-3 hover:border-[var(--team-accent)]"><span><span className="block font-semibold">The price of a title</span><span className="block text-sm text-slate-300">What the last 30 champions spent, ranked</span></span><span aria-hidden="true">›</span></a>
    </main>
  )
}
