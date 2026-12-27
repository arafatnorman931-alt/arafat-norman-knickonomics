'use client'
import { ArrowLeft } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { forget, goingBack, isBack, leftFrom, returning, type Left } from '@/lib/records/return'

/** In the layout: puts a returning visitor back on the card he left, at the same height. Stops as soon as he scrolls himself. */
export function ReturnKeeper() {
  const path = usePathname()
  useEffect(() => { const f = () => { goingBack(); settle() }; addEventListener('popstate', f); return () => removeEventListener('popstate', f) }, [])
  useEffect(() => settle(), [path])
  return null
}
let stop: (() => void) | null = null
function settle() {
  stop?.()
  let on = true, done = false; const off = () => { on = false; for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) removeEventListener(e, off) }
  stop = off; for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) addEventListener(e, off, { passive: true })
  // Pictures above the card load late and push it down, so its place is set again for a moment.
  for (const ms of [0, 60, 180, 400, 800, 1500]) setTimeout(() => {
    if (!on) return
    const l = returning(), el = l && document.querySelector(`[data-h="${CSS.escape(l.key)}"]`)
    if (l && el) { done = true; const by = el.getBoundingClientRect().top - l.top; if (Math.abs(by) > 2) scrollBy({ top: by, behavior: 'instant' }) }
    if (ms === 1500) { off(); if (done) forget() }
  }, ms)
}
/** On a list: the way back to the announcement, however many filters and pages later. */
export function BackBar() {
  const [l, set] = useState<Left | null>(null), router = useRouter()
  useEffect(() => { const x = leftFrom(); set(x && !x.url.startsWith('/record-books') ? x : null) }, [])
  if (!l) return null
  return <button type="button" onClick={() => { goingBack(); router.push(l.url, { scroll: false }) }} className="mb-5 inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-white/25 px-4 text-left text-sm hover:border-white/70"><ArrowLeft aria-hidden="true" className="size-4 shrink-0" /><span className="truncate"><span className="text-slate-300">Back to </span>{l.label}</span></button>
}
/** Brings the highlighted row to the middle of the screen, unless the visitor is coming back to where he had scrolled. */
export function FocusScroll({ on }: { on: string }) {
  useEffect(() => {
    if (!on || isBack()) return
    const id = setTimeout(() => document.getElementById('me')?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }), 250)
    return () => clearTimeout(id)
  }, [on])
  return null
}
