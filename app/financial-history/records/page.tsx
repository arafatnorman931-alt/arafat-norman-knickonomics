import type { Metadata } from 'next'
import { MoneyRecords } from '@/components/finhist/records'
import { Shell } from '@/components/finhist/shell'
import { BOARD_DATA } from '@/lib/finhist/records'
import { FRANCHISES } from '@/lib/franchises'
import { teamTheme } from '@/lib/teams'
export const metadata: Metadata = { title: 'NBA Financial Records | A Basketball Omnia', description: 'The highest NBA salaries, largest contracts, most expensive payrolls, biggest luxury tax bills, largest franchise sales and most efficient champions.' }
export default function Page() { return <Shell active="records" title="Financial records" intro="The biggest numbers in league history. Open one for the full list."><MoneyRecords boards={BOARD_DATA} colors={Object.fromEntries(FRANCHISES.map((f) => [f.abbr, teamTheme(f.abbr).accent]))} /></Shell> }
