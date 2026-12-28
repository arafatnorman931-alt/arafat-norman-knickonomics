'use client'

import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { SiteSearch } from '@/components/site-search'

export const NAV_LINKS = [
  { href: '/', label: 'Home', desktop: false },
  { href: '/champions', label: 'Champions', desktop: true },
  { href: '/analytic-breakers', label: 'Breakers', desktop: true },
  { href: '/stats', label: 'Stats', desktop: true },
  { href: '/net-rating', label: 'Net Rating', desktop: true },
  { href: '/trades', label: 'Trades', desktop: true },
  { href: '/records', label: 'Records', desktop: true },
  { href: '/record-books', label: 'Record Books', desktop: false },
  { href: '/leaders', label: 'Leaders', desktop: false },
  { href: '/value-index', label: 'Value Index', desktop: false },
  { href: '/directory', label: 'Directory', desktop: false },
  { href: '/nba-model', label: 'NBA Model', desktop: true },
  { href: '/analytics-lab', label: 'Analytics Lab', desktop: false },
  { href: '/awards', label: 'Awards', desktop: true },
  { href: '/fifty-forty-ninety', label: '50-40-90', desktop: true },
  { href: '/finances', label: 'Finances', desktop: true },
  { href: '/financial-history', label: 'NBA Financial History', desktop: false },
  { href: '/ask', label: 'Ask ABO', desktop: false },
  { href: '/player-salary', label: 'Player Salary', desktop: false },
  { href: '/team-salary', label: 'Team Salary', desktop: false },
  { href: '/unfulfilling-salaries', label: 'Unfulfilling Salaries', desktop: false },
  { href: '/salary-dumps', label: 'Salary Dumps', desktop: false },
  { href: '/player-worth', label: 'Player Worth', desktop: false },
  { href: '/roster-builder', label: 'Roster Builder', desktop: false },
  { href: '/contracts', label: 'Contracts', desktop: false },
  { href: '/compare', label: 'Compare', desktop: false },
  { href: '/players', label: 'Players', desktop: true },
  { href: '/simulator', label: 'Simulator', desktop: false },
  { href: '/methodology', label: 'Methodology', desktop: false },
  { href: '/news', label: 'News', desktop: false },
  { href: '/data-status', label: 'Data Status', desktop: false },
  { href: '/about', label: 'About', desktop: false },
]

export function SiteNav() {
  const [open, setOpen] = useState(false)
  return (
    <nav aria-label="Primary" className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/85 backdrop-blur">
      <div className="mx-auto flex min-h-14 max-w-7xl items-center gap-3 px-4 py-2 md:px-8">
        <a href="/" aria-label="A Basketball Omnia home" className="flex min-h-11 shrink-0 items-center gap-2 text-sm font-semibold tracking-tight sm:text-base">
          <span
            aria-hidden="true"
            className="size-3 rounded-full transition-colors duration-500"
            style={{ background: 'linear-gradient(135deg, var(--team-primary), var(--team-secondary))' }}
          />
          <span>
            <span className="font-bold">ABO</span>
            <span className="ml-2 hidden font-normal text-slate-400 sm:inline xl:hidden 2xl:inline">A Basketball Omnia</span>
          </span>
        </a>
        <ul className="ml-auto hidden items-center gap-0.5 xl:flex">
          {NAV_LINKS.filter((l) => l.desktop).map((l) => (
            <li key={l.href}>
              <a href={l.href} className="whitespace-nowrap rounded-full px-2.5 py-2 text-sm text-slate-200 hover:bg-white/10 hover:text-white">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="ml-auto xl:ml-2">
          <SiteSearch />
        </div>
        <button
          type="button"
          className="grid size-11 shrink-0 place-items-center rounded-xl border border-white/15"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
        </button>
      </div>
      {open && (
        <ul id="mobile-nav" className="grid grid-cols-2 gap-1 border-t border-white/10 px-4 py-3 sm:grid-cols-4 xl:grid-cols-6">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="block min-h-11 rounded-lg px-3 py-3 text-sm hover:bg-white/10">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </nav>
  )
}
