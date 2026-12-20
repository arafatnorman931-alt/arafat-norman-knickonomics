import { ChampionsDashboard } from '@/components/champions-dashboard'

const highlights = [
  { value: '30', label: 'Championship seasons', href: '/#roster' },
  { value: '30 teams', label: 'Forbes revenue & operating income', href: '/finances' },
  { value: 'CPI-U', label: 'Adjusted to 2026 dollars', href: '/#inflation-tools' },
  { value: 'P&L', label: 'Interactive team simulator', href: '/simulator' },
]

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-8 flex flex-col gap-3">
        <p className="text-sm font-medium text-foreground/90">
          <span className="text-[var(--team-accent)] transition-colors duration-500">Champonomics</span>
          <span aria-hidden="true"> — </span>
          The Finances Behind Every NBA Champion
        </p>
        <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">
          What does it cost to build an NBA champion?
        </h1>
        <p className="max-w-2xl text-pretty text-base text-muted-foreground md:text-lg">
          Pick any of the last 30 championship seasons to see the title team&apos;s roster, every player&apos;s salary
          and share of payroll, staff pay, records, luxury tax and business results, in original and 2026 dollars.
        </p>
        <a href="/analytics-lab" className="w-fit rounded-xl border border-[var(--team-accent)] bg-slate-950/70 px-4 py-3 text-sm font-semibold hover:bg-white/10">Explore the NBA Analytics Lab</a>
      </header>

      <section
        id="about-project"
        aria-labelledby="about-heading"
        className="mb-10 overflow-hidden rounded-2xl border border-white/15 bg-slate-950/70 shadow-lg backdrop-blur"
      >
        <div
          className="h-1 transition-colors duration-500"
          style={{ background: 'linear-gradient(90deg, var(--team-primary), var(--team-secondary))' }}
        />
        <div className="grid gap-6 p-5 md:grid-cols-[1.4fr_1fr] md:p-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--team-accent)] transition-colors duration-500">
              About this project
            </p>
            <h2 id="about-heading" className="mt-2 text-xl font-semibold md:text-2xl">
              Champonomics by Arafat Analytics
            </h2>
            <p className="mt-3 text-pretty text-base leading-relaxed text-slate-200 md:text-lg">
              An NBA financial analysis platform that applies accounting and finance to championship teams: payroll,
              personnel costs, revenue, operating income, luxury tax and franchise value.
            </p>
            <p className="mt-3 text-sm text-slate-400">
              Every figure is labelled Reported, Estimated, Benchmark, Assumption or Data unavailable, with sources and
              methods linked. Missing data is never filled with zeros or guesses.{' '}
              <a href="/about" className="underline underline-offset-4">About the creator</a>
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-3 self-center">
            {highlights.map((h) => (
              <li key={h.label}>
                <a href={h.href} className="block h-full rounded-xl border border-white/10 bg-white/5 p-4 hover:border-[var(--team-accent)]">
                  <p className="text-lg font-bold">{h.value}</p>
                  <p className="text-xs text-slate-400">{h.label}</p>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ChampionsDashboard />
    </main>
  )
}
