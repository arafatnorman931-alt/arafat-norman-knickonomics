'use client'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { usdCompact } from '@/lib/payroll'

const tip = { backgroundColor: 'rgba(2, 6, 23, 0.96)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 12, color: '#f8fafc', fontSize: 13 }
const axis = { stroke: 'rgba(226,232,240,0.6)', fontSize: 12, tickLine: false } as const
const short = (s: string) => (/^\d{4}–\d{2}$/.test(s) ? `’${s.slice(-2)}` : s)
export type Serie = { key: string; name: string; color: string }

export function Lines({ data, series, label, height = 300, percent = false }: { data: Record<string, number | string | null>[]; series: Serie[]; label: string; height?: number; percent?: boolean }) {
  const fmt = (v: unknown) => (percent ? `${Math.round(Number(v) * 100)}%` : usdCompact.format(Number(v)))
  return (
    <div role="img" aria-label={label} className="w-full">
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.08)" />
          <XAxis dataKey="season" tickFormatter={short} minTickGap={18} {...axis} />
          <YAxis tickFormatter={fmt} width={58} axisLine={false} {...axis} />
          <Tooltip contentStyle={tip} formatter={(v, n) => [fmt(v), n]} />
          {series.length > 1 && <Legend wrapperStyle={{ fontSize: 13 }} formatter={(v) => <span style={{ color: '#e2e8f0' }}>{v}</span>} />}
          {series.map((s) => <Line key={s.key} dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} dot={data.length < 14 ? { r: 3, fill: s.color, strokeWidth: 0 } : false} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false} />)}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
/** Upright bars over seasons. `stack` splits each bar in two. */
export function SeasonBars({ data, series, label, height = 300, onPick, colorOf }: { data: Record<string, number | string | null>[]; series: Serie[]; label: string; height?: number; onPick?: (season: string) => void; colorOf?: (i: number) => string }) {
  return (
    <div role="img" aria-label={label} className="w-full">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap="22%" onClick={(e) => { const s = (e as { activeLabel?: string | number } | null)?.activeLabel; if (onPick && s) onPick(String(s)) }}>
          <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.08)" />
          <XAxis dataKey="season" tickFormatter={short} minTickGap={12} {...axis} />
          <YAxis tickFormatter={(v) => usdCompact.format(Number(v))} width={58} axisLine={false} {...axis} />
          <Tooltip contentStyle={tip} cursor={{ fill: 'rgba(255,255,255,0.05)' }} formatter={(v, n) => [usdCompact.format(Number(v)), n]} labelFormatter={(s, p) => { const d = p?.[0]?.payload as { who?: string } | undefined; return d?.who ? `${s} ${d.who}` : s }} />
          {series.length > 1 && <Legend wrapperStyle={{ fontSize: 13 }} formatter={(v) => <span style={{ color: '#e2e8f0' }}>{v}</span>} />}
          {series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.name} stackId="a" fill={s.color} stroke="#060b1c" strokeWidth={1} radius={i === series.length - 1 ? [4, 4, 0, 0] : 0} maxBarSize={28} isAnimationActive={false}>{colorOf && series.length === 1 && data.map((_, k) => <Cell key={k} fill={colorOf(k)} />)}</Bar>)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
/** Team payrolls beside one player’s salary, drawn as a line across every bar. */
export function VersusBars({ rows, mark, markLabel, label, color }: { rows: { name: string; value: number; hot: boolean }[]; mark: number; markLabel: string; label: string; color: string }) {
  return (
    <div role="img" aria-label={label} className="w-full">
      <ResponsiveContainer width="100%" height={rows.length * 24 + 50}>
        <BarChart data={rows} layout="vertical" margin={{ top: 22, right: 16, bottom: 0, left: 0 }} barCategoryGap="24%">
          <CartesianGrid horizontal={false} stroke="rgba(255,255,255,0.08)" />
          <XAxis type="number" tickFormatter={(v) => usdCompact.format(Number(v))} {...axis} />
          <YAxis type="category" dataKey="name" width={44} interval={0} axisLine={false} {...axis} />
          <Tooltip contentStyle={tip} cursor={{ fill: 'rgba(255,255,255,0.05)' }} formatter={(v) => [usdCompact.format(Number(v)), 'Payroll']} />
          <Bar dataKey="value" radius={[0, 4, 4, 0]} isAnimationActive={false}>{rows.map((r) => <Cell key={r.name} fill={r.hot ? color : r.value < mark ? '#475569' : '#3987e5'} />)}</Bar>
          <ReferenceLine x={mark} stroke="#f8fafc" strokeWidth={2} strokeDasharray="5 4" label={{ value: markLabel, position: 'top', fill: '#f8fafc', fontSize: 12 }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
