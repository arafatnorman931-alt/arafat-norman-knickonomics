import { ExternalLink } from 'lucide-react'
import { LABEL_DESCRIPTIONS, type DataLabel, type Figure } from '@/lib/data-labels'
import { usd } from '@/lib/payroll'

const STYLES: Record<DataLabel, string> = {
  Reported: 'border-emerald-300/40 bg-emerald-300/10 text-emerald-200',
  Calculated: 'border-teal-300/40 bg-teal-300/10 text-teal-200',
  Estimated: 'border-sky-300/40 bg-sky-300/10 text-sky-200',
  Benchmark: 'border-violet-300/40 bg-violet-300/10 text-violet-200',
  Assumption: 'border-amber-300/40 bg-amber-300/10 text-amber-200',
  'Not disclosed': 'border-white/20 bg-white/5 text-slate-300',
  'Data unavailable': 'border-white/20 bg-white/5 text-slate-300',
}

export function DataBadge({ label }: { label: DataLabel }) {
  return (
    <span
      title={LABEL_DESCRIPTIONS[label]}
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${STYLES[label]}`}
    >
      {label}
    </span>
  )
}

export function SourceLink({ label, url }: { label: string; url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-white"
    >
      {label}
      <ExternalLink aria-hidden="true" className="size-3" />
    </a>
  )
}

type Format = 'usd' | 'pct' | 'number' | 'multiple'

/** Accounting style for statements: negatives in parentheses. */
export function formatAccounting(value: number): string {
  return value < 0 ? `(${usd.format(Math.abs(value))})` : usd.format(value)
}

export function formatValue(value: number, format: Format = 'usd'): string {
  switch (format) {
    case 'pct':
      return `${(value * 100).toFixed(1)}%`
    case 'number':
      return new Intl.NumberFormat('en-US').format(Math.round(value))
    case 'multiple':
      return `${value.toFixed(1)}×`
    default:
      return value < 0 ? `−${usd.format(Math.abs(value))}` : usd.format(value)
  }
}

/** One labelled figure row: name, value (or "Data unavailable"), badge, and source/method. */
export function FigureRow({ name, figure, format = 'usd' }: { name: string; figure: Figure; format?: Format }) {
  return (
    <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <dt className="text-sm text-slate-300">{name}</dt>
      <dd className="flex flex-col items-start gap-1 sm:items-end sm:text-right">
        <span className="flex flex-wrap items-center gap-2">
          {figure.value !== null && <span className="font-semibold tabular-nums">{formatValue(figure.value, format)}</span>}
          <DataBadge label={figure.label} />
        </span>
        <span className="text-xs text-slate-400">
          {[figure.period, figure.note, figure.method].filter(Boolean).join(' · ')}
          {figure.source && (
            <>
              {' · '}
              <SourceLink label={figure.source.label} url={figure.source.url} />
            </>
          )}
        </span>
      </dd>
    </div>
  )
}

export function LabelLegend() {
  return (
    <ul className="flex flex-wrap gap-2 text-xs" aria-label="Data label legend">
      {(Object.keys(LABEL_DESCRIPTIONS) as DataLabel[]).map((l) => (
        <li key={l} className="flex items-center gap-1.5">
          <DataBadge label={l} />
          <span className="sr-only">{LABEL_DESCRIPTIONS[l]}</span>
        </li>
      ))}
      <li>
        <a href="/methodology#labels" className="underline underline-offset-4">
          What the labels mean
        </a>
      </li>
    </ul>
  )
}

export function Panel({ title, children, id, subtitle }: { title: string; children: React.ReactNode; id?: string; subtitle?: string }) {
  return (
    <section id={id} className="scroll-mt-20 rounded-2xl border border-white/15 bg-slate-950/80 p-5 md:p-6">
      <h2 className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>
        {title}
      </h2>
      {subtitle && <p className="mt-1 text-sm text-slate-300">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}
