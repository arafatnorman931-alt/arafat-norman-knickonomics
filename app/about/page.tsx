import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'About | A Basketball Omnia',
  description: 'Arafat Norman, founder and developer of A Basketball Omnia, accounting student with a finance minor at Lehman College.',
}

const skills = [
  { area: 'Accounting', detail: 'Income statement and balance-sheet structure, EBITDA vs net income, book vs market value, data labelling standards' },
  { area: 'Finance', detail: 'CPI inflation adjustment, CAGR, margins, payroll-to-revenue, valuation multiples, correlation analysis' },
  { area: 'Business operations', detail: 'Revenue streams, basketball vs business operating costs, luxury-tax mechanics under the 2023 CBA' },
  { area: 'Technology', detail: 'Next.js, React, TypeScript, Tailwind CSS, Recharts, GitHub and Vercel' },
]

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 md:px-8 md:py-14">
      <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">About A Basketball Omnia</h1>
      <section className="mt-6 space-y-4 text-pretty text-base leading-relaxed text-slate-200 md:text-lg">
        <p>Omnia means “everything.” ABO brings NBA statistics, player achievements, news, championship history and the business of basketball together in one place.</p>
        <p>Explore the game through both performance and finance: player contracts, payroll, personnel costs, revenue, operating income, luxury tax and franchise value alongside statistics and historical records.</p>
      </section>
      <h2 className="mt-12 text-2xl font-semibold tracking-tight md:text-3xl">Arafat Norman</h2>
      <p className="mt-2 text-lg text-slate-300">Founder and Developer, A Basketball Omnia</p>

      <section className="mt-8 space-y-4 text-pretty text-base leading-relaxed text-slate-200 md:text-lg">
        <p>
          I am an accounting student with a minor in finance at Lehman College. I created A Basketball Omnia to combine my
          interests in basketball, accounting, financial analysis, business operations, and technology.
        </p>
        <p>
          The purpose of this project is to make sports finance more accessible while demonstrating how accounting and
          financial analysis can be applied to real-world organizations.
        </p>
      </section>

      <section className="mt-10 rounded-2xl border border-white/15 bg-slate-950/80 p-5 md:p-6">
        <h2 className="text-xl font-semibold">What this project demonstrates</h2>
        <dl className="mt-4 divide-y divide-white/10">
          {skills.map((s) => (
            <div key={s.area} className="grid gap-1 py-3 sm:grid-cols-[180px_1fr]">
              <dt className="font-medium">{s.area}</dt>
              <dd className="text-sm text-slate-300">{s.detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-6 rounded-2xl border border-white/15 bg-slate-950/80 p-5 md:p-6">
        <h2 className="text-xl font-semibold">Commitment to data integrity</h2>
        <p className="mt-2 text-sm text-slate-300">
          Every financial figure is labelled Reported, Estimated, Benchmark, Assumption or Data unavailable, with source
          links and reporting periods. Estimated statements are never presented as official or audited, and missing data
          is never replaced with zeros.{' '}
          <a href="/methodology" className="underline underline-offset-4">Read the methodology</a>.
        </p>
      </section>
    </main>
  )
}
