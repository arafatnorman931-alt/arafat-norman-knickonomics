'use client'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export type Point = { season: string; pay: number | null; value: number; games: number; note: string }
/** Pay and estimated value on one dollar scale, season by season. */
export function Timeline({ data }: { data: Point[] }) {
  return <div>
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">{[['#d95926', 'Contract pay, estimated by season'], ['#3987e5', 'Estimated production value']].map(([c, l]) => <li key={l} className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: c }} />{l}</li>)}</ul>
    <div role="img" aria-label="Bar chart of pay and estimated value by season. The table below has the same seasons." className="mt-2"><ResponsiveContainer width="100%" height={280}><BarChart data={data} barGap={2} margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
      <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} /><XAxis dataKey="season" stroke="rgba(226,232,240,0.6)" fontSize={11} minTickGap={8} /><YAxis tickFormatter={(v) => `$${v}M`} stroke="rgba(226,232,240,0.6)" fontSize={11} width={46} />
      <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} content={({ active, payload }) => { const d = active ? (payload?.[0]?.payload as Point | undefined) : undefined; return d ? <div className="rounded-xl border border-white/15 bg-slate-950/95 px-3 py-2 text-sm"><p className="font-semibold">{d.season}</p>{d.pay !== null && <p>Paid about ${d.pay.toFixed(1)}M</p>}<p>Worth about ${d.value.toFixed(1)}M</p><p className="text-slate-400">{d.note}</p></div> : null }} />
      <Bar dataKey="pay" fill="#d95926" radius={[4, 4, 0, 0]} isAnimationActive={false} /><Bar dataKey="value" fill="#3987e5" radius={[4, 4, 0, 0]} isAnimationActive={false} />
    </BarChart></ResponsiveContainer></div>
  </div>
}
