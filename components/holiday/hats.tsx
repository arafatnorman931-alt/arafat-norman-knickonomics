'use client'

import { createContext, useContext, useEffect, useState } from 'react'

/** Head position in a 260 by 190 NBA portrait: top, middle, width. Measured by scripts/measure-heads.py. */
type Head = [number, number, number]
type Heads = Record<string, Head>
const USUAL: Head = [22, 130, 74]
const Hats = createContext<Heads | null>(null)

/** Puts a Santa hat on every player photo inside it. */
export function HatProvider({ on, children }: { on: boolean; children: React.ReactNode }) {
  const [heads, setHeads] = useState<Heads | null>(null)
  useEffect(() => { if (!on) return; let live = true; fetch('/holiday/heads.json').then((r) => r.json()).catch(() => ({})).then((j) => live && setHeads(j)); return () => { live = false } }, [on])
  return <Hats.Provider value={on ? heads : null}>{children}</Hats.Provider>
}
/** Where his hat goes, or null when hats are off. */
export function useHat(id: string | null | undefined): Head | null {
  const h = useContext(Hats)
  return h && id ? h[id] ?? USUAL : null
}
/** Drawn in the photo's own coordinates. `fit` must match how the photo is cropped, so the hat stays on the head. */
export function SantaHat({ head: [top, mid, wide], fit, className = '' }: { head: Head; fit: string; className?: string }) {
  return (
    <svg aria-hidden="true" data-santa-hat viewBox="0 0 260 190" preserveAspectRatio={fit} className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible ${className}`}>
      <g transform={`translate(${mid} ${top + wide * 0.17}) rotate(-6) scale(${wide / 100})`}>
        <path d="M-50 -8 C-44 -52 -14 -80 20 -76 C48 -72 66 -50 72 -20 C60 -34 52 -36 46 -34 C50 -24 51 -16 50 -8 Z" fill="#c4161f" />
        <path d="M20 -76 C48 -72 66 -50 72 -20 C60 -34 52 -36 46 -34 C44 -50 36 -64 20 -76 Z" fill="#9c0f18" />
        <circle cx="73" cy="-13" r="13" fill="#fff" /><circle cx="70" cy="-10" r="9" fill="#e6edf5" />
        <rect x="-58" y="-16" width="116" height="25" rx="12.5" fill="#fff" /><path d="M-50 2 Q0 9 50 2" stroke="#d5dfea" strokeWidth="5" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  )
}
