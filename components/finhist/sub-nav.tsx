'use client'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { BASE, SECTIONS, type SectionId } from '@/lib/finhist/sections'

export function SubNav({ active }: { active?: SectionId }) {
  const link = (on: boolean) => `inline-flex min-h-11 items-center whitespace-nowrap rounded-full border px-4 text-sm ${on ? 'border-white bg-white/15 font-semibold' : 'border-white/20 hover:border-white/50'}`
  const ref = useRef<HTMLElement>(null)
  // On a phone the row scrolls sideways, so bring the open part into view.
  useEffect(() => { const n = ref.current, a = n?.querySelector<HTMLElement>('[aria-current]'); if (n && a) n.scrollLeft = a.offsetLeft - n.offsetLeft - (n.clientWidth - a.clientWidth) / 2 }, [active])
  return (
    <nav ref={ref} aria-label="NBA Financial History" className="relative -mx-4 mb-8 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
      <ul className="flex w-max gap-2 md:w-auto md:flex-wrap">
        <li><Link href={BASE} className={link(!active)} aria-current={!active ? 'page' : undefined}>Overview</Link></li>
        {SECTIONS.map((s) => <li key={s.id}><Link href={`${BASE}/${s.id}`} className={link(active === s.id)} aria-current={active === s.id ? 'page' : undefined}>{s.title}</Link></li>)}
      </ul>
    </nav>
  )
}
