'use client'

import { useEffect, useMemo, useState } from 'react'
import { CinematicBanner } from '@/components/breakers/cinematic-banner'
import { MambaHeadshot } from '@/components/breakers/mamba-headshot'
import { PlayerHeadshot } from '@/components/media'
import { LEAGUE, LEAGUE_BY_ID, LEAGUE_SEASON, SCORED } from '@/lib/league/store'
import { ARTWORK, BREAKERS, pendingFacts, verifiedFacts, type BreakerPlayer, type Era } from '@/lib/artwork'
import { AWARD_VOTES } from '@/lib/awards/history'
import { AWARDS } from '@/lib/awards/types'
import { championSeasons } from '@/lib/champions'
import { franchiseAbbr } from '@/lib/media'
import { endYearOf, toNow } from '@/lib/cpi'
import { usd } from '@/lib/payroll'
import type { SeasonPoint } from '@/lib/breakers/data'
import { CURRENT_CAP_SEASON, capShare, toCurrentCapDollars } from '@/lib/salary-cap'
import { fmtPct, pctOf, ppg } from '@/lib/shooting/core'
import { historySeasons } from '@/lib/shooting/history'
import { applyTeamTheme, teamTheme } from '@/lib/teams'

const TIERS: { id: BreakerPlayer['tier']; label: string }[] = [
  { id: 'featured', label: 'Featured' },
  { id: 'legend', label: 'Legends' },
  { id: 'star', label: 'Stars' },
]

function EraDetails({ player, era, seasons }: { player: BreakerPlayer; era: Era | undefined; seasons: SeasonPoint[] }) {
  const shooting = useMemo(() => historySeasons(), [])
  if (!era) return <p className="text-sm text-slate-400">No era banners for {player.name} yet. His seasons are charted below.</p>
  if (!era.season) {
    return <p className="text-sm text-slate-300">{era.label}{era.jersey ? ` · jersey No. ${era.jersey}` : ''}. Season-level data for this era is not in the database yet.</p>
  }
  const row = shooting.find((r) => r.playerId === player.id && r.season === era.season)
  // Seasons outside the tracked shooters come from the archive.
  const past = row ? undefined : seasons.find((s) => s.season === era.season)
  const share = (m: number, a: number) => fmtPct(a > 0 ? m / a : null)
  const title = championSeasons.find((s) => s.season === era.season && s.players.some((p) => p.id === player.id))
  const rosterEntry = title?.players.find((p) => p.id === player.id)
  const awards = AWARD_VOTES.filter((v) => v.season === era.season).flatMap((v) => {
    const c = v.candidates.find((x) => x.id === player.id)
    return c ? [`${AWARDS.find((a) => a.id === v.award)?.name}: ${c.rank === '1' ? 'won' : `finished ${c.rank}`} (${c.points} pts, ${c.first} first-place)`] : []
  })
  const jersey = era.jersey ?? rosterEntry?.number
  const items: [string, string][] = [
    ['Season', `${era.season} · ${era.team}`],
    ['Jersey', jersey ? `No. ${jersey}` : 'Not in database'],
    ['Games', row ? String(row.g) : past ? String(past.g) : 'Not in database'],
    ['Points per game', row && ppg(row) !== null ? ppg(row)!.toFixed(1) : past?.pts != null ? past.pts.toFixed(1) : 'Not in database'],
    ['FG / 3P / FT', row ? `${fmtPct(pctOf(row, 'fg'))} / ${fmtPct(pctOf(row, 'tp'))} / ${fmtPct(pctOf(row, 'ft'))}` : past ? `${share(past.shooting[0], past.shooting[1])} / ${share(past.shooting[2], past.shooting[3])} / ${share(past.shooting[4], past.shooting[5])}` : 'Not in database'],
    ['Original Salary', rosterEntry?.salary != null ? usd.format(rosterEntry.salary) : 'Not in database'],
    ['Salary Now', rosterEntry?.salary != null && toNow(rosterEntry.salary, endYearOf(era.season)) !== null ? usd.format(toNow(rosterEntry.salary, endYearOf(era.season))!) : 'Not in database'],
    ['Cap share', rosterEntry?.salary != null && capShare(rosterEntry.salary, era.season) !== null ? `${(capShare(rosterEntry.salary, era.season)! * 100).toFixed(1)}% ≈ ${usd.format(toCurrentCapDollars(rosterEntry.salary, era.season)!)} in ${CURRENT_CAP_SEASON} cap $` : 'Not in database'],
    ['Contract', 'Not in database'],
    ['Awards voting', awards.length ? awards.join(' · ') : 'None loaded for this season'],
    ['Championship', title ? `${title.team} (${title.season})` : '—'],
  ]
  return (
    <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k} className="flex flex-col border-b border-white/5 pb-1">
          <dt className="text-xs text-slate-400">{k}</dt>
          <dd className={v === 'Not in database' ? 'text-slate-500' : 'font-medium'}>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/** This season's line for players who are still active, from the same store as every other page. */
function CurrentSeason({ id }: { id: string }) {
  const r = LEAGUE_BY_ID.get(id)
  if (!r) return null
  const rank = SCORED.filter((p) => p.q).sort((a, b) => b.best - a.best).findIndex((p) => p.id === id)
  const items: [string, string][] = [
    ['Team', franchiseAbbr(r.team) ?? r.team], ['Games', String(r.g)], ['Points', r.pts.toFixed(1)], ['Rebounds', r.trb.toFixed(1)], ['Assists', r.ast.toFixed(1)],
    ['FG / 3P / FT', `${fmtPct(r.fgT / r.fgaT || null)} / ${fmtPct(r.tpaT ? r.tpT / r.tpaT : null)} / ${fmtPct(r.ftaT ? r.ftT / r.ftaT : null)}`],
    ['Original Salary', r.salary === null ? 'Not listed' : usd.format(r.salary)], ['Salary Now', r.salary === null ? 'Not listed' : usd.format(r.salary)], ['ABO Best Player rank', rank < 0 ? 'Below the games or minutes minimum' : `No. ${rank + 1}`],
  ]
  return (
    <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-4">
      <h3 className="font-semibold">{LEAGUE_SEASON} season so far</h3>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">{items.map(([k, v]) => <div key={k}><dt className="text-xs text-slate-400">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}</dl>
      <p className="mt-3 text-xs text-slate-400">Through {LEAGUE.box.asOf}. Source: <a className="underline" href={LEAGUE.box.source.url} target="_blank" rel="noreferrer">{LEAGUE.box.source.label}</a>.{r.injury ? ` Injury report: ${{ O: 'out', D: 'day to day', S: 'out for season' }[r.injury.status]}.` : ''}</p>
    </section>
  )
}

function PlayerProfile({ player, seasons }: { player: BreakerPlayer; seasons: SeasonPoint[] }) {
  const [eraId, setEraId] = useState(player.eras[0]?.id)
  const [mamba, setMamba] = useState(false)
  useEffect(() => {
    setEraId(player.eras[0]?.id)
    setMamba(false)
  }, [player])
  const era = player.eras.find((e) => e.id === eraId)
  const team = era?.team ?? player.team

  useEffect(() => {
    applyTeamTheme(teamTheme(franchiseAbbr(team) ?? 'NYK'))
  }, [team])

  const facts = verifiedFacts(player)
  const pending = pendingFacts(player)
  const isKobe = player.id === 'bryanko01'

  return (
    <article aria-labelledby="breaker-name" className="space-y-4">
      <CinematicBanner player={player} era={era} priority />
      {player.eras.length > 0 && (
        <div role="tablist" aria-label="Career eras" className="flex flex-wrap gap-2">
          {player.eras.map((e) => (
            <button key={e.id} role="tab" type="button" aria-selected={e.id === eraId} onClick={() => setEraId(e.id)} className={`min-h-10 rounded-full border px-3 text-sm ${e.id === eraId ? 'border-[var(--team-accent)] bg-white/10' : 'border-white/20'}`}>
              {e.label}
            </button>
          ))}
        </div>
      )}
      <div className={`grid gap-4 ${player.eras.length ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]' : ''}`}>
        <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-4">
          <h2 id="breaker-name" className="text-2xl font-bold">{player.name}</h2>
          <p className="text-sm text-slate-400">{player.headline}{player.nickname ? ` · “${player.nickname}”` : ''}</p>
          {player.headlineNote && <p className="mt-1 text-xs text-amber-200">{player.headlineNote}</p>}
          {isKobe ? (
            <div className="mt-4">
              <MambaHeadshot id={player.id} name={player.name} team={team} active={mamba} />
              <button type="button" onClick={() => setMamba(true)} aria-pressed={mamba} className="mx-auto mt-3 block min-h-11 rounded-full border border-white/20 px-4 text-sm hover:border-[var(--team-accent)]">
                {mamba ? 'Mamba Mentality' : 'Show Kobe’s statistics'}
              </button>
            </div>
          ) : (
            <div className="mt-4 flex justify-center"><PlayerHeadshot id={player.id} name={player.name} team={team} size={120} /></div>
          )}
          {(!isKobe || mamba) && (
            <ul className="mt-4 space-y-2 text-sm">
              {facts.map((f) => (
                <li key={f.text}>
                  {f.text}
                  {f.source && <a className="ml-1 text-xs text-slate-400 underline" href={f.source.url} target="_blank" rel="noopener noreferrer">{f.source.label}</a>}
                  {f.note && <span className="block text-xs text-amber-200/80">{f.note}</span>}
                </li>
              ))}
              {facts.length === 0 && <li className="text-slate-400">No verified facts added for {player.name} yet.</li>}
            </ul>
          )}
          {pending.length > 0 && <p className="mt-3 text-xs text-slate-500">{pending.length} fact{pending.length === 1 ? '' : 's'} awaiting verification (not shown).</p>}
          {player.jerseys.length > 0 && <p className="mt-2 text-xs text-slate-400">Jersey numbers: {player.jerseys.map((j) => j.number).join(', ')}</p>}
        </section>
        {player.eras.length > 0 && <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-4">
          <h3 className="mb-3 font-semibold">{era ? era.label : 'Career eras'}</h3>
          <EraDetails player={player} era={era} seasons={seasons} />
        </section>}
      </div>
      <CurrentSeason id={player.id} />
    </article>
  )
}

export function AnalyticBreakers({ history = {}, stats = {} }: { history?: Record<string, React.ReactNode>; stats?: Record<string, SeasonPoint[]> }) {
  const [slug, setSlug] = useState(BREAKERS[0].slug)
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get('player')
    if (p && BREAKERS.some((b) => b.slug === p)) setSlug(p)
  }, [])
  const player = BREAKERS.find((p) => p.slug === slug)!
  const choose = (s: string) => {
    setSlug(s)
    const url = new URL(window.location.href)
    url.searchParams.set('player', s)
    window.history.replaceState(null, '', url.toString())
    document.getElementById('breaker-profile')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="flex flex-col gap-8">
      <div id="breaker-profile" className="scroll-mt-20"><PlayerProfile player={player} seasons={stats[player.slug] ?? []} />{history[player.slug]}</div>

      {TIERS.map((tier) => (
        <section key={tier.id} aria-labelledby={`tier-${tier.id}`}>
          <h2 id={`tier-${tier.id}`} className="mb-3 text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>{tier.label}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {BREAKERS.filter((b) => b.tier === tier.id).map((b) => {
              const t = teamTheme(franchiseAbbr(b.team) ?? 'NYK')
              return (
                <li key={b.slug}>
                  <button type="button" onClick={() => choose(b.slug)} aria-pressed={b.slug === slug} className={`flex h-full w-full flex-col items-center gap-2 rounded-xl border p-3 text-center transition ${b.slug === slug ? 'border-[var(--team-accent)]' : 'border-white/10 hover:border-white/30'}`} style={{ background: `linear-gradient(160deg, ${t.primary}55, #020617 70%)` }}>
                    <PlayerHeadshot id={b.id} name={b.name} team={b.team} size={64} />
                    <span className="text-sm font-semibold">{b.name}</span>
                    <span className="text-[11px] font-bold uppercase italic leading-tight text-white/80">{b.headline}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}

      <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-4 text-sm text-slate-300 md:p-6">
        <h2 className="text-lg font-semibold text-white">About the artwork</h2>
        <p className="mt-2">
          {ARTWORK.label} Every statistic or headline placed in a banner comes from the verified, sourced facts listed on each
          profile; unverified facts are kept out. Cinematic banners are generated with {ARTWORK.generation.provider} only after
          approval — until then each player gets a coded banner in team colours.
        </p>
      </section>
    </div>
  )
}
