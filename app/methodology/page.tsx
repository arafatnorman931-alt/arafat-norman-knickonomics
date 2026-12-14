import type { Metadata } from 'next'
import { DataBadge, SourceLink } from '@/components/data-badge'
import { CPI_2026, CPI_2026_LATEST_MONTH, CPI_SOURCE_URL } from '@/lib/cpi'
import { LABEL_DESCRIPTIONS, type DataLabel } from '@/lib/data-labels'
import { FORBES_LISTS } from '@/lib/franchises'
import { REPEATER_RATES, STANDARD_RATES, TAX_LEVEL_2025_26 } from '@/lib/luxury-tax'
import { usd } from '@/lib/payroll'

export const metadata: Metadata = {
  title: 'Methodology & Sources | Champonomics',
  description: 'How Champonomics labels, sources and calculates every figure: CPI-U inflation, Forbes estimates, luxury tax and financial ratios.',
}

const SOURCES = [
  { label: 'Basketball-Reference', url: 'https://www.basketball-reference.com/', use: 'Rosters, coaches, executives, records, playoff results, attendance' },
  { label: 'HoopsHype salaries', url: 'https://hoopshype.com/salaries/', use: 'Historical player salaries and team payrolls' },
  { label: 'Spotrac', url: 'https://www.spotrac.com/nba/', use: 'Team payrolls and luxury-tax estimates' },
  { label: 'Patricia Bender NBA salary archive', url: 'https://www.eskimo.com/~pbender/', use: 'Player salaries for title seasons 2000–01 to 2015–16 (cross-checked against existing entries)' },
  { label: 'SalarySwish', url: 'https://www.salaryswish.com/', use: 'Player contracts for title seasons 2018–19 onward, including two-way deals' },
  { label: 'Mark Deeks luxury-tax data (via Sky Sport, ShamSports, ESPN)', url: 'https://sport.sky.it/nba/2022/10/16/nba-luxury-tax-storia-classifica', use: 'Official luxury-tax bills of every champion since 2002–03' },
  { label: FORBES_LISTS['2025–26'].source.label, url: FORBES_LISTS['2025–26'].source.url, use: '2025–26 revenue, operating income and value for all 30 teams' },
  { label: FORBES_LISTS['2024–25'].source.label, url: FORBES_LISTS['2024–25'].source.url, use: '2024–25 revenue, operating income and value for all 30 teams' },
  { label: 'U.S. Bureau of Labor Statistics CPI-U', url: CPI_SOURCE_URL, use: 'Inflation adjustment' },
  { label: 'ShamSports CBA Glossary (luxury tax)', url: 'https://www.shamsports.com/cbaglossary/luxurytax.htm', use: '2023 CBA tax rates' },
  { label: 'Sheppard Mullin — 2023 CBA summary', url: 'https://www.sheppard.com/insights/blogs/from-soft-caps-to-hard-lines-how-the-nbas-latest-cba-reshapes-spending-and-teambuilding-strategy', use: '2025–26 tax level' },
]

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 rounded-2xl border border-white/15 bg-slate-950/80 p-5 text-sm leading-relaxed text-slate-300 md:p-6">
      <h2 className="mb-3 text-xl font-semibold text-white">{title}</h2>
      {children}
    </section>
  )
}

export default function MethodologyPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10 md:px-8 md:py-14">
      <header>
        <p className="text-sm font-medium text-[var(--team-accent)]">Champonomics · Methodology</p>
        <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">How every number is sourced and calculated</h1>
      </header>

      <Section id="labels" title="Data labels">
        <ul className="space-y-2">
          {(Object.keys(LABEL_DESCRIPTIONS) as DataLabel[]).map((l) => (
            <li key={l} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-3">
              <DataBadge label={l} />
              <span>{LABEL_DESCRIPTIONS[l]}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3">
          A reported $0 (for example, a team that paid no luxury tax) is a true zero. A missing figure is always shown as
          “Data unavailable” and is excluded from totals — partial totals are labelled as partial.
        </p>
      </Section>

      <Section id="inflation" title="Inflation adjustment (CPI-U)">
        <p>
          Amount in 2026 dollars = original amount × (CPI-U 2026 ÷ CPI-U for the calendar year the season ended).
          CPI-U is the BLS all-items, U.S. city average, not seasonally adjusted index (1982–84 = 100). 2026 uses the
          provisional January–{CPI_2026_LATEST_MONTH} average ({CPI_2026}); it will be updated when BLS publishes the
          full-year average. The 2025 average excludes October 2025, which BLS did not collect.
        </p>
        <p className="mt-2">
          Percentage difference = (2026 value ÷ original − 1). Inflation-adjusted figures measure purchasing power only.
          They are not what a roster would cost under today&apos;s salary cap, because NBA salaries have grown much faster
          than consumer prices.
        </p>
      </Section>

      <Section id="forbes" title="Revenue, operating income and franchise value">
        <p className="mb-2">
          Forbes lists published before October 2021 used the previous season&apos;s financials (the January 2016 list
          reflects 2014–15). Each historical figure is matched to the season it describes, and its value comes from that
          same list. Older figures are cited from news coverage of each Forbes list, linked beside every number.
        </p>
        <p>
          Team-level revenue, operating income and value are Forbes estimates. Forbes revenue is net of revenue sharing
          and arena debt service; operating income is earnings before interest, taxes, depreciation and amortization
          (EBITDA); value is enterprise value (equity plus net debt). NBA teams are private, so no audited statements
          exist. Champonomics labels these figures “Reported” because they are published by a credible source, and
          always captions them as Forbes estimates.
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Operating expenses (implied) = revenue − operating income. <DataBadge label="Estimated" /></li>
          <li>Operating margin = operating income ÷ revenue. <DataBadge label="Estimated" /></li>
          <li>Payroll-to-revenue = player payroll ÷ revenue, only where both exist for the same season. <DataBadge label="Estimated" /></li>
          <li>Revenue growth = (this season ÷ prior season − 1). <DataBadge label="Estimated" /></li>
          <li>Implied annual appreciation = (latest value ÷ purchase price)^(1 ÷ years) − 1. Nominal; not an investor return. <DataBadge label="Estimated" /></li>
          <li>Net income, balance-sheet assets, liabilities and book equity are not published for NBA teams. <DataBadge label="Data unavailable" /></li>
        </ul>
      </Section>

      <Section id="luxury-tax" title="Luxury tax">
        <p>
          Reported tax bills for championship teams come from Spotrac data as published by Bleacher Report and others. The
          simulator estimates tax with the 2023 CBA schedule for 2025–26 onward: for each bracket above the tax level
          ({usd.format(TAX_LEVEL_2025_26)} in 2025–26) the rate per $1 is {STANDARD_RATES.map((r) => `$${r.toFixed(2)}`).join(', ')}
          {' '}(repeaters: {REPEATER_RATES.map((r) => `$${r.toFixed(2)}`).join(', ')}), then +$0.50 per further bracket.
          The bracket size grows with the cap; the simulator uses a $6M bracket as an <DataBadge label="Assumption" />.
          Official tax is computed on CBA “team salary”, which can differ from a simple payroll sum.
        </p>
      </Section>

      <Section id="payroll" title="Payroll and staff pay">
        <p>
          Player salaries are entered individually from the sources listed on each season. Where a source publishes a
          team total, that total is used; otherwise the payroll is the sum of verified salaries and marked partial when
          any salary is missing. Staff pay appears only where a contract was reported by a major outlet, converted to a
          per-season average and labelled Estimated. Other staff categories are Data unavailable.
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Players traded during a title season keep their full-season salary, with a note.</li>
          <li>Partial-season contracts (10-day, late signings) show the prorated amount actually earned.</li>
          <li>2011–12 salaries are full contract amounts; that lockout season paid 66 of 82 games.</li>
          <li>Two-way contracts are listed per player but excluded from payroll, because they are not CBA team salary.</li>
          <li>Players bought out elsewhere and re-signed for a prorated minimum stay unavailable rather than showing another team&apos;s contract.</li>
        </ul>
      </Section>

      <Section id="causation" title="Correlation is not causation">
        <p>
          The relationships section reports Pearson correlation across all 30 teams. Large markets, new arenas and local
          media deals raise both revenue and value, and championships can follow or precede spending. Champonomics does
          not claim that payroll causes titles or that titles cause valuation gains.
        </p>
      </Section>

      <Section id="sources" title="Primary sources">
        <ul className="space-y-2">
          {SOURCES.map((s) => (
            <li key={s.url}>
              <SourceLink label={s.label} url={s.url} /> — {s.use}
            </li>
          ))}
        </ul>
        <p className="mt-3">Specific articles (ownership sales, coach contracts, tax bills) are linked next to each figure.</p>
      </Section>
    </main>
  )
}
