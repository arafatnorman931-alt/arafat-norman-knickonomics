'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import { TeamPayrollPanel, type PayrollProps } from '@/components/contracts/team-payroll'
import attendanceJson from '@/data/history/attendance.json'
import { AttendanceHistory } from '@/components/attendance-history'
import { TAX_BILLS_2025_26, TAX_BILLS_SOURCE } from '@/lib/luxury-tax'
import { PAYROLL_2025_26, PAYROLL_2025_26_SOURCE } from '@/lib/payroll-2025-26'
import { ATTENDANCE, ATTENDANCE_FULL_SOURCE, ATTENDANCE_NOW_SOURCE, ATTENDANCE_THROUGH } from '@/lib/attendance'
import { championSeasons } from '@/lib/champions'
import { toNow } from '@/lib/cpi'
import { CpiNote, SalaryPair } from '@/components/salary/salary-now'
import type { TeamPast } from '@/lib/salary/past'
import { cagr, ratio, type Figure, unavailable, undisclosed } from '@/lib/data-labels'
import { FORBES_LISTS, FORBES_SEASONS, FRANCHISES, franchise, leagueStats, type ForbesSeason } from '@/lib/franchises'
import { summarize, usd, usdCompact } from '@/lib/payroll'
import { forbesFigures } from '@/lib/season-finance'
import { NATIONAL_MEDIA_PER_TEAM } from '@/lib/simulator'
import { applyTeamTheme, teamTheme } from '@/lib/teams'
import { DataBadge, FigureRow, LabelLegend, Panel, SourceLink, formatAccounting, formatValue } from '@/components/data-badge'

const LATEST: ForbesSeason = '2025–26'
const PRIOR: ForbesSeason = '2024–25'

const tooltipStyle = {
  backgroundColor: 'rgba(2, 6, 23, 0.95)',
  border: '1px solid rgba(255,255,255,0.15)',
  borderRadius: 12,
  color: '#f8fafc',
  fontSize: 13,
}

const titlesByTeam = championSeasons.reduce<Record<string, number>>((acc, s) => {
  acc[s.abbr] = (acc[s.abbr] ?? 0) + 1
  return acc
}, {})

/** Pearson correlation coefficient. */
function pearson(xs: number[], ys: number[]): number | null {
  const n = xs.length
  if (n < 3) return null
  const mx = xs.reduce((a, b) => a + b, 0) / n
  const my = ys.reduce((a, b) => a + b, 0) / n
  let num = 0
  let dx = 0
  let dy = 0
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my)
    dx += (xs[i] - mx) ** 2
    dy += (ys[i] - my) ** 2
  }
  return dx && dy ? num / Math.sqrt(dx * dy) : null
}

const BENCHMARK_SOURCES = {
  media: { label: 'Forbes 2025 list (NBA media deal: 11 years, $76B)', url: FORBES_LISTS['2024–25'].source.url },
  sponsorship: { label: 'Statista — NBA team sponsorship revenue', url: 'https://statista.com/statistics/380270/nba-sponsorship-revenue' },
  localMedia: { label: 'Forbes Brasil — NBA team values 2026', url: 'https://forbes.com.br/forbes-life/forbes-sport/2026/10/warriors-knicks-e-lakers-os-times-mais-valiosos-da-nba-em-2026/' },
}

export function FinancesDashboard({ payroll, history }: { payroll: PayrollProps; history: TeamPast[] }) {
  const [abbr, setAbbr] = useState('NYK')

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('team')?.toUpperCase()
    if (wanted && franchise(wanted)) setAbbr(wanted)
  }, [])

  const team = franchise(abbr) ?? FRANCHISES[0]
  const theme = teamTheme(team.abbr)
  const attendance = ATTENDANCE[team.abbr]
  const full = (attendanceJson.teams as unknown as Record<string, Record<string, [number, number, number]>>)[team.abbr]?.['2026']

  useEffect(() => {
    applyTeamTheme(theme)
    const url = new URL(window.location.href)
    url.searchParams.set('team', team.abbr)
    window.history.replaceState(null, '', url.toString())
  }, [team.abbr]) // eslint-disable-line react-hooks/exhaustive-deps

  const latest = forbesFigures(team.abbr, LATEST)
  const prior = forbesFigures(team.abbr, PRIOR)
  const league = leagueStats(LATEST)

  // Championship seasons for this franchise that overlap the Forbes seasons give a real payroll figure.
  const payrollFor = (season: ForbesSeason): Figure => {
    const champ = championSeasons.find((s) => s.abbr === team.abbr && s.season === season)
    if (!champ && season === LATEST) return { value: PAYROLL_2025_26[team.abbr], label: 'Reported', period: `${season} season`, note: 'As tracked on March 6, 2026', source: PAYROLL_2025_26_SOURCE }
    if (!champ) { const r = history.find((x) => x.abbr === team.abbr && x.season === season); return r ? { value: r.payroll, label: 'Reported', period: `${season} season`, source: r.source } : unavailable('No payroll on file for this season.', `${season} season`) }
    const sum = summarize(champ)
    return {
      value: sum.payroll,
      label: sum.isFullTotal ? 'Reported' : 'Estimated',
      period: `${season} season`,
      note: sum.payrollLabel,
      source: champ.salarySource,
    }
  }

  const statement = FORBES_SEASONS.map((season) => {
    const ff = forbesFigures(team.abbr, season)
    const rev = ff?.revenue.value ?? null
    const oi = ff?.operatingIncome.value ?? null
    const opex = rev !== null && oi !== null ? rev - oi : null
    const payroll = payrollFor(season)
    return { season, ff, rev, oi, opex, payroll }
  })

  const revenueGrowth = ratio(
    latest && prior ? (latest.revenue.value as number) - (prior.revenue.value as number) : null,
    prior?.revenue.value,
  )

  const leagueBars = useMemo(
    () =>
      [...FRANCHISES]
        .sort((a, b) => (b.forbes[LATEST]?.revenue ?? 0) - (a.forbes[LATEST]?.revenue ?? 0))
        .map((t) => ({
          abbr: t.abbr,
          revenue: t.forbes[LATEST]?.revenue ?? 0,
          operatingIncome: t.forbes[LATEST]?.operatingIncome ?? 0,
        })),
    [],
  )

  const scatter = useMemo(
    () =>
      FRANCHISES.filter((t) => t.forbes[LATEST]).map((t) => ({
        abbr: t.abbr,
        name: t.name,
        revenue: t.forbes[LATEST]!.revenue / 1e6,
        value: t.forbes[LATEST]!.value / 1e9,
        titles: titlesByTeam[t.abbr] ?? 0,
      })),
    [],
  )
  const rValueRevenue = pearson(scatter.map((d) => d.revenue), scatter.map((d) => d.value))
  const rTitlesValue = pearson(scatter.map((d) => d.titles), scatter.map((d) => d.value))

  const latestValue = team.forbes[LATEST]?.value ?? null

  const teamChampionships = championSeasons.filter((s) => s.abbr === team.abbr)

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <label htmlFor="team-select" className="text-sm font-semibold">
          Franchise <span className="font-normal text-slate-300">(all 30 NBA teams)</span>
        </label>
        <select
          id="team-select"
          value={team.abbr}
          onChange={(e) => setAbbr(e.target.value)}
          className="h-12 w-full max-w-xl rounded-xl border border-white/20 bg-slate-950 px-4 text-base text-white focus-visible:outline-2 focus-visible:outline-[var(--team-accent)]"
        >
          {[...FRANCHISES].sort((a, b) => a.name.localeCompare(b.name)).map((t) => (
            <option key={t.abbr} value={t.abbr}>
              {t.name}
              {titlesByTeam[t.abbr] ? ` — ${titlesByTeam[t.abbr]} title${titlesByTeam[t.abbr] > 1 ? 's' : ''} since 1997` : ''}
            </option>
          ))}
        </select>
        <LabelLegend />
      </div>

      {/* KPI header */}
      <section className="overflow-hidden rounded-2xl border border-white/15 bg-slate-950/80">
        <div className="h-2" style={{ background: `linear-gradient(90deg, ${theme.primary}, ${theme.secondary})` }} />
        <div className="p-5 md:p-7">
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: theme.accent }}>
            {LATEST} season · Forbes estimates
          </p>
          <h2 className="mt-2 text-2xl font-bold md:text-4xl">{team.name}</h2>
          <p className="mt-2 text-sm text-slate-300">
            Owners: {team.owners} · Arena: {team.arena}
            {teamChampionships.length > 0 && <> · Titles in database: {teamChampionships.map((s) => s.season).join(', ')}</>}
          </p>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Revenue', fig: latest?.revenue, fmt: 'usd' as const },
              { label: 'Operating income (EBITDA)', fig: latest?.operatingIncome, fmt: 'usd' as const },
              { label: 'Franchise value', fig: latest?.franchiseValue, fmt: 'usd' as const },
              {
                label: 'Revenue growth vs 2024–25',
                fig: revenueGrowth === null ? unavailable() : ({ value: revenueGrowth, label: 'Estimated' } as Figure),
                fmt: 'pct' as const,
              },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="text-sm text-slate-300">{k.label}</p>
                <p
                  className="mt-1 break-words text-2xl font-bold tabular-nums md:text-3xl"
                  title={k.fig && k.fig.value !== null ? formatValue(k.fig.value, k.fmt) : undefined}
                >
                  {k.fig && k.fig.value !== null
                    ? k.fmt === 'usd' && Math.abs(k.fig.value) >= 1e9
                      ? usdCompact.format(k.fig.value)
                      : formatValue(k.fig.value, k.fmt)
                    : 'Data unavailable'}
                </p>
                <div className="mt-2">
                  <DataBadge label={k.fig?.label ?? 'Data unavailable'} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-400">
            Source: <SourceLink {...FORBES_LISTS[LATEST].source} />. Forbes revenue is net of revenue sharing and arena
            debt service; operating income is EBITDA. These are published estimates, not audited statements.
          </p>
        </div>
      </section>

      <TeamPayrollPanel abbr={team.abbr} name={team.name} onPick={(a) => { setAbbr(a); document.getElementById('payroll')?.scrollIntoView() }} data={payroll} />

      {/* Revenue dashboard */}
      <Panel id="revenue" title="Revenue: where the money comes from" subtitle={`${team.name}, ${LATEST}. Teams do not publish line-item revenue, so most components are not disclosed; league benchmarks are shown for context.`}>
        <dl className="divide-y divide-white/10">
          <FigureRow name="Total revenue" figure={latest?.revenue ?? unavailable()} />
          <FigureRow
            name="National broadcasting (per-team average)"
            figure={{ value: NATIONAL_MEDIA_PER_TEAM, label: 'Estimated', period: 'Average of 2025–26 to 2035–36 deal', method: '$76B ÷ 11 years ÷ 30 teams; actual payments escalate by year', source: BENCHMARK_SOURCES.media }}
          />
          <FigureRow
            name="Sponsorship (league average per team)"
            figure={{ value: 1_620_000_000 / 30, label: 'Benchmark', period: '2024–25 season', method: '$1.62B league-wide team sponsorship ÷ 30', source: BENCHMARK_SOURCES.sponsorship }}
          />
          <FigureRow
            name="Local media (average, 16 teams on local deals)"
            figure={{ value: 13_000_000, label: 'Benchmark', period: '2025–26 season', note: 'Forbes estimate; down from $40M in 2023–24', source: BENCHMARK_SOURCES.localMedia }}
          />
          {['Ticket sales (gate receipts)', 'Average ticket price', 'Merchandise', 'Concessions', 'Parking', 'Playoff revenue', 'Other operating revenue'].map((n) => (
            <FigureRow key={n} name={n} figure={undisclosed('Not published at team level', `${LATEST} season`)} />
          ))}
        </dl>
        {attendance && (
          <div className="mt-5" id="attendance">
            <h3 className="font-semibold">Home attendance</h3>
            <dl className="divide-y divide-white/10">
              <FigureRow name={`Average per game, 2026–27 (${attendance[0]} games)`} format="number" figure={{ value: attendance[2], label: 'Reported', period: `Through ${ATTENDANCE_THROUGH}`, note: `${attendance[1].toLocaleString('en-US')} in total`, source: ATTENDANCE_NOW_SOURCE }} />
              <FigureRow name="Average per game, 2024–25" format="number" figure={{ value: attendance[4], label: 'Reported', period: 'Full regular season', note: `${attendance[3].toLocaleString('en-US')} in total`, source: ATTENDANCE_FULL_SOURCE }} />
              <FigureRow name="Average per game, 2025–26" format="number" figure={full ? { value: Math.round(full[1] / full[0]), label: 'Calculated', period: `${full[0]} home games`, note: `${full[1].toLocaleString('en-US')} in total`, source: attendanceJson.source } : unavailable()} />
            </dl>
            <AttendanceHistory team={team.abbr} name={team.name} />
          </div>
        )}
        {teamChampionships.length > 0 && (
          <p className="mt-3 text-sm text-slate-300">
            Home attendance for title seasons is on the{' '}
            <a className="underline" href={`/?season=${encodeURIComponent(teamChampionships[0].season)}`}>
              champions dashboard
            </a>
            .
          </p>
        )}
        <h3 className="mt-6 font-semibold">All 30 teams: revenue and operating income, {LATEST}</h3>
        <p className="text-xs text-slate-400">Selected team highlighted. Scroll sideways on small screens.</p>
        <div role="img" aria-label={`Bar chart of ${LATEST} revenue and operating income for all 30 NBA teams`} className="mt-3 w-full overflow-x-auto">
          <div className="min-w-[760px]">
            <ResponsiveContainer width="100%" height={340}>
              <BarChart data={leagueBars} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="abbr" stroke="rgba(226,232,240,0.7)" fontSize={11} interval={0} angle={-50} textAnchor="end" height={44} />
                <YAxis tickFormatter={(v) => usdCompact.format(Number(v))} stroke="rgba(226,232,240,0.6)" fontSize={12} width={64} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [usd.format(Number(v)), String(n)]} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#e2e8f0' }} />
                <Bar dataKey="revenue" name="Revenue" fill="#64748b">
                  {leagueBars.map((d) => (
                    <Cell key={d.abbr} fill={d.abbr === team.abbr ? theme.accent : '#64748b'} />
                  ))}
                </Bar>
                <Bar dataKey="operatingIncome" name="Operating income" fill="#94a3b8">
                  {leagueBars.map((d) => (
                    <Cell key={d.abbr} fill={d.abbr === team.abbr ? theme.muted : '#334155'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          League total {usdCompact.format(league.totalRevenue)} across {league.teams} teams; average{' '}
          {usdCompact.format(league.avgRevenue)} revenue and {usdCompact.format(league.avgOperatingIncome)} operating income
          per team (Estimated: sums of Forbes team figures).
        </p>
      </Panel>

      {/* Expenses */}
      <Panel id="expenses" title="Expenses: basketball vs business operations" subtitle="Operating expenses are implied from Forbes revenue minus operating income. Line items are only shown where a source exists.">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <h3 className="font-semibold">Basketball operations</h3>
            <dl className="divide-y divide-white/10">
              <FigureRow name="Player salaries (Original Team Salary)" figure={payrollFor(LATEST)} />
              <FigureRow name="Team Salary Now" figure={{ ...payrollFor(LATEST), value: toNow(payrollFor(LATEST).value ?? 0, 2026), label: 'Estimated', note: 'Adjusted by BLS CPI-U' }} />
              <FigureRow name="Luxury tax payments" figure={{ value: TAX_BILLS_2025_26[team.abbr] ?? 0, label: 'Reported', period: `${LATEST} season`, note: TAX_BILLS_2025_26[team.abbr] ? undefined : 'Under the tax line, so nothing was owed', source: TAX_BILLS_SOURCE }} />
              <FigureRow name="Coaching salaries" figure={undisclosed('Not disclosed by teams', `${LATEST} season`)} />
              <FigureRow name="Team travel" figure={undisclosed('Not disclosed by teams', `${LATEST} season`)} />
            </dl>
          </div>
          <div>
            <h3 className="font-semibold">General business operations</h3>
            <dl className="divide-y divide-white/10">
              {['Employee compensation (business side)', 'Arena operating expenses', 'Marketing', 'Administrative expenses', 'Other operating costs'].map((n) => (
                <FigureRow key={n} name={n} figure={undisclosed('Not disclosed by teams', `${LATEST} season`)} />
              ))}
            </dl>
          </div>
        </div>
        <dl className="mt-4 divide-y divide-white/10 border-t border-white/10">
          <FigureRow
            name="Total operating expenses (implied)"
            figure={
              statement[1].opex === null
                ? unavailable()
                : { value: statement[1].opex, label: 'Estimated', period: `${LATEST} season`, method: 'Forbes revenue − Forbes operating income', source: FORBES_LISTS[LATEST].source }
            }
          />
        </dl>
      </Panel>

      {/* Financial statements */}
      <Panel id="statements" title="Financial statements (estimated)" subtitle="Built only from published figures. Not official or audited statements; lines that cannot be supported are marked unavailable.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <caption className="sr-only">Estimated income statement</caption>
            <thead>
              <tr className="border-b border-white/15 text-left text-slate-300">
                <th scope="col" className="py-2 pr-4 font-medium">Income statement</th>
                {statement.map((c) => (
                  <th key={c.season} scope="col" className="py-2 pr-4 text-right font-medium">{c.season}</th>
                ))}
                <th scope="col" className="py-2 text-right font-medium">Label</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {[
                { name: 'Revenue', vals: statement.map((c) => c.rev), label: 'Reported' as const },
                { name: 'Operating expenses', vals: statement.map((c) => (c.opex === null ? null : -c.opex)), label: 'Estimated' as const },
                { name: 'Operating income (EBITDA)', vals: statement.map((c) => c.oi), label: 'Reported' as const, bold: true },
                { name: 'Interest, depreciation & amortization', vals: statement.map(() => null), label: 'Not disclosed' as const },
                { name: 'Income taxes', vals: statement.map(() => null), label: 'Not disclosed' as const },
                { name: 'Net income', vals: statement.map(() => null), label: 'Not disclosed' as const, bold: true },
              ].map((row) => (
                <tr key={row.name}>
                  <th scope="row" className={`py-2 pr-4 text-left ${row.bold ? 'font-semibold text-white' : 'font-normal text-slate-300'}`}>{row.name}</th>
                  {row.vals.map((v, i) => (
                    <td key={i} className={`whitespace-nowrap py-2 pr-4 text-right tabular-nums ${v === null ? 'italic text-slate-500' : row.bold ? 'font-semibold' : ''}`}>
                      {v === null ? 'Unavailable' : formatAccounting(v)}
                    </td>
                  ))}
                  <td className="py-2 text-right"><DataBadge label={row.label} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="mt-6 font-semibold">Player payroll, then and now</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">{statement.map((c) => c.payroll.value !== null && <div key={c.season} className="rounded-xl border border-white/10 bg-white/5 p-4"><p className="mb-2 text-sm font-semibold">{c.season}</p><SalaryPair team amount={c.payroll.value!} year={Number(c.season.slice(0, 4)) + 1} /></div>)}</div>
        <p className="mt-2 text-sm"><a className="underline underline-offset-4" href="/team-salary?view=history">Every payroll since 1990–91</a></p>
        <CpiNote className="mt-2" />

        <h3 className="mt-6 font-semibold">Financial analysis</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-white/15 text-left text-slate-300">
                <th scope="col" className="py-2 pr-4 font-medium">Ratio</th>
                {statement.map((c) => (
                  <th key={c.season} scope="col" className="py-2 pr-4 text-right font-medium">{c.season}</th>
                ))}
                <th scope="col" className="py-2 text-right font-medium">Method</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {[
                { name: 'Operating profit margin', vals: statement.map((c) => ratio(c.oi, c.rev)), fmt: 'pct' as const, method: 'Operating income ÷ revenue' },
                { name: 'Payroll-to-revenue', vals: statement.map((c) => ratio(c.payroll.value, c.rev)), fmt: 'pct' as const, method: 'Player payroll ÷ revenue for the season' },
                { name: 'Value-to-revenue multiple', vals: statement.map((c) => ratio(c.ff?.franchiseValue.value, c.rev)), fmt: 'multiple' as const, method: 'Forbes value ÷ revenue' },
                { name: 'Revenue growth', vals: [null, revenueGrowth], fmt: 'pct' as const, method: 'Year-over-year change in revenue' },
              ].map((row) => (
                <tr key={row.name}>
                  <th scope="row" className="py-2 pr-4 text-left font-normal text-slate-300">{row.name}</th>
                  {row.vals.map((v, i) => (
                    <td key={i} className={`whitespace-nowrap py-2 pr-4 text-right tabular-nums ${v === null ? 'italic text-slate-500' : ''}`}>
                      {v === null ? 'Unavailable' : formatValue(v, row.fmt)}
                    </td>
                  ))}
                  <td className="py-2 text-right text-xs text-slate-400">{row.method}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="mt-6 font-semibold">Balance sheet</h3>
        <dl className="divide-y divide-white/10">
          <FigureRow name="Total assets (book value)" figure={undisclosed('NBA teams are privately held and do not publish balance sheets')} />
          <FigureRow name="Total liabilities" figure={undisclosed('Team debt is not publicly disclosed in reliable detail')} />
          <FigureRow name="Owners’ equity (book value)" figure={undisclosed('Cannot be derived without assets and liabilities')} />
          <FigureRow name="Memo: Forbes enterprise value (market estimate)" figure={latest?.franchiseValue ?? unavailable()} />
        </dl>
        <p className="mt-3 text-xs text-slate-400">
          A franchise&apos;s market value is not its book equity. Under U.S. GAAP, an acquirer records the team at its
          purchase price (much of it allocated to intangible franchise rights) and does not mark it up to market, so
          book equity can sit far below the Forbes market value.
        </p>
      </Panel>

      {/* Ownership & valuation */}
      <Panel id="ownership" title="Ownership & franchise valuation" subtitle="Purchase prices are shown only where a published report was found. Returns are nominal estimates that ignore capital calls, distributions, debt and partial stakes.">
        <dl className="divide-y divide-white/10">
          <FigureRow name="Latest franchise value" figure={latest?.franchiseValue ?? unavailable()} />
          <FigureRow name="Prior-year franchise value" figure={prior?.franchiseValue ?? unavailable()} />
          <FigureRow
            name="One-year appreciation"
            figure={(() => {
              const g = ratio(latest && prior ? (latest.franchiseValue.value as number) - (prior.franchiseValue.value as number) : null, prior?.franchiseValue.value)
              return g === null ? unavailable() : { value: g, label: 'Estimated', method: 'Change in Forbes value ÷ prior value' }
            })()}
            format="pct"
          />
          {team.arenaOwner ? (
            <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <dt className="text-sm text-slate-300">Arena ownership</dt>
              <dd className="flex flex-col items-start gap-1 text-sm sm:items-end sm:text-right">
                <span className="flex flex-wrap items-center gap-2 font-semibold">
                  {team.arena}: {team.arenaOwner.text} <DataBadge label="Reported" />
                </span>
                <SourceLink {...team.arenaOwner.source} />
              </dd>
            </div>
          ) : (
            <FigureRow name="Arena ownership" figure={unavailable(`${team.arena}: ownership/lease terms not yet sourced`)} />
          )}
          <FigureRow name="Ownership spending (capital contributions)" figure={undisclosed('Not publicly disclosed')} />
        </dl>

        <h3 className="mt-6 font-semibold">Ownership transactions</h3>
        {team.acquisitions.length === 0 ? (
          <p className="mt-2 text-sm text-slate-300">
            No purchase price has been verified for this franchise yet <DataBadge label="Data unavailable" />
          </p>
        ) : (
          <ul className="mt-2 space-y-3">
            {team.acquisitions.map((a) => {
              const years = 2026 - a.year
              const growth = cagr(a.price, latestValue, years)
              return (
                <li key={`${a.year}-${a.buyer}`} className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{a.year} · {a.buyer}</p>
                    <DataBadge label={a.price === null ? 'Data unavailable' : 'Reported'} />
                  </div>
                  <p className="mt-1 text-xl font-bold tabular-nums">{a.price === null ? 'Data unavailable' : usd.format(a.price)}</p>
                  <p className="text-xs text-slate-400">{a.basis}{a.source && <> · <SourceLink {...a.source} /></>}</p>
                  {a.price !== null && latestValue !== null && (
                    <dl className="mt-3 grid gap-2 sm:grid-cols-3">
                      <div>
                        <dt className="text-xs text-slate-400">Worth now (CPI-U)</dt>
                        <dd className="font-semibold tabular-nums">{usd.format(toNow(a.price, a.year) ?? a.price)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-400">Latest value ÷ price</dt>
                        <dd className="font-semibold tabular-nums">{(latestValue / a.price).toFixed(1)}×</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-400">Implied annual appreciation</dt>
                        <dd className="font-semibold tabular-nums">
                          {growth === null || years <= 0 ? 'Not meaningful (< 1 year)' : `${(growth * 100).toFixed(1)}% per year`}
                        </dd>
                      </div>
                    </dl>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        <p className="mt-3 text-xs text-slate-400">
          Appreciation is an Estimated compound annual growth rate from the reported price to the Forbes {LATEST} value
          over (2026 − purchase year) years. It is not an investor return: it excludes operating cash flows, capital
          calls, financing and taxes, and some prices were for partial or controlling stakes.
        </p>
      </Panel>

      {/* Relationships */}
      <Panel id="relationships" title="Payroll, success and value: what moves together" subtitle="Correlation across all 30 teams. Correlation is not causation: big markets, arenas and media deals drive both revenue and value.">
        <div role="img" aria-label="Scatter plot of franchise value against revenue for all 30 teams" className="w-full">
          <ResponsiveContainer width="100%" height={340}>
            <ScatterChart margin={{ top: 8, right: 16, bottom: 24, left: 8 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" />
              <XAxis type="number" dataKey="revenue" name="Revenue" unit="M" stroke="rgba(226,232,240,0.7)" fontSize={12} label={{ value: 'Revenue ($M)', position: 'insideBottom', offset: -12, fill: '#cbd5e1', fontSize: 12 }} />
              <YAxis type="number" dataKey="value" name="Value" unit="B" stroke="rgba(226,232,240,0.7)" fontSize={12} width={56} />
              <ZAxis type="number" dataKey="titles" range={[60, 400]} name="Titles since 1997" />
              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ strokeDasharray: '3 3' }}
                formatter={(v, n) => [String(n) === 'Revenue' ? `$${v}M` : String(n) === 'Value' ? `$${v}B` : String(v), String(n)]}
              />
              <Scatter data={scatter} name="Teams">
                {scatter.map((d) => (
                  <Cell key={d.abbr} fill={d.abbr === team.abbr ? theme.accent : d.titles > 0 ? '#38bdf8' : '#64748b'} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        <ul className="mt-3 space-y-1 text-sm text-slate-300">
          <li>
            Revenue vs value correlation (r): <strong className="text-white">{rValueRevenue?.toFixed(2) ?? 'n/a'}</strong>{' '}
            <DataBadge label="Estimated" />
          </li>
          <li>
            Titles since 1997 vs value correlation (r): <strong className="text-white">{rTitlesValue?.toFixed(2) ?? 'n/a'}</strong>{' '}
            <DataBadge label="Estimated" />
          </li>
        </ul>
        <p className="mt-2 text-xs text-slate-400">
          Blue dots: franchises with at least one title in the database; dot size grows with titles. The highlighted dot is
          the selected team. A positive r says the measures move together across teams, not that one causes the other.
        </p>
      </Panel>
    </div>
  )
}
