'use client'

import { useEffect, useMemo, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { FORBES_LISTS, FRANCHISES, franchise } from '@/lib/franchises'
import { usd } from '@/lib/payroll'
import { defaultInputs, simulate, type SimInputs } from '@/lib/simulator'
import { applyTeamTheme, teamTheme } from '@/lib/teams'
import { DataBadge, SourceLink, formatAccounting, formatValue } from '@/components/data-badge'
import { MoneyFlow } from '@/components/money-flow'

type NumKey = { [K in keyof SimInputs]: SimInputs[K] extends number ? K : never }[keyof SimInputs]

type Control = { key: NumKey; label: string; min: number; max: number; step: number; unit?: 'usd' | 'count' }

const REVENUE_CONTROLS: Control[] = [
  { key: 'avgTicketPrice', label: 'Average ticket price', min: 20, max: 500, step: 5, unit: 'usd' },
  { key: 'attendancePerGame', label: 'Attendance per home game', min: 10_000, max: 22_000, step: 100, unit: 'count' },
  { key: 'homeGames', label: 'Home games (regular season)', min: 30, max: 41, step: 1, unit: 'count' },
  { key: 'nationalMedia', label: 'National media distribution', min: 0, max: 400_000_000, step: 5_000_000 },
  { key: 'localMedia', label: 'Local media', min: 0, max: 150_000_000, step: 1_000_000 },
  { key: 'sponsorship', label: 'Sponsorship revenue', min: 0, max: 250_000_000, step: 1_000_000 },
  { key: 'premiumAndConcessions', label: 'Premium seating & concessions', min: 0, max: 300_000_000, step: 1_000_000 },
  { key: 'merchandise', label: 'Merchandise', min: 0, max: 60_000_000, step: 500_000 },
  { key: 'parking', label: 'Parking', min: 0, max: 30_000_000, step: 500_000 },
  { key: 'playoffRevenue', label: 'Playoff revenue', min: 0, max: 150_000_000, step: 1_000_000 },
  { key: 'otherRevenue', label: 'Other operating revenue', min: 0, max: 600_000_000, step: 1_000_000 },
]

const EXPENSE_CONTROLS: Control[] = [
  { key: 'playerSalaries', label: 'Player salaries (team salary)', min: 100_000_000, max: 320_000_000, step: 500_000 },
  { key: 'staffCompensation', label: 'Coaching & staff compensation', min: 0, max: 100_000_000, step: 500_000 },
  { key: 'travel', label: 'Team travel', min: 0, max: 40_000_000, step: 500_000 },
  { key: 'arenaOperations', label: 'Arena operations', min: 0, max: 200_000_000, step: 1_000_000 },
  { key: 'marketing', label: 'Marketing', min: 0, max: 60_000_000, step: 500_000 },
  { key: 'administrative', label: 'General & administrative', min: 0, max: 100_000_000, step: 500_000 },
  { key: 'otherExpenses', label: 'Other operating costs', min: 0, max: 150_000_000, step: 1_000_000 },
]

function fmt(c: Control, v: number) {
  if (c.unit === 'count') return new Intl.NumberFormat('en-US').format(v)
  return usd.format(v)
}

function Slider({ c, value, onChange }: { c: Control; value: number; onChange: (v: number) => void }) {
  const id = `sim-${c.key}`
  return (
    <div className="py-2">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm text-slate-200">{c.label}</label>
        <input
          aria-label={`${c.label} exact value`}
          type="number"
          inputMode="numeric"
          value={value}
          min={c.min}
          step={c.step}
          onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
          className="w-32 rounded-md border border-white/15 bg-slate-900 px-2 py-1 text-right text-sm tabular-nums"
        />
      </div>
      <input
        id={id}
        type="range"
        min={c.min}
        max={Math.max(c.max, value)}
        step={c.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full accent-[var(--team-accent)]"
        aria-valuetext={fmt(c, value)}
      />
    </div>
  )
}

export function FinancialSimulator() {
  const [abbr, setAbbr] = useState('NYK')
  const team = franchise(abbr) ?? FRANCHISES[0]
  const reportedRevenue = team.forbes['2025–26']?.revenue ?? null
  const reportedOI = team.forbes['2025–26']?.operatingIncome ?? null
  const [inputs, setInputs] = useState<SimInputs>(() => defaultInputs(reportedRevenue, reportedOI))
  const theme = teamTheme(team.abbr)

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('team')?.toUpperCase()
    if (wanted && franchise(wanted)) setAbbr(wanted)
  }, [])

  useEffect(() => {
    applyTeamTheme(theme)
    setInputs(defaultInputs(team.forbes['2025–26']?.revenue ?? null, team.forbes['2025–26']?.operatingIncome ?? null))
  }, [team.abbr]) // eslint-disable-line react-hooks/exhaustive-deps

  const r = useMemo(() => simulate(inputs), [inputs])
  const set = (k: NumKey) => (v: number) => setInputs((cur) => ({ ...cur, [k]: v }))

  return (
    <div className="flex flex-col gap-7">
      <section className="rounded-2xl border border-amber-300/30 bg-amber-300/10 p-4 text-sm text-amber-100">
        <p>
          <DataBadge label="Assumption" /> Every input below is a hypothetical modelling assumption, not {team.name}&apos;s
          actual figure. Defaults are anchored to two reported figures — the team&apos;s Forbes 2025–26 revenue and operating
          income. The split across line items uses assumed shares, and the “other” lines absorb any remainder so the
          default totals match Forbes. The national media default is an Estimated per-team
          average of the $76B, 11-year deal.
        </p>
      </section>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="sim-team" className="text-sm font-semibold">Start from team</label>
          <select
            id="sim-team"
            value={team.abbr}
            onChange={(e) => setAbbr(e.target.value)}
            className="h-11 rounded-xl border border-white/20 bg-slate-950 px-3 text-sm"
          >
            {[...FRANCHISES].sort((a, b) => a.name.localeCompare(b.name)).map((t) => (
              <option key={t.abbr} value={t.abbr}>{t.name}</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => setInputs(defaultInputs(reportedRevenue, reportedOI))}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 px-4 text-sm hover:border-[var(--team-accent)]"
        >
          <RotateCcw className="size-4" aria-hidden="true" /> Reset assumptions
        </button>
      </div>

      {/* Results */}
      <section aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total revenue', v: formatValue(r.totalRevenue) },
          { label: 'Total operating expenses', v: formatValue(r.totalExpenses) },
          { label: 'Operating income', v: formatValue(r.operatingIncome), tone: r.operatingIncome >= 0 ? 'text-emerald-300' : 'text-red-300' },
          { label: 'Operating margin', v: r.operatingMargin === null ? 'n/a' : formatValue(r.operatingMargin, 'pct') },
          { label: 'Payroll-to-revenue', v: r.payrollToRevenue === null ? 'n/a' : formatValue(r.payrollToRevenue, 'pct') },
          { label: 'Estimated luxury tax', v: formatValue(r.luxuryTax) },
          { label: 'Basketball operations', v: formatValue(r.basketballOps) },
          { label: 'Business operations', v: formatValue(r.businessOps) },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-white/10 bg-slate-950/80 p-4">
            <p className="text-sm text-slate-300">{k.label}</p>
            <p className={`mt-1 text-2xl font-bold tabular-nums ${k.tone ?? ''}`}>{k.v}</p>
          </div>
        ))}
      </section>
      <p className="-mt-4 text-xs text-slate-400">
        Reference: Forbes reports {team.name} 2025–26 operating income of{' '}
        {reportedOI === null ? 'n/a' : formatValue(reportedOI)} on revenue of {reportedRevenue === null ? 'n/a' : formatValue(reportedRevenue)}{' '}
        <DataBadge label="Reported" /> (<SourceLink {...FORBES_LISTS['2025–26'].source} />). At default settings the
        model reproduces those two totals; the split between line items is assumed.
      </p>

      <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-5 md:p-6">
        <h2 className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Money flow</h2>
        <div className="mt-4">
          <MoneyFlow
            inflows={r.revenue.map((l) => ({ key: l.key, label: l.label, value: l.value }))}
            outflows={r.expenses.map((l) => ({ key: l.key, label: l.label, value: l.value }))}
            operatingIncome={r.operatingIncome}
            accent={theme.accent}
          />
        </div>
      </section>

      <div className="grid gap-7 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-5 md:p-6">
          <h2 className="text-lg font-semibold">Revenue assumptions</h2>
          <p className="text-xs text-slate-400">
            Ticket sales = price × attendance × home games = {usd.format(r.revenue[0].value)}
          </p>
          {REVENUE_CONTROLS.map((c) => (
            <Slider key={c.key} c={c} value={inputs[c.key]} onChange={set(c.key)} />
          ))}
        </section>
        <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-5 md:p-6">
          <h2 className="text-lg font-semibold">Expense assumptions</h2>
          <p className="text-xs text-slate-400">Luxury tax is calculated automatically from player salaries.</p>
          {EXPENSE_CONTROLS.map((c) => (
            <Slider key={c.key} c={c} value={inputs[c.key]} onChange={set(c.key)} />
          ))}
          <label className="mt-3 flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={inputs.repeaterTaxpayer}
              onChange={(e) => setInputs((cur) => ({ ...cur, repeaterTaxpayer: e.target.checked }))}
              className="size-5 accent-[var(--team-accent)]"
            />
            Repeat taxpayer (over the tax in 3 of the previous 4 seasons)
          </label>
          <p className="mt-2 text-xs text-slate-400">
            Tax line {usd.format(inputs.taxLevel)} (2025–26) and bracket size {usd.format(inputs.taxBracket)}{' '}
            <DataBadge label="Assumption" />. Rates follow the 2023 CBA schedule for 2025–26 onward; see the{' '}
            <a className="underline" href="/methodology#luxury-tax">methodology</a>.
          </p>
        </section>
      </div>

      <section className="rounded-2xl border border-white/15 bg-slate-950/80 p-5 md:p-6">
        <h2 className="text-lg font-semibold">Modelled income statement</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-white/10">
              {r.revenue.map((l) => (
                <tr key={l.key}><th scope="row" className="py-1.5 text-left font-normal text-slate-300">{l.label}</th><td className="whitespace-nowrap py-1.5 pl-3 text-right tabular-nums">{formatValue(l.value)}</td></tr>
              ))}
              <tr className="font-semibold"><th scope="row" className="py-2 text-left">Total revenue</th><td className="whitespace-nowrap py-2 pl-3 text-right tabular-nums">{formatValue(r.totalRevenue)}</td></tr>
              {r.expenses.map((l) => (
                <tr key={l.key}>
                  <th scope="row" className="py-1.5 text-left font-normal text-slate-300">
                    {l.label} <span className="hidden text-xs text-slate-500 sm:inline">({l.group === 'basketball' ? 'basketball ops' : 'business ops'})</span>
                  </th>
                  <td className="whitespace-nowrap py-1.5 pl-3 text-right tabular-nums">{l.value === 0 ? formatValue(0) : `(${formatValue(l.value)})`}</td>
                </tr>
              ))}
              <tr className="font-semibold"><th scope="row" className="py-2 text-left">Total operating expenses</th><td className="whitespace-nowrap py-2 pl-3 text-right tabular-nums">({formatValue(r.totalExpenses)})</td></tr>
              <tr className="text-base font-bold"><th scope="row" className="py-2 text-left">Operating income</th><td className="whitespace-nowrap py-2 pl-3 text-right tabular-nums">{formatAccounting(r.operatingIncome)}</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
