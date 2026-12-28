import type { Metadata } from 'next'
import Link from 'next/link'
import { Lines } from '@/components/finhist/charts'
import { SERIES } from '@/lib/finhist/colors'
import { Shell, Sources } from '@/components/finhist/shell'
import { CAP_SEASONS } from '@/lib/contracts'
import { GROUPS, RULES } from '@/lib/finhist/regs'
import { panel } from '@/lib/salary/format'
export const metadata: Metadata = { title: 'NBA Salary Cap, Luxury Tax and Apron Rules Explained | A Basketball Omnia', description: 'Plain explanations of the salary cap, floor, luxury tax, repeater tax, aprons, Bird rights, exceptions, supermax, escrow, BRI, revenue sharing and trade matching, with real examples.' }
export default function Page() {
  return (
    <Shell active="rules" title="The money rules, in plain words" intro="Fourteen rules decide who a team can pay. Each has a real example and how it changed.">
      <section className={`${panel} mb-6`} aria-labelledby="ln-h"><h2 id="ln-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>The lines teams plan around</h2><div className="mt-3"><Lines data={[...CAP_SEASONS].reverse().map((s) => ({ season: s.season, cap: s.cap, tax: s.tax, second: s.apron2 }))} series={[{ key: 'cap', name: 'Salary cap', color: SERIES[0] }, { key: 'tax', name: 'Tax line', color: SERIES[1] }, { key: 'second', name: 'Second apron', color: SERIES[2] }]} label="Salary cap, luxury tax line and second apron by season" /></div><Link href="/contracts" className="mt-1 inline-flex min-h-11 items-center text-sm underline underline-offset-4">Every line in a table</Link></section>
      {GROUPS.map((g) => <section key={g} aria-label={g} className="mb-8"><h2 className="mb-3 text-xl font-semibold">{g}</h2><div className="grid gap-3">{RULES.filter((r) => r.group === g).map((r) => (
        <article key={r.id} id={r.id} className={`${panel} scroll-mt-20`}><h3 className="text-lg font-semibold" style={{ color: 'var(--team-accent)' }}>{r.name}</h3><p className="mt-1.5 text-slate-100">{r.what}</p>
          <dl className="mt-3 grid gap-x-8 gap-y-3 text-sm md:grid-cols-3"><div><dt className="text-slate-400">Now</dt><dd>{r.now}</dd></div><div><dt className="text-slate-400">Real example</dt><dd>{r.example}</dd></div><div><dt className="text-slate-400">How it changed</dt><dd>{r.changed}</dd></div></dl>
          {r.link && <Link href={r.link[1]} className="mt-1 inline-flex min-h-11 items-center text-sm underline underline-offset-4">{r.link[0]}</Link>}<Sources list={r.sources} className="mt-2" /></article>))}</div></section>)}
    </Shell>
  )
}
