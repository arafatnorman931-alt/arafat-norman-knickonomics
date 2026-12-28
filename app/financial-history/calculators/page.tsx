import type { Metadata } from 'next'
import { Calculators, type Preset } from '@/components/finhist/calculators'
import { Shell } from '@/components/finhist/shell'
import { TITLE_COSTS } from '@/lib/finhist/champions'
import { lineOf } from '@/lib/finhist/rules'
import { TAX_ROWS, repeaterIn } from '@/lib/finhist/tax'
import { TEAM_NOW } from '@/lib/salary/team-names'
import { PAYROLLS } from '@/lib/team-payroll'
export const metadata: Metadata = { title: 'NBA Luxury Tax and Salary Calculators | A Basketball Omnia', description: 'Work out an NBA luxury tax bill under any season’s rules, the cost of a roster or trade, inflation-adjusted salaries, contract comparisons and cost per win.' }
export default function Page() {
  const presets: Preset[] = TAX_ROWS.filter((r) => r.tax > 0).map((r) => ({ end: r.end, abbr: r.abbr, name: r.team, payroll: Math.round(lineOf(r.end)!.tax! + r.over), repeater: r.repeater, tax: r.tax })).sort((a, b) => b.end - a.end || b.tax - a.tax)
  const rosters = PAYROLLS.map((t) => ({ abbr: t.team, name: TEAM_NOW[t.team], repeater: repeaterIn(t.team, 2027), players: t.sure.map((p): [string, number] => [p.name, p.amount]) })).sort((a, b) => a.name.localeCompare(b.name))
  return <Shell active="calculators" title="Run the numbers" intro="Change a salary and see the cost straight away. The tax calculator uses the real rules of the season you pick."><Calculators presets={presets} rosters={rosters} champions={TITLE_COSTS.map((t) => ({ season: t.season, team: t.team, capPerWin: t.capPerWin }))} /></Shell>
}
