'use client'
import { useEffect, useRef, useState } from 'react'
import type { SeasonPoint } from '@/lib/breakers/data'

type Key = 'pts' | 'trb' | 'ast' | 'ts' | 'per'
const LABEL: Record<Key, string> = { pts: 'Points', trb: 'Rebounds', ast: 'Assists', ts: 'True shooting', per: 'PER' }
const show = (k: Key, v: number) => (k === 'ts' ? `${(v * 100).toFixed(1)}%` : v.toFixed(1))
const H = 280, P = { l: 40, r: 14, t: 18, b: 32 }

/** One statistic at a time, by season. Seasons that are not on file leave a gap instead of a line. */
export function CareerChart({ name, seasons, prime }: { name: string; seasons: SeasonPoint[]; prime: { from: number; to: number } | null }) {
  const keys = (Object.keys(LABEL) as Key[]).filter((k) => seasons.filter((s) => s[k] !== null).length > 1)
  const [key, setKey] = useState<Key>(keys[0] ?? 'pts')
  const [at, setAt] = useState<number | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(680)
  useEffect(() => {
    const el = frame.current
    if (!el) return
    const seen = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))))
    seen.observe(el)
    return () => seen.disconnect()
  }, [])
  if (!keys.length) return null
  const pts = seasons.filter((s) => s[key] !== null)
  const first = seasons[0].end, last = seasons[seasons.length - 1].end
  const values = pts.map((s) => s[key]!)
  const step = key === 'ts' ? 0.05 : [1, 2, 5, 10].find((n) => Math.max(...values) / n <= 6) ?? 10
  const lo = key === 'ts' ? Math.floor(Math.min(...values) / step) * step : 0
  const hi = Math.max(lo + step, Math.ceil(Math.max(...values) / step - 1e-9) * step)
  const x = (end: number) => P.l + (last === first ? 0.5 : (end - first) / (last - first)) * (W - P.l - P.r)
  const y = (v: number) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b)
  const path = pts.map((s, i) => `${i && pts[i - 1].end === s.end - 1 ? 'L' : 'M'}${x(s.end).toFixed(1)},${y(s[key]!).toFixed(1)}`).join('')
  const ticks = Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step)
  const every = Math.max(1, Math.ceil((last - first) / Math.max(2, Math.floor(W / 90))))
  const gaps = seasons.slice(1).flatMap((s, i) => (s.end - seasons[i].end > 1 ? [[seasons[i].end, s.end] as const] : []))
  const top = pts.reduce((a, b) => (b[key]! > a[key]! ? b : a))
  const picked = pts.find((s) => s.end === at) ?? top
  const move = (e: React.PointerEvent<SVGSVGElement>) => { const b = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - b.left) / b.width) * W; setAt(pts.reduce((a, s) => (Math.abs(x(s.end) - px) < Math.abs(x(a.end) - px) ? s : a)).end) }
  const onKey = (e: React.KeyboardEvent) => { const i = pts.indexOf(picked) + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0); if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && pts[i]) { e.preventDefault(); setAt(pts[i].end) } }
  return (
    <div>
      <div role="group" aria-label="Statistic to chart" className="flex flex-wrap gap-2">{keys.map((k) => <button key={k} type="button" aria-pressed={k === key} onClick={() => { setKey(k); setAt(null) }} className={`min-h-11 rounded-full border px-4 text-sm ${k === key ? 'border-white bg-white/15 font-semibold' : 'border-white/20 hover:border-white/50'}`}>{LABEL[k]}</button>)}</div>
      <p aria-live="polite" className="mt-4 text-sm"><span className="text-2xl font-semibold tabular-nums">{show(key, picked[key]!)}</span> <span className="text-slate-300">{key === 'ts' || key === 'per' ? LABEL[key].replace('True', 'true') : `${LABEL[key].toLowerCase()} a game`}, {picked.season}{picked.live ? ' so far' : ''}, {picked.team === 'TOT' ? 'multiple teams' : picked.team}, {picked.g} games{picked === top && !picked.live ? '. His high on file' : ''}</span></p>
      <div ref={frame} className="mt-2"><svg viewBox={`0 0 ${W} ${H}`} tabIndex={0} role="img" aria-label={`${name}: ${LABEL[key]} by season. Use the left and right arrow keys to read each season.`} onPointerMove={move} onPointerDown={move} onKeyDown={onKey} className="h-auto w-full touch-pan-y select-none rounded-lg focus-visible:outline-2 focus-visible:outline-white">
        <rect width={W} height={H} fill="transparent" />
        {prime && <rect x={x(prime.from) - 7} y={P.t} width={x(prime.to) - x(prime.from) + 14} height={H - P.t - P.b} rx="6" fill="white" fillOpacity="0.07" />}
        {ticks.map((t) => <g key={t}><line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="white" strokeOpacity={t === lo ? 0.3 : 0.08} /><text x={P.l - 7} y={y(t) + 4} textAnchor="end" fontSize="12" fill="#94a3b8">{key === 'ts' ? `${Math.round(t * 100)}%` : Math.round(t)}</text></g>)}
        {gaps.filter(([a, b]) => x(b) - x(a) > 90).map(([a, b]) => <text key={a} x={(x(a) + x(b)) / 2} y={H - P.b - 12} textAnchor="middle" fontSize="12" fill="#94a3b8">Not on file</text>)}
        {seasons.map((s) => (s.end - first) % every === 0 && <text key={s.end} x={x(s.end) > W - 34 ? W - 2 : x(s.end)} y={H - 10} textAnchor={x(s.end) > W - 34 ? 'end' : 'middle'} fontSize="12" fill="#94a3b8">{`’${String(s.end - 1).slice(-2)}–${String(s.end).slice(-2)}`}</text>)}
        <line x1={x(picked.end)} x2={x(picked.end)} y1={P.t} y2={H - P.b} stroke="white" strokeOpacity="0.35" />
        <path d={path} fill="none" stroke="var(--team-accent)" strokeWidth="2" strokeLinejoin="round" />
        {pts.map((s) => <circle key={s.end} cx={x(s.end)} cy={y(s[key]!)} r={s === picked ? 6 : 4} fill={s.live ? '#020617' : 'var(--team-accent)'} stroke={s.live ? 'var(--team-accent)' : '#020617'} strokeWidth="2" />)}
      </svg></div>
      <p className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-400">{prime && <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="inline-block size-3 rounded-sm bg-white/15" />Best five-year run</span>}{seasons.some((s) => s.live) && <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="inline-block size-3 rounded-full border-2 border-[var(--team-accent)]" />Season in progress</span>}</p>
    </div>
  )
}
