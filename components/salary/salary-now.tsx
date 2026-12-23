// Original Salary with Salary Now directly under it. Used everywhere a salary or payroll is shown.
import { CPI_MONTH, CPI_NOW, CPI_SOURCE_URL, CPI_UPDATED, CURRENT_END, toNow } from '@/lib/cpi'
import { usd } from '@/lib/payroll'
import { mil } from '@/lib/salary/format'

export type Money = 'original' | 'now'
/** One color for "in today's dollars" across the site. */
export const nowText = 'text-sky-300'

/** Compact second line for lists: "Now $68.3M". Pass `year` (season end year), or `now` when it is already worked out. */
export function NowLine({ amount, year, now, className = '' }: { amount?: number; year?: number; now?: number | null; className?: string }) {
  const v = now !== undefined ? now : toNow(amount!, year!)
  return v === null ? <span className={`block text-xs text-slate-500 ${className}`}>No CPI on file</span>
    : <span className={`block text-xs font-medium tabular-nums ${nowText} ${className}`}><span className="sr-only">Salary </span>Now {mil(v)}</span>
}

/** Full-dollar pair for detail views. */
export function SalaryPair({ amount, year, now, team = false, className = '' }: { amount: number; year?: number; now?: number | null; team?: boolean; className?: string }) {
  const v = now !== undefined ? now : toNow(amount, year!)
  const label = team ? 'Team Salary' : 'Salary'
  return (
    <dl className={`tabular-nums ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3"><dt className="text-xs text-slate-400">Original {label}</dt><dd className="font-semibold">{usd.format(amount)}</dd></div>
      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 border-l-2 border-sky-300 pl-2"><dt className="text-xs text-sky-200">{label} Now</dt><dd className={`font-semibold ${nowText}`}>{v === null ? 'No CPI on file' : usd.format(v)}</dd></div>
    </dl>
  )
}

export function MoneyToggle({ value, onChange, team = false }: { value: Money; onChange: (v: Money) => void; team?: boolean }) {
  const w = team ? 'Team Salary' : 'Salary'
  return <div role="group" aria-label="Rank by" className="flex gap-2">{([['original', `Original ${w}`], ['now', `${w} Now`]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={`min-h-11 flex-1 rounded-full border px-3 text-sm sm:flex-none sm:px-4 ${value === k ? (k === 'now' ? 'border-sky-300 bg-sky-300/15 font-semibold text-sky-200' : 'border-white bg-white/15 font-semibold') : 'border-white/20 hover:border-white/50'}`}>{l}</button>)}</div>
}

/** The date of the price data, shown wherever Salary Now appears. */
export function CpiNote({ current = false, className = 'mt-3' }: { current?: boolean; className?: string }) {
  return <p className={`${className} text-xs text-slate-400`}><span className={nowText}>Now</span> means today’s dollars: the original amount × the latest <a className="underline" href={CPI_SOURCE_URL} target="_blank" rel="noreferrer">BLS CPI-U</a> ({CPI_MONTH}, {CPI_NOW.toFixed(3)}) ÷ the CPI-U for the year the season ended. CPI updated {CPI_UPDATED}.{current && ` ${CURRENT_END - 1}–${String(CURRENT_END).slice(-2)} pay is already in today’s dollars, so both amounts match.`} <a className="underline" href="/methodology#inflation">Method</a></p>
}
