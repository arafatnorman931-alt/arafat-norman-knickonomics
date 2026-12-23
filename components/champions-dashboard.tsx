'use client'

import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react'
import { staffPay } from '@/lib/finance'
import { seasonBusiness } from '@/lib/season-finance'
import { seasonResult, winPct } from '@/lib/season-results'
import { ratio } from '@/lib/data-labels'
import { FigureRow, LabelLegend } from '@/components/data-badge'
import { championSeasons } from '@/lib/champions'
import { CPI_MONTH, CPI_NOW, CPI_SOURCE_URL, CPI_UPDATED, cpiFor, toNow } from '@/lib/cpi'
import { NowLine, SalaryPair } from '@/components/salary/salary-now'
import { num, summarize, usd } from '@/lib/payroll'
import { applyTeamTheme, teamTheme } from '@/lib/teams'
import { PayrollTimeline, ThenVsNowBars } from '@/components/finance-charts'
import { StaffEarnings } from '@/components/staff-earnings'
import { InflationCalculator, SeasonCompare } from '@/components/inflation-tools'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { CURRENT_CAP, CURRENT_CAP_SEASON, SALARY_CAP_SOURCE, capFor, capShare, toCurrentCapDollars } from '@/lib/salary-cap'

const TOP_N = 10
type HistoricalContract = { name: string; team: string; signed: string; start: number; salaries: number[]; total: number; guaranteed: number; source: string }
const HISTORICAL_CONTRACTS: HistoricalContract[] = [
  { name: 'Nikola Jokic', team: 'Denver Nuggets', signed: 'July 8, 2018', start: 2018, salaries: [24605181,26573595,28542009,30510423,32478837], total: 147710049, guaranteed: 142710045, source: 'https://www.salaryswish.com/players/nikola-jokic' },
  { name: 'Klay Thompson', team: 'Golden State Warriors', signed: '2019', start: 2019, salaries: [32742000,35361360,37980720,40600080,43219440], total: 189903600, guaranteed: 189903600, source: 'https://boardroom.tv/klay-thompson-contract-salary-warriors/' },
  { name: 'Draymond Green', team: 'Golden State Warriors', signed: '2019 extension', start: 2020, salaries: [22246956,24026712,25806469,27586225], total: 99666362, guaranteed: 72080137, source: 'https://boardroom.tv/warriors-contracts-salary-cap-2022-2023/' },
  { name: 'Stephen Curry', team: 'Golden State Warriors', signed: 'July 6, 2017', start: 2017, salaries: [34682550,37457154,40231758,43006362,45780966], total: 201158790, guaranteed: 201158790, source: 'https://www.salaryswish.com/players/stephen-curry' },
]
function contractFor(name: string, endYear: number) {
  return HISTORICAL_CONTRACTS.find(c => c.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '') === name.normalize('NFD').replace(/[\u0300-\u036f]/g, '') && endYear > c.start && endYear <= c.start + c.salaries.length)
}

function Stat({ label, value, note, accent }: { label: string; value: string; note?: string; accent?: boolean }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <p className="text-sm text-slate-300">{label}</p>
      <p
        className="mt-1 break-words text-2xl font-bold tabular-nums md:text-3xl"
        style={accent ? { color: '#7dd3fc' } : undefined}
      >
        {value}
      </p>
      {note && <p className="mt-1 text-xs text-slate-400">{note}</p>}
    </div>
  )
}


const comparisonEntries = championSeasons.flatMap(s => s.players.map(p => ({ key: s.season + ':' + p.id, s, p })))
const money = (n: number | null | undefined) => n == null ? 'Not verified' : num.format(Math.round(n))
function PlayerComparison({ left, right, setLeft, setRight }: { left: string; right: string; setLeft: (v: string) => void; setRight: (v: string) => void }) {
  const [queries, setQueries] = useState(['', ''])
  const entries = [left, right].map(key => comparisonEntries.find(e => e.key === key))
  const adjusted = entries.map(e => e && e.p.salary !== null ? toNow(e.p.salary, e.s.endYear) : null)
  return <section id="compare-players" className="scroll-mt-4 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6">
    <h3 className="text-xl font-semibold">Compare Players — contracts &amp; salaries</h3>
    <p className="mt-2 text-sm text-slate-300">Choose any two player-season entries. All amounts are USD; 2026 figures use provisional CPI. Contract schedules are not necessarily actual earnings.</p>
    <div className="mt-4 grid grid-cols-2 gap-2 md:gap-5">
      {entries.map((entry, i) => {
        const setter = i === 0 ? setLeft : setRight
        const options = comparisonEntries.filter(e => e.key === entry?.key || (e.p.name + ' ' + e.s.team + ' ' + e.s.season).toLowerCase().includes(queries[i].toLowerCase()))
        const contract = entry ? contractFor(entry.p.name, entry.s.endYear) : undefined
        const history = entry ? comparisonEntries.filter(e => e.p.id === entry.p.id).sort((a,b) => a.s.endYear-b.s.endYear) : []
        const payroll = entry?.s.reportedPayroll?.amount ?? (entry?.s.payrollStatus === 'complete' ? entry.s.players.reduce((sum,p) => sum + (p.salary ?? 0),0) : null)
        return <div key={i} className="min-w-0 space-y-3 rounded-xl border border-white/10 p-2 md:p-4" style={{borderTop: '4px solid ' + (entry ? teamTheme(entry.s.abbr).accent : '#888')}}>
          <label className="block text-sm font-semibold">Player {i+1}<input className="mt-1 w-full rounded border border-white/20 bg-slate-950 p-2 text-sm" placeholder="Search name or team" value={queries[i]} onChange={e => setQueries(q => q.map((v,j) => i===j ? e.target.value : v))}/></label>
          <select aria-label={'Select player '+(i+1)} className="w-full rounded border border-white/20 bg-slate-950 p-2 text-sm" value={entry?.key ?? ''} onChange={e=>setter(e.target.value)}>
            <option value="">Select player</option>
            {options.map(e=><option key={e.key} value={e.key}>{e.p.name} — {e.s.season} {e.s.abbr}</option>)}
          </select>
          {entry && <>
            <h4 className="break-words text-lg font-bold">{entry.p.name}</h4><p className="text-xs text-slate-300">{entry.s.team} · {entry.s.season}</p>
            <dl className="space-y-3 text-sm">
              {[
                ['Original Salary', money(entry.p.salary)],
                ['Salary Now',money(adjusted[i])],
                ['Share of team payroll', payroll && entry.p.salary !== null ? (entry.p.salary/payroll*100).toFixed(2)+'%' : 'Not verified'],
                ['Contract signed',contract?.signed ?? 'Not verified'],
                ['Contract team',contract?.team ?? 'Not verified'],
                ['Total contract value',money(contract?.total)],
                ['Contract length',contract ? contract.salaries.length+' years' : 'Not verified'],
                ['Average annual value',contract ? money(contract.total/contract.salaries.length) : 'Not verified'],
                ['Reported guarantee',money(contract?.guaranteed)],
              ].map(([label,value])=><div key={label}><dt className="text-xs text-slate-400">{label}</dt><dd className="break-words font-semibold tabular-nums">{value}</dd></div>)}
            </dl>
            <a className="block text-xs underline" href={entry.s.salarySource.url} target="_blank" rel="noreferrer">Salary source</a>
            <h5 className="font-semibold">Original contract schedule</h5>
            {contract ? <><p className="text-xs text-slate-400">Scheduled amounts may include option years; not necessarily earned.</p>{contract.salaries.map((v,j)=><div key={j} className="flex flex-wrap justify-between gap-1 text-xs"><span>{contract.start+j}–{String(contract.start+j+1).slice(-2)}</span><span>{money(v)}</span></div>)}<a className="text-xs underline" href={contract.source} target="_blank" rel="noreferrer">Contract source</a></> : <p className="text-xs text-slate-400">Contract terms not yet available.</p>}
            <h5 className="font-semibold">Championship database salary history</h5>
            {history.map(e=><div key={e.key} className="text-xs"><a className="underline" href={e.s.salarySource.url} target="_blank" rel="noreferrer">{e.s.season} {e.s.abbr}</a><div>{money(e.p.salary)}</div>{e.p.salary !== null && <NowLine amount={e.p.salary} year={e.s.endYear} />}</div>)}
            <p className="text-xs text-slate-400">Not a complete career earnings record.</p>
          </>}
        </div>
      })}
    </div>
    {adjusted[0] != null && adjusted[1] != null && <div className="mt-4 rounded-lg bg-white/5 p-3 text-sm">
      <p className="font-semibold">Difference in Salary Now: {money(Math.abs(adjusted[0]-adjusted[1]))}</p>
      {adjusted.map((v,i)=><div key={i} className="mt-2"><p className="text-xs">{entries[i]?.p.name}: {money(v)}</p><div className="h-2 rounded bg-white/10"><div className="h-2 rounded" style={{width: ((v ?? 0)/Math.max(1,adjusted[0] ?? 0,adjusted[1] ?? 0)*100)+'%',backgroundColor:entries[i] ? teamTheme(entries[i]!.s.abbr).accent : '#888'}}/></div></div>)}
      {adjusted[1] > 0 && <p className="mt-2 text-xs">Player 1 vs player 2: {((adjusted[0]/adjusted[1]-1)*100).toFixed(1)}%</p>}
    </div>}
  </section>
}

export function ChampionsDashboard() {
  const [left, setLeft] = useState(comparisonEntries[0]?.key ?? '')
  const [right, setRight] = useState(comparisonEntries[1]?.key ?? '')
  const [nextSide, setNextSide] = useState(0)
  const [seasonKey, setSeasonKey] = useState(championSeasons[0].season)
  const [showAllPlayers, setShowAllPlayers] = useState(false)

  // Deep links from search: /?season=2021–22
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('season')
    if (wanted && championSeasons.some((s) => s.season === wanted)) setSeasonKey(wanted)
  }, [])

  const index = Math.max(0, championSeasons.findIndex((s) => s.season === seasonKey))
  const champion = championSeasons[index]
  const theme = teamTheme(champion.abbr)
  const summary = summarize(champion)

  // Re-theme the whole page (background gradient, nav, focus rings) for the selected champion.
  useEffect(() => {
    applyTeamTheme(theme)
    // Keep the URL shareable without adding history entries.
    const url = new URL(window.location.href)
    url.searchParams.set('season', champion.season)
    window.history.replaceState(null, '', url.toString())
  }, [theme.primary, theme.secondary, theme.accent, theme.muted, champion.season]) // eslint-disable-line react-hooks/exhaustive-deps

  const result = seasonResult(champion.season)
  const business = seasonBusiness(champion)

  const style = {
    '--team-primary': theme.primary,
    '--team-secondary': theme.secondary,
    '--team-accent': theme.accent,
    '--team-muted': theme.muted,
  } as CSSProperties

  const players = useMemo(
    () =>
      [...champion.players].sort((a, b) => {
        if (a.onRoster !== b.onRoster) return a.onRoster ? -1 : 1
        return (b.salary ?? -1) - (a.salary ?? -1)
      }),
    [champion],
  )
  const verified = players.filter((p) => p.salary !== null)
  const topSalary = Math.max(0, ...verified.map((p) => p.salary ?? 0))
  const chartPlayers = (showAllPlayers ? verified : verified.slice(0, TOP_N)).map((p) => ({
    label: p.name,
    then: p.salary as number,
    adjusted: (p.salary as number) * summary.factor,
  }))

  const timeline = useMemo(
    () =>
      [...championSeasons].reverse().map((s) => {
        const sum = summarize(s)
        return {
          key: s.season,
          label: `${s.season.slice(2)} ${s.abbr}`,
          then: sum.payroll,
          adjusted: sum.payrollNow,
          flagged: !sum.isFullTotal,
        }
      }),
    [],
  )

  const go = (delta: number) => {
    const next = championSeasons[index + delta]
    if (next) setSeasonKey(next.season)
  }
  const baseCpi = cpiFor(champion.endYear)

  return (
    <div className="flex flex-col gap-7" style={style}>
      <a href="#compare-players" className="self-start rounded-xl border border-white/20 px-4 py-2 font-semibold">Compare Players</a>
      {/* Season selector */}
      <div className="flex flex-col gap-2">
        <label htmlFor="season-select" className="text-sm font-semibold">
          Championship season <span className="font-normal text-slate-300">({championSeasons.length} seasons, 1996–97 to 2025–26)</span>
        </label>
        <div className="flex w-full max-w-xl items-center gap-2">
          <button
            type="button"
            onClick={() => go(1)}
            disabled={index === championSeasons.length - 1}
            aria-label="Previous (older) championship season"
            className="grid size-12 shrink-0 place-items-center rounded-xl border border-white/20 bg-slate-950 text-white transition hover:border-[var(--team-accent)] disabled:opacity-40"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <div className="relative min-w-0 flex-1">
            <select
              id="season-select"
              value={seasonKey}
              onChange={(e) => setSeasonKey(e.target.value)}
              className="h-12 w-full appearance-none rounded-xl border border-white/20 bg-slate-950 px-4 pr-10 text-base text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--team-accent)]"
            >
              {championSeasons.map((s) => (
                <option key={s.season} value={s.season}>
                  {s.season} — {s.team}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-4 size-4" />
          </div>
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={index === 0}
            aria-label="Next (newer) championship season"
            className="grid size-12 shrink-0 place-items-center rounded-xl border border-white/20 bg-slate-950 text-white transition hover:border-[var(--team-accent)] disabled:opacity-40"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Champion summary */}
      <section aria-live="polite" className="overflow-hidden rounded-2xl border border-white/15 bg-slate-950/80 shadow-xl">
        <div
          className="h-2 transition-colors duration-500"
          style={{ background: `linear-gradient(90deg, ${theme.primary}, ${theme.secondary})` }}
        />
        <div className="p-5 md:p-7">
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: theme.accent }}>
            {champion.season} NBA champion
          </p>
          <h2 className="mt-2 flex items-center gap-3 text-2xl font-bold md:text-4xl">
            <TeamLogo team={champion.abbr} size={52} />
            <span>{champion.team}</span>
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Head coach {champion.coach} · Lead executive {champion.executive} · {champion.arena}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              label="Original Team Salary"
              value={usd.format(summary.payroll)}
              note={summary.payrollLabel}
            />
            <Stat label="Team Salary Now" value={usd.format(summary.payrollNow)} note={`In today’s dollars (CPI-U, ${CPI_MONTH})`} accent />
            <Stat
              label="Inflation multiplier"
              value={`×${summary.factor.toFixed(2)}`}
              note={`CPI-U ${baseCpi?.toFixed(1)} (${champion.endYear}) → ${CPI_NOW.toFixed(1)} (${CPI_MONTH})`}
            />
            <Stat
              label="Home attendance"
              value={champion.attendance !== null ? num.format(champion.attendance) : 'Not available'}
              note={
                champion.attendance !== null
                  ? `${champion.attendanceRank} in NBA${champion.attendanceNote ? ` · ${champion.attendanceNote}` : ''}`
                  : 'Could not be verified for this season'
              }
            />
          </div>

          {result && (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Stat
                label="Regular-season record"
                value={`${result.wins}-${result.losses}`}
                note={`${(winPct(result) * 100).toFixed(1)}% win rate${result.note ? ` · ${result.note}` : ''}`}
              />
              <Stat
                label="Playoff record"
                value={`${result.playoffWins}-${result.playoffLosses}`}
                note={`Finals: beat ${result.finalsOpponent} ${result.finalsScore}`}
              />
              <Stat
                label="Payroll per regular-season win"
                value={usd.format(summary.payrollNow / result.wins)}
                note={`Today’s dollars · Estimated${summary.isFullTotal ? '' : ' from a partial payroll'}`}
              />
            </div>
          )}

          {capFor(champion.season) !== null && (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Stat label={`${champion.season} salary cap`} value={usd.format(capFor(champion.season)!)} note={`Source: ${SALARY_CAP_SOURCE.label}`} />
              <Stat
                label="Payroll as % of salary cap"
                value={`${((capShare(summary.payroll, champion.season) ?? 0) * 100).toFixed(1)}%`}
                note={summary.isFullTotal ? 'Estimated · payroll ÷ cap' : 'Estimated · partial payroll, so understated'}
              />
              <Stat
                label={`Payroll in ${CURRENT_CAP_SEASON} cap dollars`}
                value={usd.format(toCurrentCapDollars(summary.payroll, champion.season) ?? 0)}
                note={`Same cap share × ${usd.format(CURRENT_CAP)} (${CURRENT_CAP_SEASON} cap) · Estimated`}
                accent
              />
            </div>
          )}

          <p className="mt-4 text-sm text-slate-300">
            {summary.playerCount} players listed · {summary.verifiedCount} salaries verified · {summary.missingCount} not
            verified{summary.twoWayCount > 0 && ` · ${summary.twoWayCount} two-way (excluded from payroll)`}
          </p>
          {!summary.isFullTotal && (
            <p className="mt-2 rounded-lg border border-amber-300/30 bg-amber-300/10 p-3 text-sm text-amber-100">
              Partial payroll: {summary.missingCount} player salaries could not be verified and are excluded. The total
              above is lower than the team&apos;s real payroll. Missing salaries are never estimated.
            </p>
          )}
          {summary.isFullTotal && champion.reportedPayroll && summary.itemized !== summary.payroll && (
            <p className="mt-2 text-sm text-slate-300">
              Team total from {champion.reportedPayroll.label}. Itemized verified salaries below sum to{' '}
              {usd.format(summary.itemized)}.
            </p>
          )}
          {champion.endYear === 2026 && (
            <p className="mt-2 text-xs text-slate-400">
              This season ended in 2026, so its original and current values are almost the same.
            </p>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-5 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-xl font-semibold" style={{ color: theme.accent }}>Championship-season business figures</h3>
            <p className="mt-1 text-sm text-slate-300">
              Original-season dollars. Missing figures are labelled, never shown as zero.
            </p>
          </div>
          <a href={`/finances?team=${champion.abbr}`} className="rounded-full border border-white/20 px-4 py-2 text-sm hover:border-[var(--team-accent)]">
            Full {champion.abbr} franchise finances →
          </a>
        </div>
        <div className="mt-3"><LabelLegend /></div>
        <dl className="mt-3 divide-y divide-white/10">
          <FigureRow name="Team revenue" figure={business.revenue} />
          <FigureRow name="Operating income (EBITDA)" figure={business.operatingIncome} />
          <FigureRow
            name="Operating margin"
            figure={(() => {
              const m = ratio(business.operatingIncome.value, business.revenue.value)
              return m === null
                ? { value: null, label: 'Data unavailable' as const, note: 'Needs both revenue and operating income' }
                : { value: m, label: 'Estimated' as const, method: 'Operating income ÷ revenue' }
            })()}
            format="pct"
          />
          <FigureRow
            name="Player payroll ÷ revenue"
            figure={(() => {
              const m = ratio(summary.payroll, business.revenue.value)
              return m === null
                ? { value: null, label: 'Data unavailable' as const, note: 'Needs season revenue' }
                : { value: m, label: 'Estimated' as const, method: `Player payroll ÷ revenue${summary.isFullTotal ? '' : ' (partial payroll, so understated)'}` }
            })()}
            format="pct"
          />
          <FigureRow name="Luxury tax (reported bill / expense)" figure={business.luxuryTax} />
          <FigureRow name="Franchise value" figure={business.franchiseValue} />
          {business.extras.map((x) => (
            <FigureRow key={x.label} name={x.label} figure={x.figure} />
          ))}
          <FigureRow
            name="Regular-season home attendance"
            figure={
              champion.attendance === null
                ? { value: null, label: 'Data unavailable', note: 'Not verified for this season' }
                : { value: champion.attendance, label: 'Reported', period: `${champion.season} regular season`, note: `${champion.attendanceRank} in NBA`, source: { label: 'Basketball-Reference', url: champion.rosterSourceUrl } }
            }
            format="number"
          />
        </dl>
        <p className="mt-4 text-xs text-slate-400">
          Forbes revenue is net of revenue sharing; operating income is Forbes&apos; EBITDA estimate. Franchise value is a
          market estimate, not balance-sheet equity. Interest, taxes, depreciation and net income are not published for
          NBA teams, so net income is not shown.
        </p>
      </section>

      {/* Player salary chart */}
      <section aria-labelledby="player-chart-h" className="rounded-2xl border border-white/15 bg-slate-950/80 p-5 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 id="player-chart-h" className="text-xl font-semibold">
              Player salaries: original and now
            </h3>
            <p className="mt-1 text-sm text-slate-300">Verified salaries only, highest paid first.</p>
          </div>
          {verified.length > TOP_N && (
            <button
              type="button"
              onClick={() => setShowAllPlayers((v) => !v)}
              className="min-h-10 rounded-full border border-white/20 px-4 text-sm transition hover:border-[var(--team-accent)]"
            >
              {showAllPlayers ? `Show top ${TOP_N}` : `Show all ${verified.length}`}
            </button>
          )}
        </div>
        <div className="mt-4">
          {chartPlayers.length > 0 ? (
            <ThenVsNowBars
              data={chartPlayers}
              thenColor={theme.muted}
              nowColor={theme.accent}
              thenLabel="Original Salary"
              nowLabel="Salary Now"
              ariaLabel={`Bar chart of ${champion.team} player salaries in ${champion.season} and in today’s dollars`}
            />
          ) : (
            <p className="text-sm text-slate-300">No verified player salaries for this season.</p>
          )}
        </div>
      </section>

      {/* Roster list */}
      <section id="roster" className="scroll-mt-20 overflow-hidden rounded-2xl border border-white/15 bg-slate-950/80">
        <div className="border-b border-white/10 p-5 md:p-6">
          <h3 className="text-xl font-semibold">Championship roster &amp; salaries</h3>
          <p className="mt-1 text-sm text-slate-300">
            Original-season salary, Salary Now (its worth in today’s dollars, by CPI-U), and its share of that season&apos;s salary cap restated
            at the {CURRENT_CAP_SEASON} cap. Photos: NBA.com (initials shown when no verified photo is available).
          </p>
        </div>
        <ul className="divide-y divide-white/10">
          {players.map((p) => (
            <li key={`${p.id}-${p.onRoster}`} className="p-4 md:px-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                <PlayerHeadshot id={p.id} name={p.name} team={champion.abbr} size={44} className="mt-0.5" />
                <div className="min-w-0">
                  <details key={champion.season + ':' + p.id} className="group">
                    <summary className="cursor-pointer font-medium underline decoration-dotted underline-offset-4">{p.name} <span className="text-xs text-slate-400">· Contract</span></summary>
                    {(() => {
                      const contract = contractFor(p.name, champion.endYear)
                      return <div className="mt-3 space-y-2 rounded-lg border border-white/10 p-3 text-sm">
                        {contract ? <>
                          <p>{contract.team} · Signed {contract.signed}</p>
                          <p className="font-semibold">{contract.salaries.length} years · {usd.format(contract.total)}</p>
                          <p>{contract.name === "Draymond Green" ? "Final season was a player option; scheduled amount was not necessarily earned." : "Guaranteed: " + usd.format(contract.guaranteed)}</p>
                          <p className="text-xs text-slate-400">Scheduled base salary, not after-tax earnings. Original contract value may include incentives beyond base salary.</p>
                          {contract.salaries.map((salary, i) => {
                            const year = contract.start + i
                            const selected = year + 1 === champion.endYear
                            return <div key={year} className={selected ? 'rounded bg-white/10 p-2 font-semibold' : 'p-2 text-slate-300'}>{year}–{String(year + 1).slice(-2)}: {usd.format(salary)}{selected ? ' · Selected championship season' : ''}<NowLine amount={salary} year={year + 1} /></div>
                          })}
                          <a href={contract.source} target="_blank" rel="noopener noreferrer" className="underline">Full reported contract details</a>
                        </> : <>
                          <p>Selected season: {champion.season} · {p.salary === null ? 'Salary unavailable' : usd.format(p.salary)}</p>
                          <p className="text-slate-400">Original contract terms are not available in this database. The salary history below is reported by championship season, not inferred contract terms.</p><a className="block underline" target="_blank" rel="noopener noreferrer" href={"https://www.google.com/search?q=" + encodeURIComponent(p.name + " " + champion.season + " NBA contract salary signing history Spotrac SalarySwish RealGM")}>Find historical contract records</a>
                          <div className="space-y-1">{championSeasons.flatMap(s => s.players.filter(q => q.name === p.name && q.salary !== null).map(q => ({ season: s.season, year: s.endYear, team: s.team, salary: q.salary! }))).map(row => <div key={row.season} className="flex justify-between gap-2"><span>{row.season} · {row.team}</span><span className="text-right">{usd.format(row.salary)}<NowLine amount={row.salary} year={row.year} /></span></div>)}</div><a className="block underline" href="https://courtsketch.com/transaction_search" target="_blank" rel="noopener noreferrer">Historical transactions (since 2014)</a><a href={champion.salarySource.url} target="_blank" rel="noopener noreferrer" className="underline">Season salary source</a>
                        </>}
                      </div>
                    })()}
                  </details><button type="button" className="mt-1 block text-xs underline" onClick={() => { const key = champion.season + ':' + p.id; if (nextSide === 0) setLeft(key); else setRight(key); setNextSide(1-nextSide); document.getElementById('compare-players')?.scrollIntoView({behavior:'smooth'}); }}>Compare as player {nextSide+1}</button>
                  <p className="text-xs text-slate-400">
                    {p.onRoster
                      ? [p.position, p.number && `#${p.number}`].filter(Boolean).join(' · ')
                      : 'On payroll only (waived, traded or retired; not on season roster)'}
                  </p>
                </div>
                </div>
                <div className="text-right">
                  {p.salary === null ? (
                    <>
                      <p className="text-sm italic text-slate-300">Salary not verified</p>
                      {p.salaryNote && <p className="max-w-[16rem] text-[11px] text-slate-400 sm:ml-auto">{p.salaryNote}</p>}
                    </>
                  ) : (
                    <>
                      <p className="font-semibold tabular-nums">
                        <span className="text-xs font-normal text-slate-400">Original Salary</span> {usd.format(p.salary)}
                      </p>
                      <p className="text-sm tabular-nums text-slate-300">
                        <span className="text-xs font-normal text-sky-200">Salary Now</span> {usd.format(p.salary * summary.factor)}
                      </p>
                      {capShare(p.salary, champion.season) !== null && (
                        <p className="text-xs tabular-nums text-slate-400" title="Share of that season's salary cap, applied to the 2026–27 cap (Estimated)">
                          {((capShare(p.salary, champion.season) ?? 0) * 100).toFixed(1)}% of cap ≈ {usd.format(toCurrentCapDollars(p.salary, champion.season) ?? 0)} in {CURRENT_CAP_SEASON} cap $
                        </p>
                      )}
                      <p className="text-xs tabular-nums text-slate-400">
                        {p.twoWay
                          ? 'Two-way: not in team payroll'
                          : summary.payroll > 0
                            ? `${((p.salary / summary.payroll) * 100).toFixed(1)}% of payroll${summary.isFullTotal ? '' : ' (partial base)'}`
                            : ''}
                      </p>
                      {(p.salaryNote || p.salarySource) && (
                        <p className="max-w-[16rem] text-[11px] text-slate-400 sm:ml-auto">
                          {p.salaryNote}
                          {p.salarySource && (
                            <>
                              {p.salaryNote ? ' · ' : ''}
                              <a href={p.salarySource.url} target="_blank" rel="noopener noreferrer" className="underline">
                                Source
                              </a>
                            </>
                          )}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>
              {p.salary !== null && topSalary > 0 && (
                <div aria-hidden="true" className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${(p.salary / topSalary) * 100}%`, backgroundColor: theme.accent }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
        <div className="space-y-2 border-t border-white/10 p-5 text-xs text-slate-300 md:px-6">
          <p>
            Roster &amp; attendance:{' '}
            <a href={champion.rosterSourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline underline-offset-4">
              Basketball-Reference <ExternalLink aria-hidden="true" className="size-3" />
            </a>
            {' · '}Salaries:{' '}
            <a href={champion.salarySource.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline underline-offset-4">
              {champion.salarySource.label} <ExternalLink aria-hidden="true" className="size-3" />
            </a>
          </p>
          <p>
            Roster salary sums can differ from official payroll accounting because of trades, partial seasons,
            10-day contracts and cap adjustments.
          </p>
        </div>
      </section>

      <PlayerComparison left={left} right={right} setLeft={setLeft} setRight={setRight} />
      <StaffEarnings season={champion} theme={theme} />

      <div id="inflation-tools" className="grid scroll-mt-20 gap-7 xl:grid-cols-2">
        <InflationCalculator selectedSeason={champion.season} />
        <SeasonCompare selectedSeason={champion.season} />
      </div>

      {/* All seasons */}
      <section aria-labelledby="timeline-h" className="rounded-2xl border border-white/15 bg-slate-950/80 p-5 md:p-6">
        <h3 id="timeline-h" className="text-xl font-semibold">
          30 champions: payroll then and now
        </h3>
        <p className="mt-1 text-sm text-slate-300">
          Tap a bar to load that season. Faded bars are partial payrolls (some salaries unverified), so they are
          lower than the real totals. Scroll sideways on small screens.
        </p>
        <div className="mt-4">
          <PayrollTimeline
            data={timeline}
            thenColor={theme.muted}
            nowColor={theme.accent}
            ariaLabel="Bar chart of every championship payroll from 1996–97 to 2025–26 in original and today’s dollars"
            selectedKey={champion.season}
            onSelect={setSeasonKey}
          />
        </div>
      </section>

      {/* Methodology */}
      <section aria-labelledby="method-h" className="rounded-2xl border border-white/15 bg-slate-950/80 p-5 text-sm text-slate-300 md:p-6">
        <h3 id="method-h" className="text-xl font-semibold text-white">
          Inflation-adjusted ≠ today&apos;s salary cap
        </h3>
        <p className="mt-2">
          Team Salary Now answers one question: how much everyday purchasing power that money
          represents today. It is <strong className="text-white">not</strong> what the same roster would cost under the
          2026 salary cap. NBA salaries have grown much faster than consumer prices, because league revenue and TV deals
          grew far faster than inflation, so a modern payroll for those players would be far higher than the
          inflation-adjusted figure.
        </p>
        <h4 className="mt-5 font-semibold text-white">How figures are labelled</h4>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><strong className="text-white">Original amount</strong>: the salary or payroll as reported for that season.</li>
          <li><strong className="text-white">Salary Now</strong>: original × (latest CPI-U ÷ CPI-U for the year the season ended).</li>
          <li><strong className="text-white">Reported / Estimated / Benchmark / Assumption / Data unavailable</strong>: every business figure carries one of these labels. See the <a className="underline" href="/methodology#labels">methodology page</a>.</li>
          <li><strong className="text-white">Not verified / not disclosed</strong>: no reliable figure was found. Nothing is guessed.</li>
        </ul>
        <h4 className="mt-5 font-semibold text-white">Sources</h4>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            Inflation: U.S. Bureau of Labor Statistics CPI-U. Each season uses the average for the year it ended; today’s dollars use the
            {CPI_MONTH} index ({CPI_NOW.toFixed(3)}, updated {CPI_UPDATED}).{' '}
            <a className="underline" href={CPI_SOURCE_URL} target="_blank" rel="noopener noreferrer">bls.gov/cpi</a>
          </li>
          <li>Champions, rosters, coaches, executives &amp; attendance: Basketball-Reference team pages.</li>
          <li>Player salaries: HoopsHype team and player salary pages, Spotrac team financials, and Basketball-Reference salary tables.</li>
          <li>Staff pay &amp; revenue: contract reports from AP, ESPN, CBS News and SNY, and Forbes revenue estimates, linked next to each figure.</li>
        </ul>
      </section>
    </div>
  )
}

