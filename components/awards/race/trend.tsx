'use client'

import { useId, useState } from 'react'

type S = { key: string; name: string; trail: [string, number][] }
// The reference chart palette's dark steps, in its fixed order. Checked against the panel color with its validator.
const INK = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b']
const say = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' })
const last = (n: string) => n.replace(/ (Jr\.|Sr\.|II|III|IV)$/, '').split(' ').slice(1).join(' ') || n

/** Rank over time. First place is at the top, and days are spaced by the calendar. */
export function Trend({ series, days, floor = 12 }: { series: S[]; days: string[]; floor?: number }) {
  const id = useId(), [hover, setHover] = useState<number | null>(null)
  if (days.length < 2) return <p className="text-lg text-slate-300">Only one ranking is on file so far. The chart starts with the next one.</p>
  const W = 480, H = 290, L = 34, R = 128, T = 16, B = 30, t = days.map((d) => Date.parse(d)), x = (d: string) => L + ((Date.parse(d) - t[0]) / (t.at(-1)! - t[0])) * (W - L - R)
  const worst = Math.min(floor, Math.max(5, ...series.flatMap((s) => s.trail.map((p) => p[1])))), y = (r: number) => T + ((Math.min(r, worst + 0.6) - 1) / (worst - 1 || 1)) * (H - T - B)
  const ends = series.map((s, i) => ({ s, i, at: y(s.trail.at(-1)?.[1] ?? worst) })).sort((a, b) => a.at - b.at); ends.forEach((e, i) => { if (i && e.at - ends[i - 1].at < 18) e.at = ends[i - 1].at + 18 })
  const pick = (e: React.PointerEvent<SVGSVGElement>) => { const b = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * W; setHover(days.reduce((a, d, i) => (Math.abs(x(d) - px) < Math.abs(x(days[a]) - px) ? i : a), 0)) }
  const ticks = [days[0], days[Math.floor(days.length / 3)], days.at(-1)!].filter((d, i, a) => a.indexOf(d) === i), at = hover === null ? null : days[hover]
  return (
    <figure>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={id} className="w-full touch-pan-y" onPointerMove={pick} onPointerLeave={() => setHover(null)}>
          <title id={id}>{`Rank by day: ${series.map((s) => `${s.name} is now ${s.trail.at(-1)?.[1] ?? 'unranked'}`).join(', ')}`}</title>
          {[1, 3, 5, 10].filter((r) => r <= worst).map((r) => <g key={r}><line x1={L} x2={W - R} y1={y(r)} y2={y(r)} stroke="#ffffff1a" /><text x={L - 10} y={y(r) + 5} textAnchor="end" fontSize="15" fill="#9c9c9c">{r}</text></g>)}
          {ticks.map((d, i) => <text key={d} x={x(d)} y={H - 6} textAnchor={i ? 'middle' : 'start'} fontSize="15" fill="#9c9c9c">{say(d)}</text>)}
          {at && <line x1={x(at)} x2={x(at)} y1={T} y2={H - B} stroke="#ffffff66" />}
          {series.map((s, i) => <g key={s.key}><polyline fill="none" stroke={INK[i]} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={s.trail.map(([d, r]) => `${x(d)},${y(r)}`).join(' ')} />{s.trail.length > 0 && <circle cx={x(s.trail.at(-1)![0])} cy={y(s.trail.at(-1)![1])} r="5" fill={INK[i]} stroke="#07090d" strokeWidth="2" />}</g>)}
          {ends.map(({ s, i, at: v }) => <g key={s.key}><rect x={W - R + 12} y={v - 5} width="10" height="10" rx="2" fill={INK[i]} /><text x={W - R + 27} y={v + 5} fontSize="16" fill="#efefef">{last(s.name)}</text></g>)}
        </svg>
        {at && <div role="status" className="pointer-events-none absolute top-0 rounded border border-white/20 bg-[#12161d] px-3 py-2 text-base leading-snug" style={x(at) > W / 2 ? { right: `${100 - (x(at) / W) * 100 + 2}%` } : { left: `${(x(at) / W) * 100 + 2}%` }}><b>{say(at)}</b>{series.map((s, i) => { const r = s.trail.find((p) => p[0] === at)?.[1]; return <span key={s.key} className="flex items-center gap-2 whitespace-nowrap"><i className="size-2.5 rounded-sm" style={{ background: INK[i] }} />{last(s.name)} <span className="ml-auto pl-3 tabular-nums">{r ?? 'over 40'}</span></span> })}</div>}
      </div>
      <details className="mt-1 text-base text-slate-300"><summary className="flex min-h-11 cursor-pointer items-center underline underline-offset-4">See as a table</summary><div className="overflow-x-auto"><table className="w-full text-left tabular-nums"><thead className="text-slate-400"><tr><th scope="col" className="pr-4 font-medium">Through</th>{series.map((s) => <th key={s.key} scope="col" className="pr-4 font-medium">{last(s.name)}</th>)}</tr></thead><tbody>{[...days].reverse().map((d) => <tr key={d} className="border-t border-white/10"><th scope="row" className="py-1 pr-4 font-medium">{say(d)}</th>{series.map((s) => <td key={s.key} className="pr-4">{s.trail.find((p) => p[0] === d)?.[1] ?? '—'}</td>)}</tr>)}</tbody></table></div></details>
    </figure>
  )
}
