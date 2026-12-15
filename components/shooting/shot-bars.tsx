import { KIND_LABEL, THRESHOLDS, fmtPct, makesAttempts, makesShort, meets, pctOf, type Kind, type ShootingLine } from '@/lib/shooting/core'

// Bar scale per stat so the threshold sits at a readable spot: FG/3P 0–100%, FT 50–100%.
const SCALE: Record<Kind, [number, number]> = { fg: [0.25, 0.65], tp: [0.2, 0.6], ft: [0.7, 1] }

function pos(kind: Kind, value: number): number {
  const [lo, hi] = SCALE[kind]
  return Math.min(100, Math.max(0, ((value - lo) / (hi - lo)) * 100))
}

/** One shooting percentage as a bar with a marker at the 50/40/90 line. */
export function ShotBar({ line, kind, color, compact = false }: { line: ShootingLine; kind: Kind; color: string; compact?: boolean }) {
  const p = pctOf(line, kind)
  const [m, a] = makesAttempts(line, kind)
  const ok = meets(line, kind)
  const short = makesShort(line, kind)
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-slate-400">{KIND_LABEL[kind]}</span>
        <span className={`font-semibold tabular-nums ${ok ? 'text-emerald-300' : 'text-amber-200'}`}>
          {fmtPct(p)}
          <span className="sr-only">{ok ? ' meets the line' : ' below the line'}</span>
        </span>
      </div>
      <div className="relative mt-1 h-2 rounded-full bg-white/10" aria-hidden="true">
        {p !== null && (
          <div className="h-2 rounded-full transition-all duration-500" style={{ width: `${pos(kind, p)}%`, background: ok ? color : `${color}99` }} />
        )}
        <div className="absolute -top-1 h-4 w-0.5 rounded bg-white" style={{ left: `calc(${pos(kind, THRESHOLDS[kind])}% - 1px)` }} title={`${THRESHOLDS[kind] * 100}% line`} />
      </div>
      {!compact && (
        <p className="mt-1 text-[11px] tabular-nums text-slate-400">
          {m}/{a}
          {short ? <span className="text-amber-200"> · {short} make{short === 1 ? '' : 's'} short</span> : null}
        </p>
      )}
    </div>
  )
}

/** "Short by" cell: percentage-point gap and makes needed, or a check mark. */
export function ShortCell({ line, kind }: { line: ShootingLine; kind: Kind }) {
  const ok = meets(line, kind)
  const p = pctOf(line, kind)
  const [m, a] = makesAttempts(line, kind)
  const short = makesShort(line, kind)
  return (
    <span className="block tabular-nums">
      <span className={ok ? 'font-semibold text-emerald-300' : 'font-semibold text-amber-200'}>{fmtPct(p)}</span>
      <span className="block text-[11px] text-slate-400">
        {m}/{a}
        {!ok && short !== null && ` · −${short}`}
      </span>
    </span>
  )
}
