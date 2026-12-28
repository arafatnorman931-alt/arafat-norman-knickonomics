import type { Metadata } from 'next'
import { Shell } from '@/components/finhist/shell'
import { Timeline } from '@/components/finhist/timeline'
export const metadata: Metadata = { title: 'NBA Financial History Timeline | A Basketball Omnia', description: 'Every NBA labor deal, lockout and money moment since 1967: the salary cap, Bird exception, luxury tax, 2016 cap spike and the aprons, with sources.' }
export default function Page() { return <Shell active="timeline" title="How money changed the NBA" intro="Labor deals, lockouts, contracts and tax bills, in order. Open one to see what happened, why, and what is still not proven."><Timeline /></Shell> }
