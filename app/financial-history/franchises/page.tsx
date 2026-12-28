import type { Metadata } from 'next'
import { FranchiseMoney, type ClubMoney } from '@/components/finhist/franchises'
import { Shell, Sources } from '@/components/finhist/shell'
import { CROWDS, FORBES, FORBES_SOURCES, OTHER_REVENUE, PENDING_SALE, SALES } from '@/lib/finhist/money'
import { FRANCHISES } from '@/lib/franchises'
import { panel } from '@/lib/salary/format'
import { teamTheme } from '@/lib/teams'
export const metadata: Metadata = { title: 'NBA Franchise Values and Revenue by Year | A Basketball Omnia', description: 'Value, revenue and operating profit of all 30 NBA teams since 2015–16, with purchase prices, attendance and what each figure means.' }
const terms: [string, string][] = [['Revenue', 'All the money a team takes in during a season. Forbes counts it after revenue sharing.'], ['Expenses', 'What it spends: players, staff, travel, arena costs and luxury tax.'], ['Operating profit', 'Revenue minus running costs, before interest, taxes and depreciation. It is not the same as cash the owner keeps.'], ['Franchise value', 'What the whole team might sell for, debt included. No one receives this until there is a sale.'], ['Owner wealth', 'Everything an owner has, from all businesses. A team’s value is often shared by many partners.']]
export default function Page() {
  const clubs: ClubMoney[] = FRANCHISES.map((f) => ({ abbr: f.abbr, name: f.name, owners: f.owners, rows: FORBES[f.abbr], sales: [...SALES.filter((s) => s.abbr === f.abbr), ...(PENDING_SALE.abbr === f.abbr ? [PENDING_SALE] : [])], crowds: CROWDS[f.abbr] ?? [] })).sort((a, b) => a.name.localeCompare(b.name))
  return (
    <Shell active="franchises" title="What a franchise is worth" intro="Eleven seasons of estimates for all 30 teams, and what past owners paid.">
      <FranchiseMoney clubs={clubs} colors={Object.fromEntries(FRANCHISES.map((f) => [f.abbr, teamTheme(f.abbr).accent]))} />
      <section className={`${panel} mt-6`} aria-labelledby="tr-h"><h2 id="tr-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Five things people mix up</h2><dl className="mt-3 divide-y divide-white/10">{terms.map(([k, v]) => <div key={k} className="grid gap-1 py-3 sm:grid-cols-[180px_minmax(0,1fr)]"><dt className="font-semibold">{k}</dt><dd className="text-slate-300">{v}</dd></div>)}</dl></section>
      <section className={`${panel} mt-6`} aria-labelledby="or-h"><h2 id="or-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Where the revenue comes from</h2><p className="mt-2 text-slate-300">Teams do not publish tickets, TV and sponsors separately. These are the reported figures ABO could find.</p><dl className="mt-3 divide-y divide-white/10">{OTHER_REVENUE.map((r) => <div key={r.label} className="grid gap-1 py-3 sm:grid-cols-[180px_minmax(0,1fr)]"><dt className="font-semibold">{r.label}</dt><dd className="text-slate-300">{r.text} <a className="text-xs text-slate-400 underline" href={r.source.url} target="_blank" rel="noreferrer">{r.source.label}</a></dd></div>)}</dl><Sources className="mt-3" list={FORBES_SOURCES} /></section>
    </Shell>
  )
}
