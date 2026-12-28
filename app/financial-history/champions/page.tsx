import type { Metadata } from 'next'
import { Shell, Stat } from '@/components/finhist/shell'
import { TitleCosts } from '@/components/finhist/title-costs'
import { TITLE_COSTS } from '@/lib/finhist/champions'
import { mil, panel } from '@/lib/salary/format'
import { teamTheme } from '@/lib/teams'
export const metadata: Metadata = { title: 'What Every NBA Championship Cost | A Basketball Omnia', description: 'Payroll, luxury tax, cost per win and efficiency for the last 30 NBA champions, in original and today’s dollars.' }
export default function Page() {
  const by = [...TITLE_COSTS].sort((a, b) => b.now - a.now), eff = [...TITLE_COSTS].sort((a, b) => a.capPerWin - b.capPerWin)[0], low = by.at(-1)!, top3 = TITLE_COSTS.filter((t) => t.rank <= 3).length
  return (
    <Shell active="champions" title="The price of a title" intro="What each of the last 30 champions spent on players and tax, and how much each win cost.">
      <dl className="mb-6 grid grid-cols-2 gap-5 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:grid-cols-4 md:p-6"><Stat label="Most expensive, in today’s dollars" value={mil(by[0].now)} note={`${by[0].season} ${by[0].team}`} /><Stat label="Least expensive, in today’s dollars" value={mil(low.now)} note={`${low.season} ${low.team}`} /><Stat label="Most efficient" value={`${eff.season} ${eff.abbr}`} note={`${(eff.capPerWin * 100).toFixed(2)}% of a cap per win`} /><Stat label="Had a top-three payroll" value={`${top3} of ${TITLE_COSTS.length}`} /></dl>
      <TitleCosts rows={TITLE_COSTS} colors={Object.fromEntries(TITLE_COSTS.map((t) => [t.abbr, teamTheme(t.abbr).accent]))} />
      <section className={`${panel} mt-6 text-sm`} aria-labelledby="tm-h"><h2 id="tm-h" className="text-lg font-semibold">How this is worked out</h2><ul className="mt-2 list-disc space-y-2 pl-5 text-slate-300"><li>Cost is player salaries plus luxury tax. Coaches, travel and arenas are not included.</li><li>Cost per win uses regular-season wins only.</li><li>Efficiency divides cost by that season’s salary cap, then by wins. Seasons of 50, 66, 71 and 72 games are scaled to 82.</li><li>A high payroll does not cause a title. Good teams also become expensive because their players earn raises.</li></ul></section>
    </Shell>
  )
}
