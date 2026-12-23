'use client'

import { useEffect, useMemo, useState } from 'react'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { DataStamp } from '@/components/data/data-stamp'
import { VariantRaces } from '@/components/shooting/variant-races'
import { Move } from '@/components/league/rank-trend'
import { movement } from '@/lib/league/store'
import { ProfileChart } from '@/components/shooting/profile-chart'
import { ShortCell, ShotBar } from '@/components/shooting/shot-bars'
import { franchiseAbbr } from '@/lib/media'
import { KINDS, KIND_LABEL, MINIMUMS_PER_82, THRESHOLDS, fmtPct, futureShotsNeeded, meetsAllExact, minimumsFor, pastShotsNeeded, pctOf, ppg, qualification, type Kind, type ShootingLine, type ShotsNeeded, type ThresholdMode } from '@/lib/shooting/core'
import { MEMBER_NOTES, NEAR_MISS_MAX_SHORTFALL, bestSeason, buildDataset, seasonsFor } from '@/lib/shooting/data'
import { MEMBERS_SOURCE } from '@/lib/shooting/history'
import { RANKING_FORMULA, byProximity, type Ranked } from '@/lib/shooting/ranking'
import { applyTeamTheme, teamTheme } from '@/lib/teams'

const SECTIONS = [
  { id: 'club', label: 'Club' },
  { id: 'near-misses', label: 'Near misses' },
  { id: 'all-shooters', label: 'Every shooter' },
  { id: 'never', label: 'Never qualified' },
  { id: 'active', label: 'Active players' },
  { id: 'race', label: 'Season race' },
  { id: 'other-races', label: 'Other races' },
  { id: 'profiles', label: 'Profiles' },
  { id: 'compare', label: 'Compare' },
  { id: 'formula', label: 'Formula' },
]

const keyOf = (r: { playerId: string; season: string }) => `${r.playerId}|${r.season}`
const themeFor = (team: string) => teamTheme(franchiseAbbr(team) ?? 'NYK')
const fmt1 = (n: number | null) => (n === null ? '—' : n.toFixed(1))
const fmtDate = (iso: string) => {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

function kindColors(team: string): Record<Kind, string> {
  const t = themeFor(team)
  return { fg: t.accent, tp: '#38bdf8', ft: '#f472b6' }
}

function describe(n: ShotsNeeded | null): string {
  if (!n) return '—'
  if (n.total === 0) return 'none'
  const parts = [n.threes && `${n.threes} three${n.threes === 1 ? '' : 's'}`, n.twos && `${n.twos} other FG`, n.freeThrows && `${n.freeThrows} FT`].filter(Boolean)
  return `${n.total} (${parts.join(' + ')})`
}

function ShotsNeededCell({ line, mode }: { line: ShootingLine; mode: ThresholdMode }) {
  const past = pastShotsNeeded(line, mode)
  const future = futureShotsNeeded(line, mode)
  if (past?.total === 0) return <span className="text-emerald-300">At or above</span>
  return (
    <span className="block text-xs leading-snug">
      <span className="block"><span className="text-slate-400">Misses → makes:</span> <strong className="tabular-nums">{describe(past)}</strong></span>
      <span className="block"><span className="text-slate-400">Makes in a row:</span> <strong className="tabular-nums">{describe(future)}</strong></span>
    </span>
  )
}

function ModeToggle({ mode, setMode }: { mode: ThresholdMode; setMode: (m: ThresholdMode) => void }) {
  return (
    <fieldset className="flex flex-wrap items-center gap-2 text-sm">
      <legend className="sr-only">Threshold rule for shots needed</legend>
      <span className="text-slate-400">Shots needed using:</span>
      {(['published', 'exact'] as const).map((m) => (
        <label key={m} className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-3 ${mode === m ? 'border-[var(--team-accent)] bg-white/10' : 'border-white/20'}`}>
          <input type="radio" name="threshold-mode" className="sr-only" checked={mode === m} onChange={() => setMode(m)} />
          {m === 'published' ? 'Official (3-decimal) rule' : 'Exact totals (≥ 50.000%)'}
        </label>
      ))}
    </fieldset>
  )
}

function Card({ id, title, subtitle, children }: { id: string; title: string; subtitle?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6">
      <h2 id={`${id}-h`} className="text-xl font-semibold md:text-2xl" style={{ color: 'var(--team-accent)' }}>{title}</h2>
      {subtitle && <div className="mt-1 text-sm text-slate-300">{subtitle}</div>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

function PlayerCell({ r, onOpen, size = 36 }: { r: Ranked; onOpen?: (id: string) => void; size?: number }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <PlayerHeadshot id={r.playerId} name={r.name} team={r.team} size={size} />
      <span className="min-w-0 overflow-hidden">
        {onOpen ? (
          <button type="button" onClick={() => onOpen(r.playerId)} className="block max-w-full truncate text-left font-medium underline decoration-dotted underline-offset-4 hover:text-white">
            {r.name}
          </button>
        ) : (
          <span className="block truncate font-medium">{r.name}</span>
        )}
        <span className="flex items-center gap-1 text-xs text-slate-400">
          <TeamLogo team={r.team} size={14} /> {r.season} · {r.team}
        </span>
      </span>
    </span>
  )
}

function Badge({ tone, children }: { tone: 'good' | 'warn' | 'muted' | 'info'; children: React.ReactNode }) {
  const cls = {
    good: 'border-emerald-300/40 bg-emerald-300/10 text-emerald-200',
    warn: 'border-amber-300/40 bg-amber-300/10 text-amber-200',
    muted: 'border-white/20 bg-white/5 text-slate-300',
    info: 'border-sky-300/40 bg-sky-300/10 text-sky-200',
  }[tone]
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${cls}`}>{children}</span>
}

function LeaderTable({ rows, onOpen, showQualified = false, caption, inProgress = false, initial = 12, mode = 'published', raceKey }: { rows: Ranked[]; onOpen: (id: string) => void; showQualified?: boolean; caption: string; inProgress?: boolean; initial?: number; mode?: ThresholdMode; raceKey?: string }) {
  const [all, setAll] = useState(false)
  if (rows.length === 0) return <p className="text-sm text-slate-400">No seasons match.</p>
  const shown = all ? rows : rows.slice(0, initial)
  const badges = (r: Ranked) => {
    const failing = qualification(r).filter((q) => !q.qualified)
    return (
      <span className="mt-1 flex flex-wrap gap-1">
        {r.member && <Badge tone="good">50–40–90{inProgress ? ' so far' : ''}</Badge>}
        {(showQualified || inProgress) && failing.length > 0 && (
          <Badge tone="warn">{inProgress ? 'Not on pace: ' : 'Below minimum: '}{failing.map((q) => KIND_LABEL[q.kind].replace('%', '')).join(', ')}</Badge>
        )}
        {inProgress && r.g < 10 && <Badge tone="muted">Small sample ({r.g} G)</Badge>}
      </span>
    )
  }
  const shortBy = (r: Ranked) => (
    <>
      {!r.member && <span className="block tabular-nums">{fmt1(r.shortfall)} pts short</span>}
      <ShotsNeededCell line={r} mode={mode} />
    </>
  )
  return (
    <div>
      {/* Phones: one card per season */}
      <ol className="space-y-2 md:hidden" aria-label={caption}>
        {shown.map((r, i) => (
          <li key={keyOf(r)} className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="flex items-start gap-2">
              <span className="w-6 shrink-0 pt-2 text-sm tabular-nums text-slate-400">{i + 1}{raceKey && <span className="block"><Move m={movement(raceKey, r.playerId, i + 1)} /></span>}</span>
              <div className="min-w-0 flex-1">
                <PlayerCell r={r} onOpen={onOpen} size={34} />
                {badges(r)}
              </div>
              <span className="shrink-0 text-right">
                <span className="block text-[10px] uppercase text-slate-400">Proximity*</span>
                <span className="text-lg font-bold tabular-nums">{r.proximity ?? '—'}</span>
              </span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 pl-8 text-sm">
              {KINDS.map((k) => (
                <div key={k}>
                  <span className="block text-[10px] uppercase text-slate-400">{KIND_LABEL[k]}</span>
                  <ShortCell line={r} kind={k} />
                </div>
              ))}
            </div>
            <div className="mt-2 pl-8 text-xs">{shortBy(r)}</div>
          </li>
        ))}
      </ol>
      {/* Tablets and up: table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="text-xs uppercase tracking-wide text-slate-400">
            <tr className="border-b border-white/10">
              <th scope="col" className="w-10 py-2 pr-2">#</th>
              <th scope="col" className="py-2 pr-3">Player · season</th>
              {KINDS.map((k) => <th key={k} scope="col" className="py-2 pr-3">{KIND_LABEL[k]}</th>)}
              <th scope="col" className="py-2 pr-3">Shots needed</th>
              <th scope="col" className="py-2 pr-3">PPG</th>
              <th scope="col" className="py-2 pr-1 text-right" title={RANKING_FORMULA.name}>Proximity*</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={keyOf(r)} className="border-b border-white/5 align-top">
                <td className="py-3 pr-2 tabular-nums text-slate-400">{i + 1}{raceKey && <span className="block"><Move m={movement(raceKey, r.playerId, i + 1)} /></span>}</td>
                <td className="max-w-[18rem] py-3 pr-3">
                  <PlayerCell r={r} onOpen={onOpen} />
                  {badges(r)}
                </td>
                {KINDS.map((k) => (
                  <td key={k} className="py-3 pr-3"><ShortCell line={r} kind={k} /></td>
                ))}
                <td className="py-3 pr-3 tabular-nums">{shortBy(r)}</td>
                <td className="py-3 pr-3 tabular-nums">{fmt1(ppg(r))}</td>
                <td className="py-3 pr-1 text-right font-semibold tabular-nums">{r.proximity ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > initial && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-3 min-h-11 rounded-full border border-white/20 px-4 text-sm hover:border-[var(--team-accent)]">
          {all ? `Show top ${initial}` : `Show all ${rows.length}`}
        </button>
      )}
    </div>
  )
}

function MemberCard({ r, rank, onOpen }: { r: Ranked; rank: number; onOpen: (id: string) => void }) {
  const t = themeFor(r.team)
  const colors = kindColors(r.team)
  const note = MEMBER_NOTES.get(keyOf(r))
  return (
    <li className="overflow-hidden rounded-xl border border-white/10 bg-white/5">
      <div className="h-1.5" style={{ background: `linear-gradient(90deg, ${t.primary}, ${t.secondary})` }} />
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <PlayerCell r={r} onOpen={onOpen} size={48} />
          <span className="shrink-0 text-right">
            <span className="block text-xs text-slate-400">Rank*</span>
            <span className="text-xl font-bold tabular-nums" style={{ color: t.accent }}>{rank}</span>
          </span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {KINDS.map((k) => <ShotBar key={k} line={r} kind={k} color={colors[k]} />)}
        </div>
        <p className="mt-3 text-xs text-slate-400">
          {fmt1(ppg(r))} PPG · {r.g} G · composite* {r.composite ?? '—'}
          {!meetsAllExact(r) && <span className="block text-amber-200">Qualifies on the published three-decimal figure only (exact totals fall just short)</span>}
          {note && <span className="block text-slate-300">{note}</span>}
        </p>
      </div>
    </li>
  )
}

export function FiftyFortyNinety({ children }: { children?: React.ReactNode }) {
  const data = useMemo(() => buildDataset(), [])
  const [profileId, setProfileId] = useState('curryst01')
  const [profileQuery, setProfileQuery] = useState('')
  const [includeUnqualified, setIncludeUnqualified] = useState(false)
  const [onPace, setOnPace] = useState(true)
  const [bestOnly, setBestOnly] = useState(true)
  const [mode, setMode] = useState<ThresholdMode>('published')
  const allRows = useMemo(() => [...data.history, ...data.current], [data])
  const [left, setLeft] = useState(keyOf(data.members.find((r) => r.playerId === 'curryst01') ?? data.members[0]))
  const [right, setRight] = useState(keyOf(data.nearMisses[0] ?? data.members[1]))

  // Deep links: ?player=nashst01 and ?compare=curryst01|2015–16,nashst01|2006–07
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const p = q.get('player')
    if (p && data.players.some((x) => x.id === p)) setProfileId(p)
    const c = q.get('compare')?.split(',')
    const valid = (k?: string) => !!k && allRows.some((r) => keyOf(r) === k)
    if (c && valid(c[0])) setLeft(c[0])
    if (c && valid(c[1])) setRight(c[1])
  }, [data, allRows])

  const profileRows = useMemo(() => seasonsFor(data, profileId), [data, profileId])
  const profile = data.players.find((p) => p.id === profileId)
  const profileTeam = profileRows[profileRows.length - 1]?.team ?? 'NYK'

  useEffect(() => {
    applyTeamTheme(themeFor(profileTeam))
  }, [profileTeam])

  const openProfile = (id: string) => {
    setProfileId(id)
    const url = new URL(window.location.href)
    url.searchParams.set('player', id)
    window.history.replaceState(null, '', url.toString())
    document.getElementById('profiles')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const nearRows = includeUnqualified
    ? [...data.nearMisses, ...data.history.filter((r) => !r.qualified && !r.member && r.shortfall !== null && r.shortfall > 0 && r.shortfall <= NEAR_MISS_MAX_SHORTFALL)].sort(byProximity)
    : data.nearMisses
  // Near-miss lists are sorted closest-first, so the first row per player is his closest season.
  const activeBest = bestOnly
    ? data.activeNearMisses.filter((r, i, arr) => arr.findIndex((x) => x.playerId === r.playerId) === i)
    : data.activeNearMisses

  const neverQualified = useMemo(() => {
    const memberIds = new Set(data.members.map((m) => m.playerId))
    const ids = [...new Set(data.history.map((r) => r.playerId))].filter((id) => !memberIds.has(id))
    return ids
      .map((id) => {
        const rows = data.history.filter((r) => r.playerId === id)
        const sum = (k: 'g' | 'fg' | 'fga' | 'tp' | 'tpa' | 'ft' | 'fta') => rows.reduce((t, r) => t + r[k], 0)
        const career: ShootingLine = { g: sum('g'), fg: sum('fg'), fga: sum('fga'), tp: sum('tp'), tpa: sum('tpa'), ft: sum('ft'), fta: sum('fta'), pts: null }
        const best = bestSeason(rows)
        return { player: data.players.find((p) => p.id === id)!, career, best }
      })
      .filter((x) => x.player)
      .sort((a, b) => (b.best?.proximity ?? -1) - (a.best?.proximity ?? -1))
  }, [data])

  const file = data.currentFile
  const pickerRows = useMemo(() => [...allRows].sort((a, b) => a.name.localeCompare(b.name) || b.season.localeCompare(a.season)), [allRows])
  const cmp = [left, right].map((k) => allRows.find((r) => keyOf(r) === k))
  const best = bestSeason(profileRows)
  const filteredPlayers = data.players.filter((p) => !profileQuery.trim() || p.name.toLowerCase().includes(profileQuery.trim().toLowerCase()))
  const raceMins = data.race[0]?.seasonGamesSoFar ?? 0

  return (
    <div className="flex flex-col gap-6">
      <DataStamp ids={['shooting']} />
      {/* Section navigation */}
      <nav aria-label="50–40–90 sections" className="sticky top-[3.6rem] z-30 -mx-4 overflow-x-auto border-y border-white/10 bg-slate-950/90 px-4 py-2 backdrop-blur md:mx-0 md:rounded-xl md:border">
        <ul className="flex gap-1 whitespace-nowrap">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="inline-flex min-h-10 items-center rounded-full px-3 text-sm text-slate-200 hover:bg-white/10">{s.label}</a>
            </li>
          ))}
        </ul>
      </nav>

      {/* Requirements */}
      <section aria-labelledby="req-h" className="grid gap-4 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:grid-cols-[1.2fr_1fr] md:p-6">
        <div>
          <h2 id="req-h" className="text-lg font-semibold">What it takes</h2>
          <ul className="mt-3 grid grid-cols-3 gap-2 text-center">
            {KINDS.map((k) => (
              <li key={k} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-2xl font-bold tabular-nums" style={{ color: 'var(--team-accent)' }}>{THRESHOLDS[k] * 100}%</p>
                <p className="text-xs text-slate-300">{KIND_LABEL[k]}</p>
                <p className="mt-1 text-[11px] text-slate-400">min. {MINIMUMS_PER_82[k]} made</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-2 text-sm text-slate-300">
          <p>All three percentages, as published to three decimals (.4996 shows as .500 and counts), in the same regular season.</p>
          <p>Minimums are today&apos;s NBA rules — 300 field goals, 82 threes and 125 free throws made — prorated for short seasons (e.g. {minimumsFor('2011–12').fg}/{minimumsFor('2011–12').tp}/{minimumsFor('2011–12').ft} in 66-game 2011–12). Earlier eras used other minimums, so &ldquo;qualified&rdquo; on old near misses means &ldquo;would qualify today&rdquo;.</p>
          <p>In-season, a player is <em>on pace</em> when his makes clear the minimums prorated to games played so far ({raceMins} of 82).</p>
          <p className="text-xs text-slate-400">
            Official seasons: <a className="underline" href={MEMBERS_SOURCE.url} target="_blank" rel="noopener noreferrer">{MEMBERS_SOURCE.label}</a>. Makes and attempts: Basketball-Reference player pages (retrieved {fmtDate(data.historyRetrieved)}).
          </p>
        </div>
      </section>

      <Card
        id="club"
        title={`The club: ${data.members.length} seasons, ${new Set(data.members.map((m) => m.playerId)).size} players`}
        subtitle={<>Ordered by the <a href="#formula" className="underline">temporary composite score*</a>. Tap a name for the full profile.</>}
      >
        <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.members.map((r, i) => <MemberCard key={keyOf(r)} r={r} rank={i + 1} onOpen={openProfile} />)}
        </ol>
        {data.unqualifiedPercentages.length > 0 && (
          <div className="mt-5 rounded-xl border border-amber-300/30 bg-amber-300/5 p-4 text-sm">
            <p className="font-semibold text-amber-100">Hit 50/40/90 but missed the minimums (not official)</p>
            <ul className="mt-2 space-y-2">
              {data.unqualifiedPercentages.map((r) => (
                <li key={keyOf(r)} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <PlayerCell r={r} onOpen={openProfile} size={28} />
                  <span className="tabular-nums text-slate-300">{fmtPct(pctOf(r, 'fg'))} / {fmtPct(pctOf(r, 'tp'))} / {fmtPct(pctOf(r, 'ft'))}</span>
                  <span className="text-xs text-amber-200">
                    {qualification(r).filter((q) => !q.qualified).map((q) => `${q.made} ${KIND_LABEL[q.kind].replace('%', '')} made (needs ${q.required})`).join(' · ')}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      <Card
        id="near-misses"
        title="All-time closest misses"
        subtitle={<>Qualified seasons within {NEAR_MISS_MAX_SHORTFALL} percentage points (combined) of 50/40/90, closest first. “Misses → makes” = missed shots that would have had to go in; “makes in a row” = consecutive future makes needed. A three counts once, for both FG% and 3P%.</>}
      >
        <div className="mb-3"><ModeToggle mode={mode} setMode={setMode} /></div>
        <label className="mb-3 flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="size-5 accent-[var(--team-accent)]" checked={includeUnqualified} onChange={(e) => setIncludeUnqualified(e.target.checked)} />
          Include seasons below today&apos;s volume minimums
        </label>
        <LeaderTable rows={nearRows} onOpen={openProfile} showQualified mode={mode} caption="All-time near-miss 50–40–90 seasons" />
        <p className="mt-3 text-xs text-slate-400">
          Coverage: the {new Set(data.history.map((r) => r.playerId)).size} tracked shooters&apos; full careers ({data.history.length} seasons), not every NBA season ever. Run the
          historical scan in the update workflow to widen it. Ties break on fewer makes short, then composite score.
        </p>
      </Card>

      {children}

      <Card id="never" title="Greatest shooters who never made it" subtitle="Tracked shooters with no official 50–40–90 season: career shooting and their closest qualified season.">
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {neverQualified.map(({ player, career, best }) => (
            <li key={player.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="flex items-center gap-2">
                <PlayerHeadshot id={player.id} name={player.name} team={player.team} size={40} />
                <div className="min-w-0">
                  <button type="button" onClick={() => openProfile(player.id)} className="block truncate text-left font-medium underline decoration-dotted underline-offset-4">{player.name}</button>
                  <p className="text-xs text-slate-400">Career {fmtPct(pctOf(career, 'fg'))} / {fmtPct(pctOf(career, 'tp'))} / {fmtPct(pctOf(career, 'ft'))} · {career.g} G</p>
                </div>
              </div>
              {best ? (
                <p className="mt-2 text-sm">
                  Closest: <strong>{best.season}</strong> {fmtPct(pctOf(best, 'fg'))} / {fmtPct(pctOf(best, 'tp'))} / {fmtPct(pctOf(best, 'ft'))}
                  <span className="block text-xs text-slate-300">{fmt1(best.shortfall)} pts short · {describe(pastShotsNeeded(best, mode))} past misses</span>
                </p>
              ) : (
                <p className="mt-2 text-xs text-slate-400">No season met today&apos;s volume minimums.</p>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card id="active" title="Active players" subtitle="Active = has played in 2026–27 (per the current-season data).">
        <h3 className="font-semibold">Active players who have done it</h3>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {data.activeMembers.map((r) => (
            <li key={keyOf(r)} className="rounded-xl border border-white/10 bg-white/5 p-3">
              <PlayerCell r={r} onOpen={openProfile} size={40} />
              <p className="mt-2 text-sm tabular-nums">{fmtPct(pctOf(r, 'fg'))} / {fmtPct(pctOf(r, 'tp'))} / {fmtPct(pctOf(r, 'ft'))}</p>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
          <h3 className="font-semibold">Active-player near-miss leaderboard</h3>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" className="size-5 accent-[var(--team-accent)]" checked={bestOnly} onChange={(e) => setBestOnly(e.target.checked)} />
            Closest season per player only
          </label>
        </div>
        <div className="mt-3">
          <LeaderTable rows={activeBest} onOpen={openProfile} mode={mode} caption="Active players' closest 50–40–90 misses" />
        </div>
      </Card>

      <Card
        id="race"
        title={`${file.season} 50–40–90 race`}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <span>Updated {fmtDate(file.updatedAt)} ·</span>
            <a className="underline" href={file.source.url} target="_blank" rel="noopener noreferrer">{file.source.label}</a>
            <Badge tone={file.coverage === 'full' ? 'good' : 'info'}>{file.coverage === 'full' ? 'Full league' : 'Seed list'}</Badge>
          </span>
        }
      >
        {file.coverage !== 'full' && file.coverageNote && <p className="mb-3 rounded-lg border border-sky-300/30 bg-sky-300/5 p-3 text-xs text-sky-100">{file.coverageNote}</p>}
        <label className="mb-3 flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-[var(--team-accent)]" checked={onPace} onChange={(e) => setOnPace(e.target.checked)} />On pace to qualify only ({data.race.filter((r) => r.qualified).length} players)</label>
        <LeaderTable rows={onPace ? data.race.filter((r) => r.qualified) : data.race} raceKey={onPace ? 'race504090' : undefined} onOpen={openProfile} inProgress initial={15} mode={mode} caption={`${file.season} season 50–40–90 race`} />
        <p className="mt-3 text-xs text-slate-400">In-progress numbers change nightly. Each row is as of its own date (hover the source on a profile). Percentages early in a season swing on small samples.</p>
      </Card>

      <Card id="other-races" title="Other shooting races" subtitle="Unofficial variations on 50–40–90 for the current season.">
        <VariantRaces />
      </Card>

      <Card id="profiles" title="Player profiles" subtitle="Every season we hold for the player, with the 50/40/90 lines.">
        <div className="grid gap-3 md:grid-cols-[minmax(0,16rem)_1fr]">
          <div>
            <label className="block text-sm font-semibold" htmlFor="profile-search">Find a player</label>
            <input id="profile-search" value={profileQuery} onChange={(e) => setProfileQuery(e.target.value)} placeholder="Type a name" className="mt-1 h-11 w-full rounded-lg border border-white/20 bg-slate-950 px-3 text-base" />
            <ul className="mt-2 max-h-72 overflow-y-auto rounded-lg border border-white/10" aria-label="Players">
              {filteredPlayers.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => openProfile(p.id)} aria-pressed={p.id === profileId} className={`flex min-h-11 w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-white/10 ${p.id === profileId ? 'bg-white/10 font-semibold' : ''}`}>
                    <PlayerHeadshot id={p.id} name={p.name} team={p.team} size={26} />
                    <span className="min-w-0 flex-1 truncate">{p.name}</span>
                    {p.active && <span className="text-[10px] uppercase text-emerald-300">Active</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {profile && (
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <PlayerHeadshot id={profile.id} name={profile.name} team={profileTeam} size={72} />
                <div className="min-w-0">
                  <h3 className="text-2xl font-bold">{profile.name}</h3>
                  <p className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
                    <TeamLogo team={profileTeam} size={20} />
                    {profile.statusNote}
                    {profile.statusSource && <a className="underline" href={profile.statusSource.url} target="_blank" rel="noopener noreferrer">{profile.statusSource.label}</a>}
                  </p>
                  <p className="mt-1 flex flex-wrap gap-1">
                    {profileRows.filter((r) => r.member && !r.inProgress && data.members.some((m) => keyOf(m) === keyOf(r))).map((r) => <Badge key={r.season} tone="good">50–40–90 · {r.season}</Badge>)}
                    {best && !best.member && <Badge tone="warn">Closest: {best.season} ({fmt1(best.shortfall)} pts short)</Badge>}
                  </p>
                </div>
              </div>
              <div className="mt-4"><ProfileChart rows={profileRows} colors={kindColors(profileTeam)} /></div>
              <div className="-mx-4 mt-4 overflow-x-auto px-4 md:mx-0 md:px-0">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <caption className="sr-only">{profile.name} season shooting totals</caption>
                  <thead className="text-xs uppercase tracking-wide text-slate-400">
                    <tr className="border-b border-white/10">
                      <th scope="col" className="py-2 pr-3">Season</th>
                      <th scope="col" className="py-2 pr-3">G</th>
                      {KINDS.map((k) => <th key={k} scope="col" className="py-2 pr-3">{KIND_LABEL[k]}</th>)}
                      <th scope="col" className="py-2 pr-3">PPG</th>
                      <th scope="col" className="py-2 pr-3">Qualified</th>
                      <th scope="col" className="py-2 text-right">Proximity*</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...profileRows].reverse().map((r) => (
                      <tr key={r.season} className={`border-b border-white/5 ${r.member ? 'bg-emerald-300/5' : ''}`}>
                        <td className="py-2 pr-3">
                          <span className="flex items-center gap-1.5"><TeamLogo team={r.team} size={16} />{r.season}</span>
                          <span className="text-[11px] text-slate-400">{r.team}{r.inProgress ? ' · in progress' : ''}</span>
                        </td>
                        <td className="py-2 pr-3 tabular-nums">{r.g}</td>
                        {KINDS.map((k) => <td key={k} className="py-2 pr-3"><ShortCell line={r} kind={k} /></td>)}
                        <td className="py-2 pr-3 tabular-nums">{fmt1(ppg(r))}</td>
                        <td className="py-2 pr-3">{r.qualified ? (r.inProgress ? 'On pace' : 'Yes') : <span className="text-amber-200">{r.inProgress ? 'Not on pace' : 'No'}</span>}</td>
                        <td className="py-2 text-right font-semibold tabular-nums">{r.proximity ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Source: <a className="underline" href={profileRows[0]?.source.url} target="_blank" rel="noopener noreferrer">Basketball-Reference</a>. Green rows meet 50/40/90.
              </p>
            </div>
          )}
        </div>
      </Card>

      <Card id="compare" title="Compare two seasons" subtitle="Any player-season in the database, including the current season.">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <label key={i} className="block text-sm font-semibold">
              Season {i + 1}
              <select value={i === 0 ? left : right} onChange={(e) => (i === 0 ? setLeft : setRight)(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-white/20 bg-slate-950 px-2 text-base font-normal">
                {pickerRows.map((r) => (
                  <option key={keyOf(r)} value={keyOf(r)}>
                    {r.name} — {r.season} {r.team}{r.member ? ' ★' : ''}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        {cmp[0] && cmp[1] && (
          <div className="mt-4 grid grid-cols-2 gap-2 md:gap-4">
            {cmp.map((r, i) => {
              const t = themeFor(r!.team)
              return (
                <div key={i} className="min-w-0 rounded-xl border border-white/10 bg-white/5 p-3 md:p-4" style={{ borderTop: `4px solid ${t.accent}` }}>
                  <PlayerCell r={r!} onOpen={openProfile} size={40} />
                  <div className="mt-3 space-y-3">
                    {KINDS.map((k) => <ShotBar key={k} line={r!} kind={k} color={kindColors(r!.team)[k]} />)}
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1 text-xs">
                    <dt className="text-slate-400">Games</dt><dd className="text-right tabular-nums">{r!.g}</dd>
                    <dt className="text-slate-400">PPG</dt><dd className="text-right tabular-nums">{fmt1(ppg(r!))}</dd>
                    <dt className="text-slate-400">Short by</dt><dd className="text-right tabular-nums">{r!.member ? '—' : `${fmt1(r!.shortfall)} pts`}</dd>
                    <dt className="text-slate-400">Proximity*</dt><dd className="text-right font-semibold tabular-nums">{r!.proximity ?? '—'}</dd>
                    <dt className="text-slate-400">Composite*</dt><dd className="text-right font-semibold tabular-nums">{r!.composite ?? '—'}</dd>
                    <dt className="text-slate-400">Qualified</dt><dd className="text-right">{r!.qualified ? (r!.inProgress ? 'On pace' : 'Yes') : 'No'}</dd>
                  </dl>
                </div>
              )
            })}
          </div>
        )}
        {cmp[0] && cmp[1] && (
          <div className="-mx-4 mt-4 overflow-x-auto px-4 md:mx-0 md:px-0">
            <table className="w-full min-w-[480px] text-sm">
              <caption className="sr-only">Percentage differences between the two seasons</caption>
              <thead className="text-xs uppercase text-slate-400">
                <tr className="border-b border-white/10"><th scope="col" className="py-2 text-left">Stat</th><th scope="col" className="py-2 text-right">{cmp[0].name.split(' ').pop()} {cmp[0].season.slice(2)}</th><th scope="col" className="py-2 text-right">{cmp[1].name.split(' ').pop()} {cmp[1].season.slice(2)}</th><th scope="col" className="py-2 text-right">Difference</th></tr>
              </thead>
              <tbody>
                {KINDS.map((k) => {
                  const a = pctOf(cmp[0]!, k)
                  const b = pctOf(cmp[1]!, k)
                  const d = a !== null && b !== null ? (a - b) * 100 : null
                  return (
                    <tr key={k} className="border-b border-white/5">
                      <th scope="row" className="py-2 text-left font-normal text-slate-300">{KIND_LABEL[k]}</th>
                      <td className="py-2 text-right tabular-nums">{fmtPct(a)}</td>
                      <td className="py-2 text-right tabular-nums">{fmtPct(b)}</td>
                      <td className={`py-2 text-right tabular-nums ${d !== null && d >= 0 ? 'text-emerald-300' : 'text-amber-200'}`}>{d === null ? '—' : `${d >= 0 ? '+' : ''}${d.toFixed(1)} pts`}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card id="formula" title="* Ranking formula (temporary)">
        <div className="rounded-xl border border-amber-300/40 bg-amber-300/10 p-4 text-sm text-amber-50">
          <p className="font-semibold">{RANKING_FORMULA.name} — a placeholder.</p>
          <p className="mt-1">
            Written by A Basketball Omnia so the leaderboards can work today. It is <strong>not</strong> the methodology from the{' '}
            <a className="underline" href={RANKING_FORMULA.referenceVideo} target="_blank" rel="noopener noreferrer">reference video</a>, which could not be accessed
            when this page was built. It will be replaced once that methodology is provided.
          </p>
        </div>
        <dl className="mt-4 grid gap-4 text-sm md:grid-cols-2">
          <div className="rounded-xl border border-white/10 p-4">
            <dt className="font-semibold">Proximity (0–100) — used for near misses and the race</dt>
            <dd className="mt-2 text-slate-300">
              <code className="block rounded bg-white/5 p-2 text-xs">shortfall = Σ max(0, line − published %) × 100{'\n'}proximity = max(0, 100 − {RANKING_FORMULA.weights.shortfallPenalty} × shortfall)</code>
              <span className="mt-2 block">A 50–40–90 season scores 100; each percentage point short anywhere costs {RANKING_FORMULA.weights.shortfallPenalty}. Ties: fewer makes short, then composite.</span>
            </dd>
          </div>
          <div className="rounded-xl border border-white/10 p-4">
            <dt className="font-semibold">Composite — used to order the club</dt>
            <dd className="mt-2 text-slate-300">
              <code className="block rounded bg-white/5 p-2 text-xs">composite = Σ (published % − line) × 100{'\n'}          + {RANKING_FORMULA.weights.volume} × points per game</code>
              <span className="mt-2 block">Rewards clearing the lines by more, plus scoring volume. Example: Curry 2015–16 = 0.4 + 5.4 + 0.8 + 0.25 × 30.1 = 14.1.</span>
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-slate-400">Defined in <code>lib/shooting/ranking.ts</code> (<code>{RANKING_FORMULA.id}</code>). Changing it there updates every leaderboard.</p>
      </Card>
    </div>
  )
}
