'use client'

import { useMemo, useState } from 'react'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { Move, RankTrend } from '@/components/league/rank-trend'
import { RankingBadge } from '@/components/awards/ranking-badge'
import formJson from '@/data/feeds/form.json'
import standingsJson from '@/data/feeds/standings.json'
import { RACE_RULES, TEAM_RACES, gamesEligibility } from '@/lib/league/player-model.mjs'
import { HISTORY, LEAGUE, LEAGUE_SEASON, movement, race, teamGames, type RaceRow } from '@/lib/league/store'
import { franchiseAbbr } from '@/lib/media'
import { fmtPct } from '@/lib/shooting/core'

export const RACES = [
  { id: 'mvp', name: 'Most Valuable Player' }, { id: 'dpoy', name: 'Defensive Player of the Year' },
  { id: 'roy', name: 'Rookie of the Year' }, { id: 'smoy', name: 'Sixth Man of the Year' },
  { id: 'all-nba', name: 'All-NBA Teams' }, { id: 'all-defensive', name: 'All-Defensive Teams' }, { id: 'all-rookie', name: 'All-Rookie Teams' },
  { id: 'mip', name: 'Most Improved Player' }, { id: 'clutch', name: 'Clutch Player of the Year' }, { id: 'coy', name: 'Coach of the Year' },
] as const
export type RaceId = (typeof RACES)[number]['id']
const WHY: Partial<Record<RaceId, string>> = {
  mip: 'This race needs every player’s 2025–26 statistics to measure improvement, and no complete, permitted copy is loaded.',
  clutch: 'This race needs scoring in the last five minutes of close games, which is not in the data.',
  coy: 'This race needs team records and a documented expectation for each team. No such model exists here yet.',
}
const RECORDS = new Map((standingsJson.rows as unknown as { team: string; w: number; l: number }[]).map((r) => [r.team, `${r.w}-${r.l}`]))
type Last5 = { g: number; pts: number; trb: number; ast: number }
const LAST5 = new Map((formJson.rows as unknown as { id: string; last5: Last5 | null }[]).map((r) => [r.id, r.last5]))
const ELIGIBILITY = {
  ok: { cls: 'text-emerald-300', text: 'On track for 65 games' },
  risk: { cls: 'text-amber-200', text: 'At risk for 65 games' },
  out: { cls: 'text-rose-300', text: 'Cannot reach 65 games' },
}

function Candidate({ c, id }: { c: RaceRow; id: RaceId }) {
  const [open, setOpen] = useState(false)
  const p = c.player
  const base = id in TEAM_RACES ? TEAM_RACES[id as keyof typeof TEAM_RACES].from : id
  const m = movement('award-' + base, c.id, c.rank)
  const rookieAward = base === 'roy'
  const e = gamesEligibility(p.g, teamGames(p))
  const mark = ELIGIBILITY[e.status as keyof typeof ELIGIBILITY]
  const abbr = franchiseAbbr(p.team) ?? p.team
  const last = LAST5.get(c.id)
  const stat = (label: string, v: string) => <div key={label}><dt className="text-[11px] text-slate-400">{label}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>
  const n = (v: number | null | undefined, d = 1) => (v === null || v === undefined ? '—' : v.toFixed(d))
  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <span className="w-6 shrink-0 text-right text-lg font-bold tabular-nums">{c.rank}</span>
        <span className="w-6 shrink-0"><Move m={m} /></span>
        <PlayerHeadshot id={p.id} name={p.name} team={p.team} nbaId={p.nbaId} size={44} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-tight">{p.name}</p>
          <p className="flex items-center gap-1 text-xs text-slate-400"><TeamLogo team={p.team} size={16} />{abbr}{RECORDS.has(abbr) ? ` ${RECORDS.get(abbr)}` : ''} · {p.g} games</p>
        </div>
        <div className="shrink-0 text-right"><p className="text-xl font-bold tabular-nums">{c.score.toFixed(1)}</p><p className="text-[11px] text-slate-400">model score</p></div>
      </div>
      <dl className="mt-2 grid grid-cols-4 gap-2 text-sm sm:grid-cols-8 sm:pl-[4.5rem]">
        {stat('PTS', n(p.pts))}{stat('REB', n(p.trb))}{stat('AST', n(p.ast))}{stat('TS%', p.ts == null ? '—' : fmtPct(p.ts))}
        {stat('STL', n(p.stl))}{stat('BLK', n(p.blk))}{stat('BPM', n(p.bpm))}{stat('VORP', n(p.vorp))}
      </dl>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:pl-[4.5rem]">
        {rookieAward ? <span className="text-slate-300">No 65-game minimum</span> : <span className={mark.cls}>{mark.text}{e.missed > 0 ? ` (missed about ${e.missed}; limit ${e.allowed})` : ''}</span>}
        {p.injury && <span className="text-amber-200">Injury report: {{ O: 'out', D: 'day to day', S: 'out for season' }[p.injury.status]}{p.injury.part ? `, ${p.injury.part.toLowerCase()}` : ''}</span>}
        {last && <span className="text-slate-300">Last 5: {(last.pts / 5).toFixed(1)} pts, {(last.trb / 5).toFixed(1)} reb, {(last.ast / 5).toFixed(1)} ast</span>}
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="min-h-9 underline underline-offset-4">{open ? 'Hide trend' : 'Ranking trend'}</button>
      </div>
      {open && <div className="mt-2 sm:pl-[4.5rem]"><RankTrend trend={m.trend} label="Race rank by day" /></div>}
    </li>
  )
}

export function AwardRaces({ only, initial = 'mvp' }: { only?: RaceId; initial?: RaceId }) {
  const [picked, setPicked] = useState<RaceId>(initial)
  const id = only ?? picked
  const rows = useMemo(() => race(id), [id])
  const teamRace = id in TEAM_RACES ? TEAM_RACES[id as keyof typeof TEAM_RACES] : null
  const rule = RACE_RULES[(teamRace?.from ?? id) as keyof typeof RACE_RULES] as { scoreLabel: string; pool: string } | undefined
  const tracked = HISTORY.filter((d) => d.cats['award-mvp']).length
  return (
    <div>
      {!only && <label className="block max-w-sm text-sm">Race<select value={id} onChange={(e) => setPicked(e.target.value as RaceId)} className="mt-1 block h-11 w-full rounded-lg border border-white/20 bg-slate-950 px-2 text-base">{RACES.map((r) => <option key={r.id} value={r.id}>{r.name}{WHY[r.id] ? ' (not available)' : ''}</option>)}</select></label>}
      <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-300"><RankingBadge kind="analytical" />An ABO projection for {LEAGUE_SEASON}, not a vote.</p>
      {!rule ? <p className="mt-3 rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-slate-300">{WHY[id]} No ranking is shown.</p> : (
        <>
          {(teamRace ? teamRace.teams : [null]).map((t) => (
            <div key={t ?? 'all'} className="mt-3">
              {t && <h4 className="font-semibold" style={{ color: 'var(--team-accent)' }}>{t}</h4>}
              <ol className="divide-y divide-white/10">{rows.filter((r) => !t || r.team === t).map((c) => <Candidate key={c.id} c={c} id={id} />)}</ol>
            </div>
          ))}
          <p className="mt-3 text-xs text-slate-400">Sorted by {rule.scoreLabel} (0–100) among players with {rule.pool}. Same model as the <a href="/nba-model" className="underline">NBA Model</a> page; <a href="/methodology#award-races" className="underline">full formula</a>. Stats through {LEAGUE.box.asOf}. {tracked < 2 ? 'Movement starts with the next stored ranking. ' : ''}Team games are estimated from the most-used teammate{RECORDS.size ? '' : '; team records need the live feed'}. No win probability is shown because the model has not been tested against past votes.</p>
        </>
      )}
    </div>
  )
}
