import { CpiNote, NowLine, SalaryPair } from '@/components/salary/salary-now'
import { CURRENT_END } from '@/lib/cpi'
import { usd } from '@/lib/payroll'
import { careerPay } from '@/lib/salary/history'

const list = (l: string[]) => (l.length > 8 ? `${l.slice(0, 6).join(', ')} and ${l.length - 6} more` : l.join(', '))
/** Pay by season on a profile: each season's Original Salary with Salary Now under it, then the career sums. */
export function PayHistory({ id, className }: { id: string; className: string }) {
  const c = careerPay(id)
  if (!c) return null
  const live = c.last === CURRENT_END, whole = c.whole
  return (
    <section className={className} aria-labelledby="pay-h">
      <h2 id="pay-h" className="text-xl font-semibold md:text-2xl" style={{ color: 'var(--team-accent)' }}>Salary history</h2>
      <div className="mt-3 max-w-md rounded-xl border border-white/10 bg-white/5 p-4">
        <p className="mb-2 text-sm font-semibold">{whole ? 'Career earnings' : 'Earnings on file'}, {c.rows.length} {c.rows.length === 1 ? 'season' : 'seasons'}{live ? ', counting all of this season' : ''}</p>
        <SalaryPair amount={c.total} now={c.now} />
      </div>
      <p className="mt-2 text-sm text-slate-300">Salary Now adjusts each season on its own, then adds them.{c.missing.length > 0 && ` Not on file and not counted: ${list(c.missing)}.`}{c.gaps.length > 0 && ` No games and no salary on file: ${list(c.gaps)}. If a team paid him then, it is not counted.`}</p>
      <div className="mt-4 max-h-[28rem] overflow-y-auto">
        <table className="w-full text-sm tabular-nums"><caption className="sr-only">Salary by season, original and in today’s dollars</caption>
          <thead className="sticky top-0 bg-slate-950 text-xs text-slate-400"><tr><th scope="col" className="py-2 text-left font-normal">Season</th><th scope="col" className="text-right font-normal">Original Salary<span className="block text-sky-300">Salary Now</span></th></tr></thead>
          <tbody>{[...c.rows].reverse().map((r) => <tr key={r.year} className="border-t border-white/10 align-top"><th scope="row" className="py-2 pr-3 text-left font-medium">{r.season}{r.year === CURRENT_END && <span className="font-normal text-slate-400"> (scheduled, full season)</span>}<span className="block text-xs font-normal text-slate-400">{r.team ? `${r.team} · ` : ''}<a href={r.source} target="_blank" rel="noreferrer" className="underline">Source<span className="sr-only"> for {r.season}</span></a>{r.note && /team/.test(r.note) && !/^(Reported|Listed|Two-way)/.test(r.note) ? <span className="block">{r.note}</span> : ''}</span></th><td className="py-2 text-right font-semibold">{usd.format(r.salary)}<NowLine now={r.now} className="font-semibold" /></td></tr>)}</tbody></table>
      </div>
      <CpiNote current={live} />
      <p className="mt-1 text-xs text-slate-400">Listed salary before tax. Bonuses, prorated deals and the shortened 2019–20 season can make actual pay differ. Future contract years are not included.</p>
    </section>
  )
}
