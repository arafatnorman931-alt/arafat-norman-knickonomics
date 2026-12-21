import type { Movement } from '@/lib/league/store'

const day = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

export function Move({ m }: { m: Movement }) {
  if (m.previous === null || m.change === null) return <span className="text-xs text-slate-500" title="No earlier rank to compare">–</span>
  const text = m.change > 0 ? `Up ${m.change} from ${m.previous}` : m.change < 0 ? `Down ${-m.change} from ${m.previous}` : `Unchanged at ${m.previous}`
  return <span title={text} aria-label={text} className={`whitespace-nowrap text-xs font-medium tabular-nums ${m.change > 0 ? 'text-emerald-300' : m.change < 0 ? 'text-rose-300' : 'text-slate-400'}`}>{m.change > 0 ? `▲${m.change}` : m.change < 0 ? `▼${-m.change}` : '='}</span>
}

/** Rank by day, first place at the top. Needs at least two stored days. */
export function RankTrend({ trend, label }: { trend: Movement['trend']; label: string }) {
  if (trend.length < 2) return <p className="text-xs text-slate-400">A trend line appears once two daily rankings are stored.</p>
  const W = 320, H = 110, L = 34, R = 26, T = 14, B = 24
  const worst = Math.max(...trend.map((t) => t.rank), 5)
  const x = (i: number) => L + (i * (W - L - R)) / (trend.length - 1)
  const y = (r: number) => T + ((r - 1) * (H - T - B)) / (worst - 1)
  const last = trend[trend.length - 1]
  return (
    <figure className="max-w-md">
      <figcaption className="text-xs text-slate-300">{label}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 w-full" role="img" aria-label={`${label}: ${trend.map((t) => `${day(t.date)} No. ${t.rank}`).join(', ')}`}>
        {[1, worst].map((r) => <g key={r}><line x1={L} x2={W - R} y1={y(r)} y2={y(r)} stroke="rgba(255,255,255,.12)" /><text x={L - 8} y={y(r) + 4} textAnchor="end" fontSize="11" fill="#94a3b8">{r}</text></g>)}
        <polyline points={trend.map((t, i) => `${x(i)},${y(t.rank)}`).join(' ')} fill="none" stroke="var(--team-accent)" strokeWidth="2" strokeLinejoin="round" />
        {trend.map((t, i) => <g key={t.date}><circle cx={x(i)} cy={y(t.rank)} r="4" fill="var(--team-accent)" stroke="#020617" strokeWidth="2" /><circle cx={x(i)} cy={y(t.rank)} r="14" fill="transparent"><title>{`${day(t.date)}: No. ${t.rank}`}</title></circle></g>)}
        <text x={W - R + 8} y={y(last.rank) + 4} fontSize="12" fontWeight="600" fill="#e2e8f0">{last.rank}</text>
        <text x={L} y={H - 6} fontSize="11" fill="#94a3b8">{day(trend[0].date)}</text>
        <text x={W - R} y={H - 6} textAnchor="end" fontSize="11" fill="#94a3b8">{day(last.date)}</text>
      </svg>
    </figure>
  )
}
