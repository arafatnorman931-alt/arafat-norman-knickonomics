'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { PlayerHeadshot } from '@/components/media'
import { isQuestion, useQuickSearch, type Result } from '@/components/quick-search'

export function SiteSearch() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const boxRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const { results: found, load, failed, waiting } = useQuickSearch(q)
  const results = useMemo<Result[]>(() => {
    if (!q.trim()) return []
    const ask: Result = { title: `Ask ABO: “${q.trim()}”`, subtitle: 'Get a calculated answer', href: `/ask?q=${encodeURIComponent(q.trim())}`, kind: 'Ask' }
    return isQuestion(q) ? [ask, ...found] : [...found, ask]
  }, [q, found])
  useEffect(() => setActive(-1), [q])
  useEffect(() => { listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }) }, [active])

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [])

  const show = open && q.trim() !== ''
  return (
    <div ref={boxRef} className="relative">
      <label htmlFor="site-search" className="sr-only">
        Search players, teams, seasons and pages
      </label>
      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
      <input
        id="site-search"
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setOpen(true)
          load()
        }}
        onFocus={() => {
          setOpen(true)
          load()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
          if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && results.length) {
            e.preventDefault()
            setOpen(true)
            setActive((i) => (e.key === 'ArrowDown' ? (i + 1) % results.length : i <= 0 ? results.length - 1 : i - 1))
          }
          // Wait for the player list, so Enter never opens a weaker match first.
          if (e.key === 'Enter' && (!waiting || isQuestion(q)) && results.length) window.location.href = results[Math.max(active, 0)].href
        }}
        placeholder="Search…"
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={show}
        aria-controls="site-search-results"
        aria-activedescendant={show && active >= 0 ? `site-search-${active}` : undefined}
        className="h-11 w-32 rounded-xl border border-white/15 bg-slate-900 pl-9 pr-3 text-base text-white placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-[var(--team-accent)] sm:w-56 sm:text-sm"
      />
      {show && (
        <div className="fixed inset-x-4 top-[3.75rem] z-50 sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96 rounded-xl border border-white/15 bg-slate-950 p-1 shadow-2xl">
          {waiting && <p role="status" className="p-3 text-sm text-slate-400">Loading players…</p>}
          {failed && <p role="status" className="p-3 text-sm text-amber-200">Players could not load. <button type="button" onClick={load} className="min-h-9 underline underline-offset-4">Try again</button></p>}
          {!waiting && found.length === 0 && !isQuestion(q) && <p role="status" className="p-3 text-sm text-slate-300">Nothing matches “{q.trim()}”. Try a last name, a team or a position.</p>}
          <ul id="site-search-results" ref={listRef} role="listbox" aria-label="Search results" className="max-h-[65vh] overflow-y-auto">
            {results.map((r, i) => (
              <li key={`${r.kind}-${r.href}`} id={`site-search-${i}`} role="option" aria-selected={i === active}>
                <a href={r.href} tabIndex={-1} onPointerMove={() => setActive(i)} className={`flex min-h-12 items-center justify-between gap-3 rounded-lg p-3 ${i === active ? 'bg-white/15' : ''}`}>
                  <span className="flex min-w-0 items-center gap-2">{r.playerId && <PlayerHeadshot id={r.playerId} name={r.title} team={r.team} size={32} />}<span className="min-w-0">
                    <span className="block text-sm font-medium leading-tight">{r.title}</span>
                    <span className="block text-xs text-slate-400">{r.subtitle}</span>
                  </span></span>
                  <span className="shrink-0 text-[11px] text-slate-400">{r.kind}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
