'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { PlayerHeadshot } from '@/components/media'
import { championSeasons } from '@/lib/champions'
import { FRANCHISES } from '@/lib/franchises'
import { PLAYERS as SHOOTERS } from '@/lib/shooting/history'
import { BREAKERS } from '@/lib/artwork'

type Result = { title: string; subtitle: string; href: string; kind: 'Season' | 'Team' | 'Player' | 'Page'; playerId?:string; team?:string }

const PAGES: Result[] = [
  { title: 'NBA Player Model', subtitle: '2026–27 rankings, salaries, cap manager, injuries, trade machine and trade block', href: '/nba-model', kind: 'Page' },
  { title: 'NBA Analytics Lab', subtitle: 'Player rankings, comparison, awards and custom statistical weights', href: '/analytics-lab', kind: 'Page' },
  { title: 'Team finances', subtitle: 'Revenue, expenses, statements, valuation', href: '/finances', kind: 'Page' },
  { title: 'Compare champions', subtitle: 'Side-by-side championship economics', href: '/compare', kind: 'Page' },
  { title: 'Financial simulator', subtitle: 'Model revenue, costs and profit', href: '/simulator', kind: 'Page' },
  { title: 'Inflation calculator', subtitle: 'CPI-U adjusted dollars', href: '/#inflation-tools', kind: 'Page' },
  { title: 'The Analytic Breakers', subtitle: 'Cinematic player banners and verified feats', href: '/analytic-breakers', kind: 'Page' },
  { title: 'NBA stats center', subtitle: 'Live scores, box scores, schedule, leaders', href: '/stats', kind: 'Page' },
  { title: 'NBA awards', subtitle: 'Voting history, races, fan vote', href: '/awards', kind: 'Page' },
  { title: '50–40–90 Club', subtitle: 'Members, near misses, current-season race', href: '/fifty-forty-ninety', kind: 'Page' },
  { title: 'Player financial database', subtitle: 'Salaries and career periods', href: '/players', kind: 'Page' },
  { title: 'Methodology & sources', subtitle: 'Data labels, CPI, Forbes definitions', href: '/methodology', kind: 'Page' },
  { title: 'About the creator', subtitle: 'Arafat Norman', href: '/about', kind: 'Page' },
]

function buildIndex(): Result[] {
  const seasons: Result[] = championSeasons.map((s) => ({
    title: `${s.season} ${s.team}`,
    subtitle: `Champion · coach ${s.coach}`,
    href: `/?season=${encodeURIComponent(s.season)}`,
    kind: 'Season',
  }))
  const teams: Result[] = FRANCHISES.map((t) => ({
    title: t.name,
    subtitle: `Franchise finances · ${t.abbr}`,
    href: `/finances?team=${t.abbr}`,
    kind: 'Team',
  }))
  const seen = new Set<string>()
  const players: Result[] = []
  for (const s of championSeasons) {
    for (const p of s.players) {
      const key = `${p.id}|${s.season}`
      if (seen.has(key)) continue
      seen.add(key)
      players.push({
        title: p.name, playerId:p.id, team:s.abbr,
        subtitle: `${s.season} ${s.abbr} roster`,
        href: `/?season=${encodeURIComponent(s.season)}#roster`,
        kind: 'Player',
      })
    }
  }
  const shooters: Result[] = SHOOTERS.map((p) => ({
    title: p.name, playerId:p.id,
    subtitle: '50–40–90 shooting profile',
    href: `/fifty-forty-ninety?player=${p.id}#profiles`,
    kind: 'Player',
  }))
  const breakers: Result[] = BREAKERS.map((b) => ({ title: b.name, playerId:b.id, team:b.team, subtitle: `Analytic Breakers · ${b.headline}`, href: `/analytic-breakers?player=${b.slug}`, kind: 'Player' }))
  return [...PAGES, ...teams, ...seasons, ...breakers, ...shooters, ...players]
}

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function SiteSearch() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const index = useMemo(buildIndex, [])
  const boxRef = useRef<HTMLDivElement>(null)

  const results = useMemo(() => {
    const terms = normalize(q).split(/\s+/).filter(Boolean)
    if (!terms.length) return []
    return index.filter((r) => terms.every((t) => normalize(`${r.title} ${r.subtitle}`).includes(t))).slice(0, 12)
  }, [q, index])

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  return (
    <div ref={boxRef} className="relative">
      <label htmlFor="site-search" className="sr-only">
        Search seasons, teams and players
      </label>
      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
      <input
        id="site-search"
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
          if (e.key === 'Enter' && results[0]) window.location.href = results[0].href
        }}
        placeholder="Search…"
        autoComplete="off"
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls="site-search-results"
        className="h-11 w-32 rounded-xl border border-white/15 bg-slate-900 pl-9 pr-3 text-sm text-white placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-[var(--team-accent)] sm:w-56"
      />
      {open && q.trim() && (
        <ul
          id="site-search-results"
          role="listbox"
          className="absolute right-0 top-12 z-50 max-h-[70vh] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-white/15 bg-slate-950 p-1 shadow-2xl"
        >
          {results.length === 0 && <li className="p-3 text-sm text-slate-400">No matches.</li>}
          {results.map((r) => (
            <li key={`${r.kind}-${r.href}-${r.title}`} role="option" aria-selected={false}>
              <a href={r.href} className="flex items-start justify-between gap-3 rounded-lg p-3 hover:bg-white/10">
                <span className="flex min-w-0 items-center gap-2">{r.playerId&&<PlayerHeadshot id={r.playerId} name={r.title} team={r.team} size={32}/>}<span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{r.title}</span>
                  <span className="block truncate text-xs text-slate-400">{r.subtitle}</span>
                </span></span>
                <span className="shrink-0 text-[11px] uppercase tracking-wide text-slate-500">{r.kind}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

