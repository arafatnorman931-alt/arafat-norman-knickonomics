'use client'

import { useEffect, useRef, useState } from 'react'
import { PlayerHeadshot } from '@/components/media'

// Kobe Bryant's interactive Black Mamba frame.
// Clicking his statistics makes a black mamba emerge from behind his headshot, wrap once around
// the outside of the circle and stop, forming a closed frame. Once settled it only breathes
// subtly and flicks its tongue now and then. Kobe's photo is never animated or covered.
// Reduced-motion users get the finished frame immediately, with no breathing or tongue motion.

const SIZE = 260 // SVG canvas
const C = SIZE / 2
const RING = 104 // ring radius (outside the 160px headshot, so the face stays fully visible)
const DRAW_MS = 2200

/** Path: tail starts behind the head at the centre, moves out to the ring at 12 o'clock, then circles once clockwise. */
function snakePath(): string {
  const top = { x: C, y: C - RING }
  const arc1 = { x: C, y: C + RING }
  return `M ${C} ${C - 30} L ${top.x} ${top.y} A ${RING} ${RING} 0 1 1 ${arc1.x} ${arc1.y} A ${RING} ${RING} 0 1 1 ${top.x - 0.01} ${top.y}`
}

export function MambaHeadshot({ id, name, team, active }: { id: string; name: string; team: string; active: boolean }) {
  const pathRef = useRef<SVGPathElement | null>(null)
  const [length, setLength] = useState(0)
  const [progress, setProgress] = useState(0) // 0 → 1
  const [settled, setSettled] = useState(false)
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    setLength(pathRef.current?.getTotalLength() ?? 0)
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const on = () => setReduced(mq.matches)
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])

  useEffect(() => {
    if (!active || settled) return
    if (reduced) {
      setProgress(1)
      setSettled(true)
      return
    }
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DRAW_MS)
      setProgress(1 - (1 - t) ** 3) // ease-out: slows as it closes the circle, then stops
      if (t < 1) raf = requestAnimationFrame(tick)
      else setSettled(true)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, settled, reduced])

  // Head position and heading at the leading end of the drawn body.
  const p = pathRef.current && length ? pathRef.current.getPointAtLength(progress * length) : { x: C, y: C - 30 }
  const q = pathRef.current && length ? pathRef.current.getPointAtLength(Math.max(0, progress * length - 2)) : { x: C, y: C - 32 }
  const angle = (Math.atan2(p.y - q.y, p.x - q.x) * 180) / Math.PI
  const shown = active && progress > 0

  return (
    <div className="relative mx-auto" style={{ width: SIZE, height: SIZE }} aria-label={`${name} headshot${settled ? ' framed by a black mamba' : ''}`} role="img">
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0" aria-hidden="true">
        <defs>
          <linearGradient id="mamba-scales" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5b5f4a" />
            <stop offset="0.5" stopColor="#3b3e31" />
            <stop offset="1" stopColor="#24261e" />
          </linearGradient>
          <pattern id="mamba-pattern" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="7" height="7" fill="url(#mamba-scales)" />
            <path d="M0 3.5 L3.5 0 L7 3.5 L3.5 7 Z" fill="none" stroke="#1a1b15" strokeOpacity="0.55" strokeWidth="0.8" />
          </pattern>
        </defs>
        {/* Hidden measuring path */}
        <path ref={pathRef} d={snakePath()} fill="none" stroke="none" />
        {shown && (
          <g className={settled && !reduced ? 'mamba-breathe' : undefined} style={{ transformOrigin: `${C}px ${C}px` }}>
            {/* Body: tapered look via two strokes (shadow + scales) */}
            <path d={snakePath()} fill="none" stroke="#0b0c09" strokeOpacity="0.6" strokeWidth="17" strokeLinecap="round" strokeDasharray={length} strokeDashoffset={length * (1 - progress)} />
            <path d={snakePath()} fill="none" stroke="url(#mamba-pattern)" strokeWidth="13" strokeLinecap="round" strokeDasharray={length} strokeDashoffset={length * (1 - progress)} />
            <path d={snakePath()} fill="none" stroke="#9aa082" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" strokeDasharray={length} strokeDashoffset={length * (1 - progress)} transform={`translate(-2 -2)`} />
            {/* Head */}
            <g transform={`translate(${p.x} ${p.y}) rotate(${angle})`}>
              <g className={settled && !reduced ? 'mamba-tongue' : undefined}>
                <path d="M 12 0 L 22 0 M 22 0 L 27 -3 M 22 0 L 27 3" stroke="#7a1420" strokeWidth="1.6" strokeLinecap="round" fill="none" />
              </g>
              <ellipse cx="2" cy="0" rx="13" ry="8.5" fill="url(#mamba-scales)" stroke="#0b0c09" strokeWidth="1.2" />
              <circle cx="6" cy="-4" r="1.6" fill="#0b0c09" />
              <circle cx="6" cy="4" r="1.6" fill="#0b0c09" />
            </g>
          </g>
        )}
      </svg>
      {/* Headshot sits above the snake's tail, so the snake appears to come from behind the head. */}
      <div className="absolute" style={{ left: C - 80, top: C - 80 }}>
        <PlayerHeadshot id={id} name={name} team={team} size={160} />
      </div>
    </div>
  )
}
