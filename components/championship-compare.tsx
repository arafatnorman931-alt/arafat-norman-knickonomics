'use client'

import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { championSeasons, type ChampionSeason } from '@/lib/champions'
import { type DataLabel, type Figure } from '@/lib/data-labels'
import { staffPay } from '@/lib/finance'
import { summarize, usd, usdCompact } from '@/lib/payroll'
import { seasonBusiness } from '@/lib/season-finance'
import { seasonResult, winPct } from '@/lib/season-results'
import { applyTeamTheme, teamTheme } from '@/lib/teams'
import { DataBadge, LabelLegend, formatValue } from '@/components/data-badge'

const MAX = 4
const DEFAULTS = ['2025–26', '2021–22', '2013–14', '1996–97']

const tooltipStyle = {
  backgroundColor: 'rgba(2, 6, 23, 0.95)',
  border: '1px solid rgba(255,255,255,0.15)',
  borderRadius: 12,
  color: '#f8fafc',
  fontSize: 13,
}

type Cell = { value: number | null; label: DataLabel; text?: string }
const cell = (f: Figure): Cell => ({ value: f.value, label: f.label })

function metricsFor(s: ChampionSeason) {
  const sum = summarize(s)
  const res = seasonResult(s.season)
  const biz = seasonBusiness(s)
  const coach = staffPay(s.season, 'coach')
  const payrollLabel: DataLabel = sum.isFullTotal ? 'Reported' : 'Estimated'
  return {
    s,
    sum,
    res,
    rows: {
      payroll: { value: sum.payroll, label: payrollLabel, text: sum.isFullTotal ? undefined : 'partial' } as Cell,
      payroll2026: { value: sum.payroll2026, label: 'Estimated', text: sum.isFullTotal ? undefined : 'partial' } as Cell,
      staff: { value: coach.amount, label: coach.amount === null ? 'Data unavailable' : 'Estimated', text: coach.amount === null ? undefined : 'head coach only' } as Cell,
      revenue: cell(biz.revenue),
      operatingIncome: cell(biz.operatingIncome),
      opex: (biz.revenue.value !== null && biz.operatingIncome.value !== null
        ? { value: biz.revenue.value - biz.operatingIncome.value, label: 'Estimated' }
        : { value: null, label: 'Data unavailable' }) as Cell,
      value: cell(biz.franchiseValue),
      attendance: (s.attendance === null ? { value: null, label: 'Data unavailable' } : { value: s.attendance, label: 'Reported' }) as Cell,
      luxuryTax: cell(biz.luxuryTax),
      record: { value: res ? winPct(res) : null, label: res ? 'Reported' : 'Data unavailable', text: res ? `${res.wins}-${res.losses}` : undefined } as Cell,
      playoffs: { value: res ? res.playoffWins / (res.playoffWins + res.playoffLosses) : null, label: res ? 'Reported' : 'Data unavailable', text: res ? `${res.playoffWins}-${res.playoffLosses}, Finals ${res.finalsScore}` : undefined } as Cell,
      perWin: { value: res ? sum.payroll2026 / res.wins : null, label: res ? 'Estimated' : 'Data unavailable', text: sum.isFullTotal ? undefined : 'partial payroll' } as Cell,
      perPlayoffWin: { value: res ? sum.payroll2026 / res.playoffWins : null, label: res ? 'Estimated' : 'Data unavailable' } as Cell,
    },
  }
}

const ROWS: { key: keyof ReturnType<typeof metricsFor>['rows']; name: string; fmt: 'usd' | 'pct' | 'number' }[] = [
  { key: 'payroll', name: 'Total player payroll (season dollars)', fmt: 'usd' },
  { key: 'payroll2026', name: 'Payroll in 2026 dollars', fmt: 'usd' },
  { key: 'staff', name: 'Disclosed staff expense', fmt: 'usd' },
  { key: 'revenue', name: 'Team revenue', fmt: 'usd' },
  { key: 'opex', name: 'Operating expenses (implied)', fmt: 'usd' },
  { key: 'operatingIncome', name: 'Operating income', fmt: 'usd' },
  { key: 'value', name: 'Franchise value', fmt: 'usd' },
  { key: 'attendance', name: 'Home attendance', fmt: 'number' },
  { key: 'luxuryTax', name: 'Luxury tax paid', fmt: 'usd' },
  { key: 'record', name: 'Regular-season win %', fmt: 'pct' },
  { key: 'playoffs', name: 'Playoff win %', fmt: 'pct' },
  { key: 'perWin', name: 'Payroll per regular-season win (2026 $)', fmt: 'usd' },
  { key: 'perPlayoffWin', name: 'Payroll per playoff win (2026 $)', fmt: 'usd' },
]

export function ChampionshipCompare() {
  const [selected, setSelected] = useState<string[]>(DEFAULTS)

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('seasons')
    if (q) {
      const list = q.split(',').filter((x) => championSeasons.some((s) => s.season === x)).slice(0, MAX)
      if (list.length) setSelected(list)
    }
  }, [])

  const picks = useMemo(
    () => selected.map((k) => championSeasons.find((s) => s.season === k)).filter((s): s is ChampionSeason => !!s).map(metricsFor),
    [selected],
  )

  useEffect(() => {
    if (picks[0]) applyTeamTheme(teamTheme(picks[0].s.abbr))
    const url = new URL(window.location.href)
    url.searchParams.set('seasons', selected.join(','))
    window.history.replaceState(null, '', url.toString())
  }, [selected]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (season: string) =>
    setSelected((cur) => (cur.includes(season) ? cur.filter((x) => x !== season) : cur.length >= MAX ? cur : [...cur, season]))

  const accent = picks[0] ? teamTheme(picks[0].s.abbr).accent : '#f58426'
  const payrollChart = picks.map((p) => ({ label: `${p.s.season.slice(2)} ${p.s.abbr}`, nominal: p.sum.payroll, adjusted: p.sum.payroll2026 }))
  const winChart = picks.map((p) => ({
    label: `${p.s.season.slice(2)} ${p.s.abbr}`,
    regular: p.res ? +(winPct(p.res) * 100).toFixed(1) : 0,
    playoffs: p.res ? +((p.res.playoffWins / (p.res.playoffWins + p.res.playoffLosses)) * 100).toFixed(1) : 0,
  }))

  return (
    <div className="flex flex-col gap-7">
      <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-5 md:p-6">
        <h2 className="text-lg font-semibold">Choose up to {MAX} champions</h2>
        <p className="mt-1 text-sm text-slate-300">{selected.length} selected. Tap a season to add or remove it.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {championSeasons.map((s) => {
            const on = selected.includes(s.season)
            const t = teamTheme(s.abbr)
            return (
              <button
                key={s.season}
                type="button"
                aria-pressed={on}
                disabled={!on && selected.length >= MAX}
                onClick={() => toggle(s.season)}
                className="min-h-10 rounded-full border px-3 text-sm transition disabled:opacity-40"
                style={on ? { borderColor: t.accent, backgroundColor: `${t.primary}55` } : { borderColor: 'rgba(255,255,255,0.2)' }}
              >
                {s.season} {s.abbr}
              </button>
            )
          })}
        </div>
        <div className="mt-4"><LabelLegend /></div>
      </section>

      {picks.length > 0 && (
        <>
          <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-5 md:p-6">
            <h2 className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Side-by-side</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <caption className="sr-only">Championship team comparison</caption>
                <thead>
                  <tr className="border-b border-white/15">
                    <th scope="col" className="py-2 pr-4 text-left font-medium text-slate-300">Metric</th>
                    {picks.map((p) => (
                      <th key={p.s.season} scope="col" className="py-2 pr-4 text-right font-semibold" style={{ color: teamTheme(p.s.abbr).accent }}>
                        {p.s.season}
                        <span className="block text-xs font-normal text-slate-300">{p.s.team}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {ROWS.map((row) => (
                    <tr key={row.key}>
                      <th scope="row" className="py-2 pr-4 text-left font-normal text-slate-300">{row.name}</th>
                      {picks.map((p) => {
                        const c = p.rows[row.key]
                        return (
                          <td key={p.s.season} className="py-2 pr-4 text-right align-top">
                            <span className={c.value === null ? 'italic text-slate-500' : 'font-semibold tabular-nums'}>
                              {c.value === null ? 'Unavailable' : formatValue(c.value, row.fmt)}
                            </span>
                            <span className="mt-1 flex flex-wrap items-center justify-end gap-1">
                              {c.text && <span className="text-[11px] text-slate-400">{c.text}</span>}
                              <DataBadge label={c.label} />
                            </span>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-slate-400">
              Financial efficiency uses payroll in 2026 dollars divided by wins. Partial payrolls (some salaries unverified)
              understate cost. Revenue, operating income and value are season-specific and only shown where published for
              that season; see each season on the <a className="underline" href="/">champions dashboard</a> for sources.
            </p>
          </section>

          <section className="grid gap-7 xl:grid-cols-2">
            <div className="rounded-2xl border border-white/15 bg-slate-950/80 p-5 md:p-6">
              <h2 className="font-semibold">Payroll: season dollars vs 2026 dollars</h2>
              <div role="img" aria-label="Bar chart comparing payroll in original and 2026 dollars" className="mt-3">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={payrollChart} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                    <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="label" stroke="rgba(226,232,240,0.7)" fontSize={11} interval={0} />
                    <YAxis tickFormatter={(v) => usdCompact.format(Number(v))} stroke="rgba(226,232,240,0.6)" fontSize={12} width={64} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [usd.format(Number(v)), String(n)]} />
                    <Legend wrapperStyle={{ fontSize: 12, color: '#e2e8f0' }} />
                    <Bar dataKey="nominal" name="Season dollars" fill="#64748b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="adjusted" name="2026 dollars" fill={accent} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-slate-950/80 p-5 md:p-6">
              <h2 className="font-semibold">Championship performance</h2>
              <div role="img" aria-label="Bar chart comparing regular-season and playoff win percentage" className="mt-3">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={winChart} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                    <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="label" stroke="rgba(226,232,240,0.7)" fontSize={11} interval={0} />
                    <YAxis domain={[0, 100]} unit="%" stroke="rgba(226,232,240,0.6)" fontSize={12} width={48} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [`${v}%`, String(n)]} />
                    <Legend wrapperStyle={{ fontSize: 12, color: '#e2e8f0' }} />
                    <Bar dataKey="regular" name="Regular-season win %" fill="#64748b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="playoffs" name="Playoff win %" fill={accent} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
