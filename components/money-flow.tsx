'use client'

import { usdCompact } from '@/lib/payroll'

type Item = { key: string; label: string; value: number }

const W = 900
const H = 380
const NODE_W = 14
const LEFT_X = 230
const CENTER_X = W / 2 - NODE_W / 2
const RIGHT_X = W - 230 - NODE_W
const GAP = 3

function layout(items: Item[], total: number, height: number) {
  const visible = items.filter((i) => i.value > 0)
  const usable = height - GAP * Math.max(0, visible.length - 1)
  let y = 0
  return visible.map((i) => {
    const h = total > 0 ? (i.value / total) * usable : 0
    const block = { ...i, y, h }
    y += h + GAP
    return block
  })
}

function band(x0: number, y0: number, h0: number, x1: number, y1: number) {
  const mx = (x0 + x1) / 2
  return `M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1} L${x1},${y1 + h0} C${mx},${y1 + h0} ${mx},${y0 + h0} ${x0},${y0 + h0} Z`
}

/**
 * Money-flow (Sankey-style) diagram: revenue streams flow into the organization on the left and
 * out to expenses and operating income on the right. An operating loss appears as owner funding
 * on the inflow side so both sides balance.
 */
export function MoneyFlow({
  inflows,
  outflows,
  operatingIncome,
  accent,
}: {
  inflows: Item[]
  outflows: Item[]
  operatingIncome: number
  accent: string
}) {
  const left = [...inflows]
  const right = [...outflows]
  if (operatingIncome >= 0) right.push({ key: 'oi', label: 'Operating income', value: operatingIncome })
  else left.push({ key: 'loss', label: 'Owner funding (operating loss)', value: -operatingIncome })

  const total = Math.max(1, left.reduce((s, i) => s + i.value, 0))
  const L = layout(left, total, H)
  const R = layout(right, total, H)

  // Where each band lands on the center node (no gaps there).
  let cIn = 0
  let cOut = 0
  const scale = H / total

  return (
    <figure className="w-full">
      <div className="overflow-x-auto">
      <svg viewBox={`-4 -8 ${W + 8} ${H + 16}`} className="h-auto w-full min-w-[720px]" role="img" aria-labelledby="flow-title flow-desc">
        <title id="flow-title">Money flow through the organization</title>
        <desc id="flow-desc">
          Revenue streams on the left flow into the team; expenses and operating income flow out on the right. Band widths are proportional to dollars.
        </desc>
        {L.map((b) => {
          const h = b.value * scale
          const d = band(LEFT_X + NODE_W, b.y, Math.max(h, 0.5), CENTER_X, cIn)
          cIn += h
          return <path key={`in-${b.key}`} d={d} fill={b.key === 'loss' ? '#f87171' : '#38bdf8'} fillOpacity={0.28} />
        })}
        {R.map((b) => {
          const h = b.value * scale
          const d = band(CENTER_X + NODE_W, cOut, Math.max(h, 0.5), RIGHT_X, b.y)
          cOut += h
          return <path key={`out-${b.key}`} d={d} fill={b.key === 'oi' ? '#34d399' : accent} fillOpacity={0.28} />
        })}
        <rect x={CENTER_X} y={0} width={NODE_W} height={H} rx={3} fill={accent} />
        <text x={CENTER_X + NODE_W / 2} y={-1} textAnchor="middle" fontSize={11} fill="#e2e8f0">Team</text>
        {L.map((b) => (
          <g key={`ln-${b.key}`}>
            <rect x={LEFT_X} y={b.y} width={NODE_W} height={Math.max(b.h, 1)} rx={2} fill={b.key === 'loss' ? '#f87171' : '#38bdf8'} />
            {b.h >= 11 && (
              <text x={LEFT_X - 6} y={b.y + b.h / 2 + 4} textAnchor="end" fontSize={11} fill="#e2e8f0">
                {b.label} · {usdCompact.format(b.value)}
              </text>
            )}
          </g>
        ))}
        {R.map((b) => (
          <g key={`rn-${b.key}`}>
            <rect x={RIGHT_X} y={b.y} width={NODE_W} height={Math.max(b.h, 1)} rx={2} fill={b.key === 'oi' ? '#34d399' : accent} />
            {b.h >= 11 && (
              <text x={RIGHT_X + NODE_W + 6} y={b.y + b.h / 2 + 4} fontSize={11} fill="#e2e8f0">
                {b.label} · {usdCompact.format(b.value)}
              </text>
            )}
          </g>
        ))}
      </svg>
      </div>
      <figcaption className="mt-2 text-xs text-slate-400">
        Scroll sideways on a phone. Small items may be unlabelled in the diagram; the tables beside it list every line. Blue = revenue, team colour =
        expenses, green = operating income, red = operating loss covered by owners.
      </figcaption>
    </figure>
  )
}
