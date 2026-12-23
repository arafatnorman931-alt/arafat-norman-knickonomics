'use client'
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const COLORS = ['#338ced', '#e76624', '#00a888']
const signed = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`.replace('-', '−')
/** Seasons across, points per 100 possessions up. The table under it holds the same numbers. */
export function RatingsChart({ title, x, series, zero = true }: { title: string; x: string[]; series: { name: string; values: (number | null)[] }[]; zero?: boolean }) {
  const data = x.map((s, i) => ({ s, ...Object.fromEntries(series.map((l, k) => [`v${k}`, l.values[i] === null ? null : Math.round(l.values[i]! * 10) / 10])) }))
  return (
    <figure className="rounded-2xl border border-white/15 bg-slate-950/80 p-4">
      <figcaption className="font-semibold">{title}</figcaption>
      <div className="mt-3 h-64" role="img" aria-label={`${title}. The same numbers are in the table below.`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
            <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
            <XAxis dataKey="s" tick={{ fill: '#cbd5e1', fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis tick={{ fill: '#cbd5e1', fontSize: 11 }} tickLine={false} axisLine={false} domain={zero ? ['auto', 'auto'] : ['dataMin - 2', 'dataMax + 2']} tickFormatter={(v: number) => String(Math.round(v))} />
            {zero && <ReferenceLine y={0} stroke="rgba(255,255,255,0.35)" />}
            <Tooltip contentStyle={{ background: 'rgba(2,6,23,0.95)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 12 }} itemStyle={{ color: '#e2e8f0' }} formatter={(v) => (zero ? signed(Number(v)) : Number(v).toFixed(1))} />
            {series.length > 1 && <Legend formatter={(v: string) => <span className="text-xs text-slate-200">{v}</span>} />}
            {series.map((l, k) => <Line key={l.name} dataKey={`v${k}`} name={l.name} stroke={COLORS[k]} strokeWidth={2} dot={x.length < 26 ? { r: 3, strokeWidth: 0, fill: COLORS[k] } : false} activeDot={{ r: 5 }} isAnimationActive={false} />)}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}
