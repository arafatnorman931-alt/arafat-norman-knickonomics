'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { PlayerHeadshot } from '@/components/media'
import { championSeasons } from '@/lib/champions'
import { FRANCHISES } from '@/lib/franchises'
import { positionLabel, prepare, searchPlayers } from '@/lib/players/search.mjs'

type Result = { title: string; subtitle: string; href: string; kind: 'Season' | 'Team' | 'Player' | 'Page'; playerId?:string; team?:string }

const PAGES: Result[] = [
  { title: 'ABO Value Index', subtitle: 'Performance against pay, contract value, tiers and your own weights', href: '/value-index', kind: 'Page' },
  { title: 'All-time leaders', subtitle: 'Career and season leaderboards by era, team and position', href: '/leaders', kind: 'Page' },
  { title: 'Player directory', subtitle: 'Browse every NBA player', href: '/directory', kind: 'Page' },
  { title: 'Staff earnings', subtitle: 'Coach and executive compensation', href: '/champions#staff-earnings', kind: 'Page' },
  { title: 'Player contracts and salaries', subtitle: 'Compare historical player contracts', href: '/champions#compare-players', kind: 'Page' },
  { title: 'Home — Explore categories', subtitle: 'All ABO categories', href: '/', kind: 'Page' },
  { title: 'NBA Champions', subtitle: 'Championship rosters, salaries and history', href: '/champions', kind: 'Page' },
  { title: 'NBA Player Model', subtitle: '2026–27 rankings, salaries, cap manager, injuries, trade machine and trade block', href: '/nba-model', kind: 'Page' },
  { title: 'NBA Analytics Lab', subtitle: 'Player rankings, comparison, awards and custom statistical weights', href: '/analytics-lab', kind: 'Page' },
  { title: 'Player Salary', subtitle: 'Salaries ranked, value for money, contract steals', href: '/player-salary', kind: 'Page' },
  { title: 'Team Salary', subtitle: 'Payrolls, cost per win, price of a championship', href: '/team-salary', kind: 'Page' },
  { title: 'Unfulfilling Salaries', subtitle: 'Worst contract returns, Finesse Index, player stories', href: '/unfulfilling-salaries', kind: 'Page' },
  { title: 'What Is This Player Worth?', subtitle: 'Estimated fair salary and a fair new contract', href: '/player-worth', kind: 'Page' },
  { title: 'Build Your Own Roster', subtitle: 'Salary Cap Challenge and Realistic GM mode', href: '/roster-builder', kind: 'Page' },
  { title: 'Contracts and salary cap', subtitle: 'Cap history, max and rookie deals, extensions, career earnings', href: '/contracts', kind: 'Page' },
  { title: 'Team finances', subtitle: 'Revenue, expenses, statements, valuation', href: '/finances', kind: 'Page' },
  { title: 'Compare champions', subtitle: 'Side-by-side championship economics', href: '/compare', kind: 'Page' },
  { title: 'Financial simulator', subtitle: 'Model revenue, costs and profit', href: '/simulator', kind: 'Page' },
  { title: 'Inflation calculator', subtitle: 'CPI-U adjusted dollars', href: '/champions#inflation-tools', kind: 'Page' },
  { title: 'The Analytic Breakers', subtitle: 'Cinematic player banners and verified feats', href: '/analytic-breakers', kind: 'Page' },
  { title: 'NBA stats center', subtitle: 'Live scores, box scores, schedule, leaders', href: '/stats', kind: 'Page' },
  { title: 'NBA awards', subtitle: 'Voting history, races, fan vote', href: '/awards', kind: 'Page' },
  { title: '50–40–90 Club', subtitle: 'Members, near misses, current-season race', href: '/fifty-forty-ninety', kind: 'Page' },
  { title: 'Player financial database', subtitle: 'Salaries and career periods', href: '/players', kind: 'Page' },
  { title: 'News Center', subtitle: 'Official, reported and rumored NBA news', href: '/news', kind: 'Page' },
  { title: 'Data status', subtitle: 'What is live, delayed or unavailable', href: '/data-status', kind: 'Page' },
  { title: 'Methodology & sources', subtitle: 'Data labels, CPI, Forbes definitions', href: '/methodology', kind: 'Page' },
  { title: 'About the creator', subtitle: 'Arafat Norman', href: '/about', kind: 'Page' },
]

function buildIndex(): Result[] {
  const seasons: Result[] = championSeasons.map((s) => ({
    title: `${s.season} ${s.team}`,
    subtitle: `Champion · coach ${s.coach}`,
    href: `/champions?season=${encodeURIComponent(s.season)}`,
    kind: 'Season',
  }))
  const teams: Result[] = FRANCHISES.map((t) => ({
    title: t.name,
    subtitle: `Franchise finances · ${t.abbr}`,
    href: `/finances?team=${t.abbr}`,
    kind: 'Team',
  }))
  return [...PAGES, ...teams, ...seasons]
}

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[–—]/g, '-').toLowerCase()

type Row = [number | string, string, 0 | 1, string, string, string[], number, string, string]
type Prepared = ReturnType<typeof prepare>
let loading: Promise<Prepared> | null = null
/** The player list is fetched once, the first time someone uses search. */
const loadPlayers = () => (loading ??= fetch('/search/players.json').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() }).then((j: { players: Row[] }) => prepare(j.players)).catch((e) => { loading = null; throw e }))

export function SiteSearch() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [players, setPlayers] = useState<Prepared | null>(null)
  const [failed, setFailed] = useState(false)
  const index = useMemo(buildIndex, [])
  const boxRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const load = () => { setFailed(false); loadPlayers().then(setPlayers).catch(() => setFailed(true)) }

  const results = useMemo(() => {
    const terms = normalize(q).split(/\s+/).filter(Boolean)
    if (!terms.length) return []
    const other = index.filter((r) => terms.every((t) => normalize(`${r.title} ${r.subtitle}`).includes(t)))
    const people: Result[] = players ? searchPlayers(players, q, 8).map((p) => ({ title: p.name, subtitle: [p.team || p.teams.slice(0, 3).join(', '), positionLabel(p.pos), p.years, p.active ? 'Active' : ''].filter(Boolean).join(' · ') || 'Career profile', href: `/player/${p.id}`, kind: 'Player', playerId: `nba-${p.id}`, team: p.team || p.teams[0] || undefined })) : []
    // A search that names a team, season or page exactly still finds it first.
    const exact = other.filter((r) => normalize(r.title) === normalize(q.trim()))
    return [...exact, ...people, ...other.filter((r) => !exact.includes(r)).slice(0, people.length ? 4 : 12)].slice(0, 12)
  }, [q, index, players])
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
  const waiting = !players && !failed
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
          if (e.key === 'Enter' && !waiting && results.length) window.location.href = results[Math.max(active, 0)].href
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
          {!waiting && results.length === 0 && <p role="status" className="p-3 text-sm text-slate-300">Nothing matches “{q.trim()}”. Try a last name, a team or a position.</p>}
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
