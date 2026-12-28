import type { Metadata } from 'next'
import { Shell, Sources, Stat } from '@/components/finhist/shell'
import { TaxHistory, type Slim } from '@/components/finhist/tax'
import { FRANCHISES } from '@/lib/franchises'
import { TAX_ALL, TAX_BY_TEAM, TAX_ROWS, TAX_SOURCES, TAX_TOTALS } from '@/lib/finhist/tax'
import { mil, panel } from '@/lib/salary/format'
import { teamTheme } from '@/lib/teams'
export const metadata: Metadata = { title: 'NBA Luxury Tax History, Every Team and Season | A Basketball Omnia', description: 'Every NBA luxury tax bill since 2002–03: payroll, tax line, amount over, repeater penalties, all-time and season rankings, and where the money goes.' }
export default function Page() {
  const sources = [...new Map([...TAX_SOURCES, ...TAX_ROWS.map((r) => r.source)].map((s) => [s.url, s])).values()], at = new Map(sources.map((s, i) => [s.url, i]))
  const rows: Slim[] = TAX_ROWS.map((r) => [r.end, r.abbr, r.team, r.payroll, Math.round(r.over), r.tax, r.repeater ? 1 : 0, r.precision, r.result, at.get(r.source.url)!, r.note ?? null])
  const paid = TAX_ROWS.filter((r) => r.tax > 0), won = TAX_ROWS.filter((r) => r.title), wonPaying = won.filter((r) => r.tax > 0).length
  return (
    <Shell active="luxury-tax" title="Every luxury-tax bill" intro="Who paid, how much, and whether it bought a title. All 30 teams, every season since the tax began in 2002–03.">
      <dl className="mb-6 grid grid-cols-2 gap-5 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:grid-cols-4 md:p-6"><Stat label="Paid in all" value={mil(TAX_ALL)} /><Stat label="Bills sent" value={String(paid.length)} /><Stat label="Champions that paid" value={`${wonPaying} of ${won.length}`} /><Stat label="Never paid" value={TAX_BY_TEAM.filter((t) => !t.total).map((t) => t.abbr).join(', ')} /></dl>
      <TaxHistory rows={rows} totals={TAX_TOTALS} teams={TAX_BY_TEAM} sources={sources} colors={Object.fromEntries(FRANCHISES.map((f) => [f.abbr, teamTheme(f.abbr).accent]))} owners={Object.fromEntries(FRANCHISES.map((f) => [f.abbr, f.owners]))} />
      <section className={`${panel} mt-6`} aria-labelledby="wg-h"><h2 id="wg-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Where the money goes</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-slate-300"><li>The league adds up each team’s payroll on the last day of the regular season.</li><li>Teams over the line are billed early in the summer.</li><li>Up to half of the pool is split evenly among teams that did not pay. The league uses the rest, partly for revenue sharing.</li></ol>
        <p className="mt-3 text-slate-300">So staying under the line pays twice. In 2023–24 each of 22 teams was due about $12.0 million, while a team one dollar over the line got nothing. A team that spends below the salary floor can lose half of its share.</p>
        <Sources className="mt-3" list={[{ label: 'RealGM: 22 teams share the 2023–24 pool', url: 'https://basketball.realgm.com/wiretap/276125/Warriors-Headline-Eight-Teams-To-Pay-Luxury-Tax-22-Teams-Under-Tax-Each-Receive-$1196M' }, { label: 'ESPN: 2012–13 tax bills', url: 'https://www.espn.com/nba/story/_/id/9465225' }, { label: 'Sports Business Classroom', url: 'https://sportsbusinessclassroom.com/nba-2023-24-luxury-tax-tracker/' }]} /></section>
      <section className={`${panel} mt-6`} aria-labelledby="hc-h"><h2 id="hc-h" className="text-lg font-semibold">How these bills were checked</h2><ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-slate-300"><li>Bills for 2002–03 to 2021–22 were added up and compared with the season and team totals Mark Deeks published in Forbes. All match to within $0.1 million.</li><li>Nine bills in the older table did not fit those totals. They were worked out from the totals and are marked Calculated.</li><li>The amount over the line comes from the bill and that season’s rates.</li><li>Repeater teams are counted by the rule: three paying seasons in the last four.</li><li>2025–26 bills come from press reports in April 2026. Final set-offs can change them slightly.</li></ul><Sources className="mt-3" list={TAX_SOURCES} /></section>
    </Shell>
  )
}
