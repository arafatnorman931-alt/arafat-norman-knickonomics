'use client'
import Link from 'next/link'
import { useEffect, useId, useMemo, useState } from 'react'
import { DataBadge } from '@/components/data-badge'
import { Facts } from '@/components/finhist/shell'
import { Tabs, field, mil, panel, pill } from '@/components/salary/parts'
import { CPI_MONTH, inflationFactor, toNow } from '@/lib/cpi'
import { TAX_SEASONS, bracketOf, lineOf, matching, perWin, slices, standing, taxOnPayroll, taxRules } from '@/lib/finhist/rules'
import { usd } from '@/lib/payroll'
import { SALARY_CAP, seasonForEndYear, toCurrentCapDollars } from '@/lib/salary-cap'

type Tool = 'tax' | 'inflation' | 'roster' | 'contracts' | 'trade' | 'efficiency'
const TOOLS: [Tool, string][] = [['tax', 'Luxury tax'], ['trade', 'Trade impact'], ['roster', 'Roster cost'], ['inflation', 'Inflation'], ['contracts', 'Compare contracts'], ['efficiency', 'Cost per win']]
export type Preset = { end: number; abbr: string; name: string; payroll: number; repeater: boolean; tax: number }
export type RosterPreset = { abbr: string; name: string; players: [string, number][]; repeater: boolean }
export type Bench = { season: string; team: string; capPerWin: number }
export type CalcProps = { presets: Preset[]; rosters: RosterPreset[]; champions: Bench[] }
const NOW_END = TAX_SEASONS[0].end
const seasons = Object.keys(SALARY_CAP).map((s) => Number(s.slice(0, 4)) + 1).sort((a, b) => b - a)

/** Dollars typed in millions, with a slider for quick changes. */
function Money({ label, value, onChange, max, min = 0, step = 0.1 }: { label: string; value: number; onChange: (n: number) => void; max: number; min?: number; step?: number }) {
  const id = useId(), [text, setText] = useState<string | null>(null), shown = text ?? String(Math.round(value / 1e4) / 100)
  return (
    <div className="min-w-0"><label htmlFor={id} className="block text-sm">{label}, in $ millions</label>
      <input id={id} type="number" inputMode="decimal" min={min} step={step} value={shown} onBlur={() => setText(null)} onChange={(e) => { setText(e.target.value); const n = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(n)) onChange(Math.min(Math.max(n, 0), 2000) * 1e6) }} className={field} />
      <input type="range" aria-label={`${label} slider`} min={min} max={Math.max(max, Math.ceil(value / 1e6))} step={step} value={value / 1e6} onChange={(e) => { setText(null); onChange(Number(e.target.value) * 1e6) }} className="mt-1 h-11 w-full accent-[var(--team-accent)]" /></div>
  )
}
const Season = ({ value, onChange, list = seasons, label = 'Season' }: { value: number; onChange: (n: number) => void; list?: number[]; label?: string }) => <label className="block min-w-0 text-sm">{label}<select value={value} onChange={(e) => onChange(Number(e.target.value))} className={field}>{list.map((e) => <option key={e} value={e}>{seasonForEndYear(e)}</option>)}</select></label>
const Repeater = ({ on, set, end }: { on: boolean; set: (b: boolean) => void; end: number }) => (taxRules(end).repeater ? <button type="button" aria-pressed={on} onClick={() => set(!on)} className={pill(on)}>Repeater team</button> : <p className="text-sm text-slate-400">No repeater rate that season.</p>)
const Big = ({ k, v, sub }: { k: string; v: string; sub?: string }) => <div aria-live="polite"><p className="text-sm text-slate-300">{k}</p><p className="text-4xl font-bold tabular-nums md:text-5xl">{v}</p>{sub && <p className="mt-1 text-sm text-slate-300">{sub}</p>}</div>
const Note = ({ children }: { children: React.ReactNode }) => <p className="mt-4 text-xs text-slate-400"><DataBadge label="Estimated" /> {children}</p>
const Split = ({ left, right }: { left: React.ReactNode; right: React.ReactNode }) => <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-10"><div className="grid content-start gap-4">{left}</div><div className="min-w-0">{right}</div></div>
const taxEnds = TAX_SEASONS.map((s) => s.end)

function Tax({ presets, start }: { presets: Preset[]; start: { end?: number; payroll?: number; repeater?: boolean } }) {
  const [end, setEnd] = useState(start.end ?? 2024), first = presets.find((p) => p.end === (start.end ?? 2024))
  const [payroll, setPayroll] = useState(start.payroll ?? first?.payroll ?? 200e6), [rep, setRep] = useState(start.repeater ?? first?.repeater ?? false), [picked, setPicked] = useState(start.payroll ? '' : first?.abbr ?? '')
  const line = lineOf(end)!, over = Math.max(0, payroll - line.tax!), tax = taxOnPayroll(payroll, end, rep)!, list = slices(over, end, rep), real = presets.filter((p) => p.end === end), match = real.find((p) => p.abbr === picked), other = taxOnPayroll(payroll, end, !rep)!
  const season = (e: number) => { setEnd(e); const p = presets.find((x) => x.end === e); if (p) { setPayroll(p.payroll); setRep(p.repeater); setPicked(p.abbr) } else { setPayroll(lineOf(e)!.tax! + 10e6); setPicked('') } }
  return <Split left={<>
    <Season value={end} onChange={season} list={taxEnds} />
    {real.length > 0 && <label className="block min-w-0 text-sm">Start from a real team<select value={picked} onChange={(e) => { const p = real.find((x) => x.abbr === e.target.value); setPicked(e.target.value); if (p) { setPayroll(p.payroll); setRep(p.repeater) } }} className={field}><option value="">My own payroll</option>{real.map((p) => <option key={p.abbr} value={p.abbr}>{p.name}</option>)}</select></label>}
    <Money label="Payroll" value={payroll} onChange={(n) => { setPayroll(n); setPicked('') }} min={Math.floor(line.cap / 1e6)} max={Math.ceil((line.tax! * 1.4) / 1e6)} />
    <Repeater on={rep} set={(b) => { setRep(b); setPicked('') }} end={end} />
  </>} right={<>
    <Big k="Luxury tax bill" v={mil(tax)} sub={`Payroll and tax together: ${mil(payroll + tax)}`} />
    <div className="mt-5"><Facts rows={[['Tax line', mil(line.tax!)], ['Over the line', over ? mil(over) : 'Not over'], ['Where it stands', standing(payroll, end) ?? 'Not on file'], ['Next $1M of salary costs', mil(1e6 + taxOnPayroll(payroll + 1e6, end, rep)! - tax)]]} /></div>
    <p className="mt-4 text-sm text-slate-300">{taxRules(end).summary}{taxRules(end).repeater && over > 0 ? ` As a ${rep ? 'first-time' : 'repeater'} team the bill would be ${mil(other)}.` : ''}{match && Math.abs(match.tax - tax) < 2e5 ? ` ${match.name} was billed ${mil(match.tax)}.` : ''}</p>
    {list.length > 0 && taxRules(end).kind === 'brackets' && <table className="mt-4 w-full text-sm"><caption className="mb-1 text-left text-slate-300">How the bill adds up, in steps of {mil(bracketOf(end))}</caption><thead><tr className="text-right text-xs text-slate-400"><th scope="col" className="py-2 text-left font-medium">Amount over the line</th><th scope="col" className="px-2 font-medium">Rate per $1</th><th scope="col" className="font-medium">Tax</th></tr></thead><tbody className="divide-y divide-white/10">{list.map((s) => <tr key={s.from} className="text-right tabular-nums"><th scope="row" className="py-2 text-left font-normal">{s.from ? mil(s.from) : '$0'} to {mil(s.to)}</th><td className="px-2">${s.rate.toFixed(2)}</td><td className="font-medium">{mil(s.tax)}</td></tr>)}</tbody></table>}
    <Note>The formula matches all 34 bills ABO checked from 2022–23 to 2025–26. A real bill uses the payroll on the last day of the regular season.</Note>
  </>} />
}

function Trade({ rosters, presets }: { rosters: RosterPreset[]; presets: Preset[] }) {
  const base = rosters.find((r) => r.abbr === 'NYK') ?? rosters[0], total = (r: RosterPreset) => r.players.reduce((t, p) => t + p[1], 0)
  const [end, setEnd] = useState(NOW_END), [team, setTeam] = useState(base.abbr), [pay, setPay] = useState(total(base)), [out, setOut] = useState(30e6), [back, setBack] = useState(20e6), [rep, setRep] = useState(base.repeater)
  const options = end === NOW_END ? rosters.map((r) => ({ abbr: r.abbr, name: r.name, payroll: total(r), repeater: r.repeater })) : presets.filter((p) => p.end === end)
  const load = (e: number, t: string) => { const o = (e === NOW_END ? rosters.map((r) => ({ abbr: r.abbr, payroll: total(r), repeater: r.repeater })) : presets.filter((p) => p.end === e)), p = o.find((x) => x.abbr === t) ?? o[0]; setEnd(e); if (p) { setTeam(p.abbr); setPay(p.payroll); setRep(p.repeater) } }
  const after = pay - out + back, t0 = taxOnPayroll(pay, end, rep)!, t1 = taxOnPayroll(after, end, rep)!, save = pay + t0 - after - t1, where = standing(after, end), rule = end >= 2025 ? matching(out, where) : null
  return <Split left={<>
    <Season value={end} onChange={(e) => load(e, team)} list={taxEnds} />
    {options.length > 0 && <label className="block min-w-0 text-sm">Team<select value={options.some((o) => o.abbr === team) ? team : ''} onChange={(e) => load(end, e.target.value)} className={field}>{options.map((o) => <option key={o.abbr} value={o.abbr}>{o.name}</option>)}</select></label>}
    <Money label="Payroll before" value={pay} onChange={setPay} max={300} /><Money label="Salary sent out" value={out} onChange={setOut} max={80} /><Money label="Salary taken back" value={back} onChange={setBack} max={80} /><Repeater on={rep} set={setRep} end={end} />
  </>} right={<>
    <Big k={save >= 0 ? 'The team saves' : 'The team pays more by'} v={mil(Math.abs(save))} sub="Salary and tax together, for one full season." />
    <table className="mt-5 w-full text-sm"><caption className="sr-only">Before and after the trade</caption><thead><tr className="text-right text-xs text-slate-400"><th scope="col" className="py-2"><span className="sr-only">Figure</span></th><th scope="col" className="px-2 font-medium">Before</th><th scope="col" className="font-medium">After</th></tr></thead><tbody className="divide-y divide-white/10">{[['Payroll', mil(pay), mil(after)], ['Luxury tax', t0 ? mil(t0) : '$0', t1 ? mil(t1) : '$0'], ['Total cost', mil(pay + t0), mil(after + t1)], ['Standing', standing(pay, end) ?? '', where ?? '']].map(([k, x, y]) => <tr key={k} className="text-right tabular-nums"><th scope="row" className="py-2.5 text-left font-normal text-slate-300">{k}</th><td className="px-2">{x}</td><td className="font-semibold">{y}</td></tr>)}</tbody></table>
    {rule && <p className={`mt-4 rounded-xl p-3 text-sm ${back <= rule.max ? 'bg-emerald-300/10 text-emerald-100' : 'bg-rose-300/10 text-rose-100'}`}>{back <= rule.max ? 'Salary matching looks fine.' : 'This would likely break salary matching.'} The team can take back {rule.rule}, or {mil(rule.max)}.</p>}
    <p className="mt-3 text-sm"><Link className="inline-flex min-h-11 items-center underline underline-offset-4" href="/trades/simulator">Check a real trade, player by player</Link></p>
    <Note>Payrolls use the salaries on file. Released players and incentives can change the true figure, and small trades have looser matching rules.</Note>
  </>} />
}

function Roster({ rosters }: { rosters: RosterPreset[] }) {
  const start = rosters.find((r) => r.abbr === 'NYK') ?? rosters[0]
  const [team, setTeam] = useState(start.abbr), [list, setList] = useState<{ id: number; name: string; pay: number }[]>(() => start.players.map(([name, pay], id) => ({ id, name, pay }))), [rep, setRep] = useState(start.repeater), [end, setEnd] = useState(NOW_END)
  const load = (a: string) => { const r = rosters.find((x) => x.abbr === a)!; setTeam(a); setRep(r.repeater); setEnd(NOW_END); setList(r.players.map(([name, pay], id) => ({ id, name, pay }))) }
  const total = list.reduce((t, p) => t + p.pay, 0), tax = taxOnPayroll(total, end, rep)!, line = lineOf(end)!, was = rosters.find((r) => r.abbr === team)!.players.reduce((t, p) => t + p[1], 0)
  const set = (id: number, pay: number) => setList((l) => l.map((p) => (p.id === id ? { ...p, pay } : p)))
  return <Split left={<>
    <label className="block min-w-0 text-sm">Start from<select value={team} onChange={(e) => load(e.target.value)} className={field}>{rosters.map((r) => <option key={r.abbr} value={r.abbr}>{r.name}</option>)}</select></label>
    <Season value={end} onChange={setEnd} list={taxEnds} label="Rules of" /><Repeater on={rep} set={setRep} end={end} />
    <div className="lg:sticky lg:top-20"><Big k="Roster and tax" v={mil(total + tax)} sub={`${mil(total)} in salary, ${tax ? mil(tax) : '$0'} in tax`} /><div className="mt-4"><Facts cols="" rows={[['Players', String(list.length)], ['Standing', standing(total, end) ?? ''], ['Room to the tax line', total > line.tax! ? `${mil(total - line.tax!)} over` : mil(line.tax! - total)], ['Change from today', total === was ? 'None' : `${total > was ? '+' : '−'}${mil(Math.abs(total - was))}`]]} /></div></div>
  </>} right={<>
    <ul className="divide-y divide-white/10">{list.map((p) => <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 py-2"><input aria-label="Player name" value={p.name} onChange={(e) => setList((l) => l.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)))} className="h-11 min-w-0 rounded-lg bg-transparent px-1 text-base font-medium hover:bg-white/5" /><span className="w-20 text-right font-semibold tabular-nums">{mil(p.pay)}</span><button type="button" aria-label={`Remove ${p.name}`} onClick={() => setList((l) => l.filter((x) => x.id !== p.id))} className="size-11 rounded-lg text-xl text-slate-400 hover:bg-white/10 hover:text-white">×</button><input type="range" aria-label={`${p.name} salary`} min={0} max={70} step={0.1} value={p.pay / 1e6} onChange={(e) => set(p.id, Number(e.target.value) * 1e6)} className="col-span-3 h-8 w-full accent-[var(--team-accent)]" /></li>)}</ul>
    <p className="mt-3 flex flex-wrap gap-3"><button type="button" onClick={() => setList((l) => [...l, { id: Math.max(0, ...l.map((x) => x.id)) + 1, name: 'New player', pay: 10e6 }])} className="min-h-11 rounded-full border border-white/20 px-4 text-sm hover:border-white/50">Add a player</button><button type="button" onClick={() => load(team)} className="min-h-11 rounded-full border border-white/20 px-4 text-sm hover:border-white/50">Start over</button><Link href="/roster-builder" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">Build a full roster under real rules</Link></p>
    <Note>Starts from this season’s salaries on file. Two-way players are not counted.</Note>
  </>} />
}

function Inflation() {
  const [amount, setAmount] = useState(33_140_000), [end, setEnd] = useState(1998), now = toNow(amount, end), cap = toCurrentCapDollars(amount, seasonForEndYear(end)), f = inflationFactor(end)
  return <Split left={<><Money label="Salary" value={amount} onChange={setAmount} max={70} step={0.01} /><Season value={end} onChange={setEnd} /></>} right={<>
    <Big k={`In today’s dollars (${CPI_MONTH})`} v={now === null ? 'No CPI on file' : usd.format(now)} sub={f ? `Prices are ${f.toFixed(2)} times what they were.` : undefined} />
    <div className="mt-5"><Facts rows={[['At the time', usd.format(amount)], ['Share of the cap then', `${((amount / SALARY_CAP[seasonForEndYear(end)]) * 100).toFixed(0)}%`], ['Same share of today’s cap', cap === null ? 'Not on file' : mil(cap)], ['Cap that season', mil(SALARY_CAP[seasonForEndYear(end)])]]} /></div>
    <p className="mt-4 text-sm text-slate-300">Inflation shows what the money would buy now. The cap share shows how big the salary was for a team. The cap has grown much faster than prices.</p><Note>Consumer prices from the U.S. Bureau of Labor Statistics.</Note>
  </>} />
}

type Deal = { name: string; total: number; years: number; start: number }
const DEALS: Deal[] = [{ name: 'Kevin Garnett', total: 126e6, years: 6, start: 1999 }, { name: 'Stephen Curry', total: 201e6, years: 5, start: 2018 }, { name: 'Michael Jordan', total: 33.14e6, years: 1, start: 1998 }, { name: 'Kevin Durant', total: 54.3e6, years: 2, start: 2017 }, { name: 'James Harden’s Thunder offer', total: 55.5e6, years: 4, start: 2014 }, { name: 'Glenn Robinson', total: 68e6, years: 10, start: 1995 }]
function Contracts() {
  const [deals, setDeals] = useState<[Deal, Deal]>([DEALS[0], DEALS[1]])
  const put = (i: number, d: Partial<Deal>) => setDeals((x) => x.map((y, k) => (k === i ? { ...y, ...d } : y)) as [Deal, Deal])
  const facts = (d: Deal) => { const a = d.total / d.years, s = seasonForEndYear(d.start); return { a, now: toNow(a, d.start), share: a / SALARY_CAP[s], cap: toCurrentCapDollars(a, s), s } }
  const [x, y] = deals.map(facts), bigger = x.share === y.share ? null : x.share > y.share ? 0 : 1
  return <><div className="mt-4 grid gap-6 md:grid-cols-2">{deals.map((d, i) => <fieldset key={i} className="grid content-start gap-3 rounded-xl border border-white/15 p-4"><legend className="px-1 text-sm font-semibold">{i ? 'Second contract' : 'First contract'}</legend>
    <label className="block min-w-0 text-sm">Start from<select value={DEALS.findIndex((p) => p.name === d.name)} onChange={(e) => { const p = DEALS[Number(e.target.value)]; put(i, p ?? { name: 'My contract' }) }} className={field}><option value={-1}>My own numbers</option>{DEALS.map((p, k) => <option key={p.name} value={k}>{p.name}, {seasonForEndYear(p.start)}</option>)}</select></label>
    <Money label="Total value" value={d.total} onChange={(n) => put(i, { total: n, name: 'My contract' })} max={350} step={0.5} /><div className="grid grid-cols-2 gap-3"><label className="block min-w-0 text-sm">Years<select value={d.years} onChange={(e) => put(i, { years: Number(e.target.value), name: 'My contract' })} className={field}>{Array.from({ length: 10 }, (_, k) => <option key={k}>{k + 1}</option>)}</select></label><Season value={d.start} onChange={(e) => put(i, { start: e, name: 'My contract' })} label="First season" /></div></fieldset>)}</div>
    <p className="mt-5 text-lg" aria-live="polite">{bigger === null ? 'Both took the same share of the cap.' : <><strong>{deals[bigger].name}</strong> took the bigger share of a team’s cap: {Math.round([x, y][bigger].share * 100)}% against {Math.round([x, y][1 - bigger].share * 100)}%.</>}</p>
    <table className="mt-3 w-full table-fixed text-sm"><caption className="sr-only">The two contracts compared</caption><thead><tr className="text-left"><th scope="col" className="w-[36%] py-2"><span className="sr-only">Figure</span></th>{deals.map((d, i) => <th key={i} scope="col" className="py-2 pr-2 font-semibold">{d.name}</th>)}</tr></thead><tbody className="divide-y divide-white/10">{([['Average per year', (f) => mil(f.a)], ['Per year in today’s dollars', (f) => (f.now === null ? 'No CPI on file' : mil(f.now))], ['Share of the first season’s cap', (f) => `${(f.share * 100).toFixed(0)}%`], ['Same share of today’s cap', (f) => (f.cap === null ? 'Not on file' : mil(f.cap))]] as [string, (f: ReturnType<typeof facts>) => string][]).map(([k, g]) => <tr key={k}><th scope="row" className="py-2.5 pr-2 text-left font-normal text-slate-300">{k}</th><td className="py-2.5 font-medium tabular-nums">{g(x)}</td><td className="py-2.5 font-medium tabular-nums">{g(y)}</td></tr>)}</tbody></table>
    <Note>Uses the average yearly value against the first season’s cap and prices. Real contracts rise or fall each year.</Note></>
}

function Efficiency({ champions }: { champions: Bench[] }) {
  const [pay, setPay] = useState(206.8e6), [tax, setTax] = useState(176.9e6), [wins, setWins] = useState(46), [games, setGames] = useState(82), [end, setEnd] = useState(2024), w = Math.min(wins, games), r = perWin(pay + tax, w, games, end), sorted = useMemo(() => [...champions].sort((a, b) => a.capPerWin - b.capPerWin), [champions])
  const better = r?.capShare != null ? sorted.filter((c) => c.capPerWin < r.capShare!).length : 0, near = r?.capShare != null ? [...sorted].sort((a, b) => Math.abs(a.capPerWin - r.capShare!) - Math.abs(b.capPerWin - r.capShare!))[0] : null
  return <Split left={<><Season value={end} onChange={setEnd} /><Money label="Payroll" value={pay} onChange={setPay} max={260} /><Money label="Luxury tax" value={tax} onChange={setTax} max={200} /><label className="block text-sm">Wins: <strong className="tabular-nums">{w}</strong><input type="range" min={1} max={games} value={w} onChange={(e) => setWins(Number(e.target.value))} className="mt-1 h-11 w-full accent-[var(--team-accent)]" /></label><label className="block w-40 text-sm">Games in the season<select value={games} onChange={(e) => setGames(Number(e.target.value))} className={field}>{[82, 72, 66, 50].map((g) => <option key={g}>{g}</option>)}</select></label></>} right={r && <>
    <Big k="Cost per win" v={mil(r.each)} sub={`${mil(toNow(r.each, end) ?? 0)} in today’s dollars`} />
    <div className="mt-5"><Facts rows={[['Cap spent per win', `${(r.capShare! * 100).toFixed(2)}%`], ['Total cost', mil(pay + tax)], ['Salary caps spent', ((pay + tax) / SALARY_CAP[seasonForEndYear(end)]).toFixed(2)], ['Win rate', `${((w / games) * 100).toFixed(0)}%`]]} /></div>
    <p className="mt-4 text-sm text-slate-300">{better} of the last {champions.length} champions were more efficient than this. The closest is {near?.season} {near?.team}, at {((near?.capPerWin ?? 0) * 100).toFixed(2)}%.</p>
    <p className="mt-2 text-sm"><Link className="inline-flex min-h-11 items-center underline underline-offset-4" href="/financial-history/champions">Every champion ranked</Link></p><Note>Starts from Golden State in 2023–24, which won 46 games. Lower is better. Short seasons are scaled to 82 games.</Note>
  </>} />
}

export function Calculators({ presets, rosters, champions }: CalcProps) {
  const [tool, setTool] = useState<Tool>('tax'), [start, setStart] = useState<{ end?: number; payroll?: number; repeater?: boolean } | null>(null)
  useEffect(() => { const q = new URLSearchParams(window.location.search), t = q.get('tool') as Tool, end = Number(q.get('season')), payroll = Number(q.get('payroll')); if (TOOLS.some((x) => x[0] === t)) setTool(t); setStart(taxEnds.includes(end) && payroll > 0 && payroll < 2e9 ? { end, payroll, repeater: q.get('repeater') === '1' } : {}) }, [])
  const pick = (t: Tool) => { setTool(t); window.history.replaceState(null, '', `${window.location.pathname}?tool=${t}`) }
  return <section className={panel} aria-label="Calculator"><Tabs tabs={TOOLS} value={tool} onChange={pick} label="Calculators" />
    {tool === 'tax' && (start ? <Tax presets={presets} start={start} /> : <p className="mt-4 text-sm text-slate-400">Loading…</p>)}{tool === 'trade' && <Trade rosters={rosters} presets={presets} />}{tool === 'roster' && <Roster rosters={rosters} />}{tool === 'inflation' && <Inflation />}{tool === 'contracts' && <Contracts />}{tool === 'efficiency' && <Efficiency champions={champions} />}
  </section>
}
