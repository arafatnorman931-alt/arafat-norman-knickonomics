'use client'

import { useEffect, useRef, useState } from 'react'
import { KINDS, KIND_LABEL, THRESHOLDS, fmtPct, pctOf, type Kind } from '@/lib/shooting/core'
import type { Ranked } from '@/lib/shooting/ranking'

const PAD = { l: 40, r: 12, t: 14, b: 34 }
const Y_MIN = 0.25
const Y_MAX = 1

/**
 * Season-by-season FG%, 3P% and FT% with dashed 50/40/90 lines. Plain SVG (no chart library),
 * scales to its container, keyboard- and touch-friendly (tap a season to read its numbers).
 */
export function ProfileChart({ rows, colors }: { rows: Ranked[]; colors: Record<Kind, string> }) {
  const [active, setActive] = useState<number | null>(null)
  // Draw at the container's real pixel width so labels stay readable on phones.
  const wrap = useRef<HTMLElement | null>(null)
  const [W, setW] = useState(640)
  useEffect(() => {
    const el = wrap.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const H = W < 500 ? 240 : 280
  if (rows.length === 0) return null
  const x = (i: number) => PAD.l + (rows.length === 1 ? (W - PAD.l - PAD.r) / 2 : (i * (W - PAD.l - PAD.r)) / (rows.length - 1))
  const y = (v: number) => PAD.t + (1 - (Math.min(Y_MAX, Math.max(Y_MIN, v)) - Y_MIN) / (Y_MAX - Y_MIN)) * (H - PAD.t - PAD.b)
  const ticks = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]
  const labelEvery = Math.ceil(rows.length / Math.max(3, Math.floor(W / 80)))
  const sel = active !== null ? rows[active] : null

  return (
    <figure ref={wrap} className="min-w-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Shooting percentages by season with 50, 40 and 90 percent reference lines">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.08)" />
            <text x={PAD.l - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#94a3b8">{Math.round(t * 100)}%</text>
          </g>
        ))}
        {KINDS.map((k) => (
          <line key={`th-${k}`} x1={PAD.l} x2={W - PAD.r} y1={y(THRESHOLDS[k])} y2={y(THRESHOLDS[k])} stroke={colors[k]} strokeOpacity="0.55" strokeDasharray="5 4" />
        ))}
        {KINDS.map((k) => {
          const pts = rows.map((r, i) => [i, pctOf(r, k)] as const).filter(([, v]) => v !== null) as [number, number][]
          return (
            <g key={k}>
              <polyline fill="none" stroke={colors[k]} strokeWidth="2.5" strokeLinejoin="round" points={pts.map(([i, v]) => `${x(i)},${y(v)}`).join(' ')} />
              {pts.map(([i, v]) => (
                <circle key={i} cx={x(i)} cy={y(v)} r={rows[i].member ? 5 : 3} fill={rows[i].member && !rows[i].inProgress ? '#fff' : rows[i].inProgress ? '#0f172a' : colors[k]} stroke={colors[k]} strokeWidth="2" />
              ))}
            </g>
          )
        })}
        {rows.map((r, i) => (
          <g key={r.season}>
            {i % labelEvery === 0 && (
              <text x={x(i)} y={H - 12} textAnchor="middle" fontSize="11" fill="#94a3b8">{r.season.slice(2, 4)}–{r.season.slice(-2)}</text>
            )}
            <rect
              x={x(i) - (W - PAD.l - PAD.r) / Math.max(1, rows.length) / 2}
              y={PAD.t}
              width={(W - PAD.l - PAD.r) / Math.max(1, rows.length)}
              height={H - PAD.t - PAD.b}
              fill={active === i ? 'rgba(255,255,255,0.06)' : 'transparent'}
              tabIndex={0}
              role="button"
              aria-label={`${r.season}: FG ${fmtPct(pctOf(r, 'fg'))}, 3P ${fmtPct(pctOf(r, 'tp'))}, FT ${fmtPct(pctOf(r, 'ft'))}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
              style={{ cursor: 'pointer', outline: 'none' }}
            />
          </g>
        ))}
      </svg>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
        {KINDS.map((k) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 rounded" style={{ background: colors[k] }} />
            {KIND_LABEL[k]} <span className="text-slate-500">(dashed: {THRESHOLDS[k] * 100}%)</span>
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-full border-2 border-white bg-white" /> 50–40–90 season</span>
        {rows.some((r) => r.inProgress) && <span className="inline-flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-full border-2 border-slate-300 bg-slate-900" /> in progress</span>}
      </figcaption>
      <p className="mt-2 min-h-5 text-sm tabular-nums text-slate-200" aria-live="polite">
        {sel
          ? `${sel.season} ${sel.team}${sel.inProgress ? ' (in progress)' : ''}: ${fmtPct(pctOf(sel, 'fg'))} / ${fmtPct(pctOf(sel, 'tp'))} / ${fmtPct(pctOf(sel, 'ft'))} · ${sel.g} G`
          : 'Tap or hover a season for its numbers.'}
      </p>
    </figure>
  )
}
