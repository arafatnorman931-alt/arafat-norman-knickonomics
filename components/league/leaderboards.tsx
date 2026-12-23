'use client'

import { useMemo, useState } from 'react'
import { PlayerHeadshot } from '@/components/media'
import { Move, RankTrend } from '@/components/league/rank-trend'
import formJson from '@/data/feeds/form.json'
import { CATEGORIES, MISSING_CATEGORIES, categoryOf as findCategory, leaderboard, valueFor } from '@/lib/league/categories.mjs'
import { LEAGUE, LEAGUE_ROWS, RATINGS_THROUGH, movement, type LeagueRow } from '@/lib/league/store'
import { franchiseAbbr } from '@/lib/media'
import { fmtPct } from '@/lib/shooting/core'
import { CURRENT } from '@/lib/shooting/data'

type Category = { key: string; label: string; type: 'counting' | 'rate'; exact?: boolean; seasonTotal?: number; total?: (r: LeagueRow) => number | null; rule?: string; pct?: boolean; digits?: number; advanced?: boolean; rated?: boolean }
const categoryOf = (key: string) => findCategory(key) as Category | undefined
type Mode = 'perGame' | 'totals' | 'per36' | 'per100'
type Span = 'season' | 'last5' | 'last10' | 'last20'
type Window = Record<'g' | 'min' | 'fg' | 'fga' | 'tp' | 'tpa' | 'ft' | 'fta' | 'drb' | 'trb' | 'ast' | 'stl' | 'blk' | 'tov' | 'pts', number>
type FormRow = { id: string; dd: number; td: number; last5: Window | null; last10: Window | null; last20: Window | null }
const FORM = new Map((formJson.rows as unknown as FormRow[]).map((r) => [r.id, r]))
const pill = (on: boolean) => `min-h-11 rounded-full border px-4 text-sm disabled:cursor-not-allowed disabled:opacity-40 ${on ? 'border-[var(--team-accent)] bg-white/10' : 'border-white/20'}`
const field = 'mt-1 block h-11 w-full rounded-lg border border-white/20 bg-slate-950 px-2 text-base'

/** A player's row rebuilt from his last N games. Season-only fields are left out, not carried over. */
function windowRow(r: LeagueRow, span: Exclude<Span, 'season'>): LeagueRow | null {
  const w = FORM.get(r.id)?.[span]
  if (!w) return null
  const g = w.g
  return { ...r, g, mp: w.min / g, pts: w.pts / g, trb: w.trb / g, drb: w.drb / g, ast: w.ast / g, stl: w.stl / g, blk: w.blk / g, tov: w.tov / g, tp: w.tp / g, fga: w.fga / g, fta: w.fta / g, fgT: w.fg, fgaT: w.fga, tpT: w.tp, tpaT: w.tpa, ftT: w.ft, ftaT: w.fta, ptsT: w.pts, per: null, bpm: null, obpm: null, dbpm: null, vorp: null, dws: null, usg: null, ortg: null, drtg: null, net: null, onNet: null, onOff: null, poss: null }
}

export function Leaderboards() {
  const [key, setKey] = useState('pts')
  const [mode, setMode] = useState<Mode>('perGame')
  const [span, setSpan] = useState<Span>('season')
  const [team, setTeam] = useState('')
  const [qualified, setQualified] = useState(true)
  const [limit, setLimit] = useState(15)
  const [open, setOpen] = useState<string | null>(null)
  const cat = categoryOf(key)!
  const hasForm = FORM.size > 0
  const canTotal = cat.type === 'counting' && (cat.exact || LEAGUE_ROWS.some((r) => cat.total!(r) !== null))
  const useMode: Mode = cat.type === 'rate' ? 'perGame' : mode === 'totals' && !canTotal ? 'perGame' : (mode === 'per36' || mode === 'per100') && key === 'mp' ? 'perGame' : mode === 'per100' && span !== 'season' ? 'perGame' : mode

  const ranked = useMemo(() => {
    const rows = span === 'season' ? LEAGUE_ROWS : LEAGUE_ROWS.flatMap((r) => windowRow(r, span) ?? [])
    return leaderboard(cat, rows, { mode: useMode, qualifiedOnly: qualified && span === 'season' }) as { row: LeagueRow; value: number; rank: number }[]
  }, [cat, span, useMode, qualified])
  const list = ranked.filter((x) => !team || franchiseAbbr(x.row.team) === team)
  const tracksRank = span === 'season' && useMode === 'perGame' && qualified
  const show = (v: number) => cat.type === 'rate' ? (cat.pct ? fmtPct(v) : v.toFixed(cat.digits ?? 1)) : useMode === 'totals' ? Math.round(v).toLocaleString() : v.toFixed(1)
  const teams = useMemo(() => [...new Set(LEAGUE_ROWS.map((r) => franchiseAbbr(r.team)).filter((t): t is string => !!t))].sort(), [])
  const rated = cat.type === 'rate' && !!cat.rated, advanced = cat.type === 'rate' && (cat.advanced || rated)
  const source = rated || useMode === 'per100' ? { label: 'SportsDataverse play-by-play and box scores (CC BY 4.0)', url: 'https://github.com/sportsdataverse/sportsdataverse-data' } : advanced ? LEAGUE.advanced.source : cat.type === 'counting' && !cat.exact ? LEAGUE.box.source : CURRENT.source

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm">Statistic<select value={key} onChange={(e) => { setKey(e.target.value); setLimit(15); setOpen(null) }} className={field}>{CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select></label>
        <label className="text-sm">Games
          <select value={span} onChange={(e) => setSpan(e.target.value as Span)} className={field}>
            <option value="season">Regular season</option>
            {(['5', '10', '20'] as const).map((n) => <option key={n} value={`last${n}`} disabled={!hasForm || advanced}>Last {n} games{hasForm ? '' : ' (needs live feed)'}</option>)}
            <option disabled>Playoffs (start in April)</option>
          </select>
        </label>
        <label className="text-sm">Team<select value={team} onChange={(e) => setTeam(e.target.value)} className={field}><option value="">All teams</option>{teams.map((t) => <option key={t}>{t}</option>)}</select></label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {([['perGame', 'Per game'], ['per36', 'Per 36 minutes'], ['per100', 'Per 100 possessions'], ['totals', 'Totals']] as const).map(([m, label]) => (
          <button key={m} type="button" aria-pressed={cat.type === 'counting' && useMode === m} disabled={cat.type === 'rate' || (m === 'totals' && !canTotal) || ((m === 'per36' || m === 'per100') && key === 'mp') || (m === 'per100' && span !== 'season')} onClick={() => setMode(m)} className={pill(cat.type === 'counting' && useMode === m)}>{label}</button>
        ))}
        <label className="flex min-h-11 items-center gap-2 px-2 text-sm"><input type="checkbox" className="size-5 accent-[var(--team-accent)]" checked={qualified} disabled={span !== 'season' || useMode === 'totals'} onChange={(e) => setQualified(e.target.checked)} />Qualified players only</label>
      </div>
      {cat.type === 'counting' && !canTotal && <p className="mt-2 text-xs text-slate-400">Totals for {cat.label.toLowerCase()} need box scores from the live feed. Published per-game figures are shown.</p>}

      {list.length === 0 ? <p className="mt-4 text-sm text-slate-300">No qualified players match. Clear the team filter or include players below the minimum.</p> : (
        <ol className="mt-3 divide-y divide-white/5">
          {list.slice(0, limit).map(({ row: r, value, rank }) => {
            const m = tracksRank ? movement(key, r.id, rank) : { previous: null, change: null, trend: [] }
            const isOpen = open === r.id
            return (
              <li key={r.id}>
                <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.id)} className="flex min-h-12 w-full items-center gap-3 rounded-lg py-2 text-left text-sm hover:bg-white/5">
                  <span className="w-7 shrink-0 text-right tabular-nums text-slate-400">{rank}</span>
                  <span className="w-7 shrink-0"><Move m={m} /></span>
                  <PlayerHeadshot id={r.id} name={r.name} team={r.team} nbaId={r.nbaId} size={32} />
                  <span className="min-w-0 flex-1 leading-tight">{r.name} <span className="block text-xs text-slate-400 sm:inline">{franchiseAbbr(r.team)} · {r.g} G</span></span>
                  <span className="font-semibold tabular-nums">{show(value)}</span>
                </button>
                {isOpen && (
                  <div className="grid gap-4 rounded-lg bg-white/5 p-3 sm:grid-cols-2">
                    <dl className="grid grid-cols-3 gap-2 text-sm">{['pts', 'trb', 'ast', 'stl', 'blk', 'ts'].map((k) => { const c = categoryOf(k)!; const v = valueFor(c, r, 'perGame'); return <div key={k}><dt className="text-xs text-slate-400">{c.label}</dt><dd className="font-semibold tabular-nums">{v === null ? '—' : c.type === 'rate' ? fmtPct(v) : v.toFixed(1)}</dd></div> })}
                      {FORM.has(r.id) && <><div><dt className="text-xs text-slate-400">Double-doubles</dt><dd className="font-semibold tabular-nums">{FORM.get(r.id)!.dd}</dd></div><div><dt className="text-xs text-slate-400">Triple-doubles</dt><dd className="font-semibold tabular-nums">{FORM.get(r.id)!.td}</dd></div></>}
                    </dl>
                    {tracksRank && <RankTrend trend={m.trend} label={`${cat.label} rank by day`} />}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      )}
      {limit < list.length && <button type="button" onClick={() => setLimit((n) => n + 25)} className={`mt-3 ${pill(false)}`}>Show 25 more</button>}
      <p className="mt-3 text-xs text-slate-400">
        {span === 'season' && qualified && useMode !== 'totals' && (cat.type === 'rate' ? `Minimum: ${cat.rule}. ` : `Minimum: 58 games per 82, prorated${cat.seasonTotal ? `, or ${cat.seasonTotal.toLocaleString()} ${cat.label.toLowerCase()} per 82` : ''}. `)}
        Arrows compare with the previous stored day. Source: <a className="underline" href={source.url} target="_blank" rel="noreferrer">{source.label}</a>, through {rated ? RATINGS_THROUGH : advanced ? LEAGUE.advanced.asOf : LEAGUE.box.asOf}.
      </p>
      {!hasForm && <p className="mt-2 text-xs text-slate-400">Not available yet: {MISSING_CATEGORIES.map((m) => `${m.label.toLowerCase()} (needs ${m.needs})`).join('; ')}.</p>}
      <p className="mt-2 text-sm"><a href="/net-rating/current-season" className="underline underline-offset-4">All ratings and on/off numbers</a></p>
    </div>
  )
}
