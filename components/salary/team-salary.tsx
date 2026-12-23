'use client'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { DataBadge, SourceLink } from '@/components/data-badge'
import { TeamLogo } from '@/components/media'
import { Tabs, WorthFacts, field, mil, panel, pct, readView, signed, tone, writeView } from '@/components/salary/parts'
import type { Source } from '@/lib/data-labels'
import type { Group, TeamRow, TitleRow } from '@/lib/salary/data'

type View = 'payroll' | 'efficiency' | 'wins' | 'titles' | 'split'
const VIEWS: [View, string][] = [['payroll', 'Biggest payrolls'], ['efficiency', 'Best value for payroll'], ['wins', 'Cost of winning'], ['titles', 'Price of a championship'], ['split', 'Where the money goes']]
const GROUP: Record<Group['key'], string> = { starters: '#3987e5', bench: '#d95926', out: '#c9a227', idle: '#8b7fd6', shared: '#64748b' }
type TitleSort = 'cap' | 'payroll' | 'today' | 'perWin' | 'season'
export type TeamSalaryProps = { teams: TeamRow[]; titles: TitleRow[]; names: Record<string, string>; colors: Record<string, string>; meta: { season: string; payAsOf: string; paySource: Source; taxSource: Source; standingsAt: string | null } }

export function TeamSalary({ teams, titles, names, colors, meta }: TeamSalaryProps) {
  const [view, setView] = useState<View>('payroll')
  const [team, setTeam] = useState('NYK')
  const [worst, setWorst] = useState(false)
  const [sort, setSort] = useState<TitleSort>('cap')
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('team')?.toUpperCase()
    if (t && names[t]) { setTeam(t); setView('split') } else { const v = readView(VIEWS.map((x) => x[0])); if (v) setView(v) }
  }, [names])
  const pick = (v: View) => { setView(v); writeView(v, 'payroll') }
  const openTeam = (t: string) => { setTeam(t); pick('split'); window.scrollTo({ top: 0 }) }
  const list = useMemo(() => {
    if (view === 'efficiency') return teams.filter((t) => t.worth).sort((a, b) => (worst ? -1 : 1) * (b.worth!.index - a.worth!.index))
    if (view === 'wins') return teams.filter((t) => t.perWin !== null).sort((a, b) => (worst ? -1 : 1) * (a.perWin! - b.perWin!))
    return teams
  }, [teams, view, worst])
  const won = useMemo(() => [...titles].sort((a, b) => (sort !== 'season' && a.full !== b.full ? Number(b.full) - Number(a.full) : sort === 'season' ? Number(b.season.slice(0, 4)) - Number(a.season.slice(0, 4)) : a[sort] - b[sort])), [titles, sort])
  const intro: Record<View, string> = {
    payroll: `All 30 teams, ${meta.season}, highest payroll first.`, efficiency: 'Winning compared with payroll. Half of the estimate uses the record and half uses points scored and allowed.',
    wins: 'Payroll for the games played so far, divided by wins. Lower is cheaper.', titles: 'What each of the last 30 champions paid its players, fairly compared across eras.', split: 'How one team’s salaries divide up. Every player is counted once.',
  }
  const current = teams.find((t) => t.team === team)!
  return (
    <div className="grid gap-6">
      <Link href="/roster-builder" className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-[var(--team-accent)] bg-slate-950/80 px-5 py-3 hover:bg-slate-900"><span><span className="block font-semibold">Build Your Own Roster</span><span className="block text-sm text-slate-300">Play the cap, or run a real team under real rules</span></span><span aria-hidden="true">›</span></Link>
      <Tabs tabs={VIEWS} value={view} onChange={pick} label="Team salary views" />
      <section className={panel} aria-labelledby="ts-h">
        <h2 id="ts-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>{VIEWS.find((v) => v[0] === view)![1]}</h2>
        <p className="mt-1 text-sm text-slate-300">{intro[view]}</p>
        {(view === 'efficiency' || view === 'wins') && <label className="mt-3 block max-w-52 text-sm">Order<select value={worst ? 'w' : 'b'} onChange={(e) => setWorst(e.target.value === 'w')} className={field}><option value="b">{view === 'wins' ? 'Cheapest first' : 'Best first'}</option><option value="w">{view === 'wins' ? 'Most expensive first' : 'Lowest first'}</option></select></label>}
        {view === 'titles' ? <Titles rows={won} sort={sort} setSort={setSort} colors={colors} /> : view === 'split' ? <Split t={current} teams={teams} names={names} setTeam={setTeam} color={colors[team]} /> : !list.length ? <p className="mt-3 text-sm text-slate-300">Standings are not loaded, so nothing is ranked.</p> : (
          <ol className="mt-3 divide-y divide-white/10">{list.map((t, i) => {
            const main = view === 'payroll' ? mil(t.payroll) : view === 'efficiency' ? t.worth!.index.toFixed(1) : mil(t.perWin!)
            const sub = view === 'payroll' ? t.status : view === 'efficiency' ? t.worth!.tier : 'per win'
            return (
              <li key={t.team}><details className="group">
                <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 border-l-4 py-2 pl-2 hover:bg-white/5 [&::-webkit-details-marker]:hidden" style={{ borderLeftColor: colors[t.team] }}>
                  <span className="w-6 shrink-0 text-right text-sm tabular-nums text-slate-400">{view === 'payroll' ? t.rank : i + 1}</span><TeamLogo team={t.team} size={32} />
                  <span className="min-w-0 flex-1"><span className="block font-medium leading-tight">{names[t.team]}</span><span className="block text-xs text-slate-400">{t.w}-{t.l}{view === 'payroll' ? ` · ${pct(t.capUsed * 100, 0)} of cap` : ` · Payroll ${mil(t.payroll)}`}</span></span>
                  <span className="shrink-0 text-right"><span className={`block text-lg font-semibold tabular-nums ${view === 'efficiency' ? tone(t.worth!, t.payroll) : ''}`}>{main}</span><span className="block text-xs text-slate-400">{sub}</span></span>
                  <span aria-hidden="true" className="shrink-0 text-slate-400 transition-transform group-open:rotate-90 motion-reduce:transition-none">›</span>
                </summary>
                <div className="pb-5 pl-9 pt-1 text-sm">
                  {view !== 'payroll' && t.worth && <WorthFacts w={t.worth} pay={t.payroll} payLabel="Payroll" />}
                  {view !== 'payroll' && t.winRank && <p className="mt-3 text-slate-300">{t.team} ranks {t.rank} in payroll and {t.winRank} in winning percentage. It scores {t.ppg.toFixed(1)} points a game and allows {t.opp.toFixed(1)}.</p>}
                  {view === 'payroll' && <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">{([['Projected luxury tax', t.tax ? mil(t.tax) : '$0'], ['Under or over the cap', signed(t.room.cap)], ['Room to the tax line', signed(t.room.tax)], ['Room to the first apron', signed(t.room.apron1)], ['Room to the second apron', signed(t.room.apron2)], ['Payroll figure used', t.basis], ['Released-player pay', 'Not on file'], ['Future guarantees', 'Not on file']] as const).map(([k, v]) => <div key={k}><dt className="text-xs text-slate-400">{k}</dt><dd className={v === 'Not on file' ? 'text-slate-500' : 'font-medium tabular-nums'}>{v}</dd></div>)}</dl>}
                  {t.high > t.low && <p className="mt-2 text-xs text-amber-200">Listed salaries run from {mil(t.low)} to {mil(t.high)} because another team pays part of a contract.</p>}
                  <p className="mt-3 text-slate-300">Highest paid: {t.top.map((p, k) => <span key={p.name}>{k ? ', ' : ''}{p.id ? <Link className="underline underline-offset-4" href={`/player/${p.id}`}>{p.name}</Link> : p.name} ({mil(p.salary)})</span>)}</p>
                  <p className="mt-3 flex flex-wrap gap-4"><button type="button" onClick={() => openTeam(t.team)} className="min-h-9 underline underline-offset-4">Where the money goes</button><Link className="inline-flex min-h-9 items-center underline underline-offset-4" href={`/finances?team=${t.team}`}>Team finances</Link></p>
                </div>
              </details></li>
            )
          })}</ol>
        )}
        <p className="mt-4 text-xs text-slate-400">{view === 'titles' ? <>Salaries come from each title team’s page on the <a className="underline" href="/champions">Champions</a> page, with sources there. Luxury tax is not included here.</> : <>Salaries: <SourceLink {...meta.paySource} />, listed {meta.payAsOf}. Tax: <SourceLink {...meta.taxSource} />. Records: BALLDONTLIE{meta.standingsAt ? `, updated ${meta.standingsAt.slice(0, 10)}` : ''}. {view === 'efficiency' && 'Regular season only; the playoffs start in April. '}<a className="underline" href="/methodology#salary-value">How the estimates work</a>.</>}</p>
      </section>
    </div>
  )
}

function Titles({ rows, sort, setSort, colors }: { rows: TitleRow[]; sort: TitleSort; setSort: (s: TitleSort) => void; colors: Record<string, string> }) {
  const max = Math.max(...rows.map((r) => r.cap))
  return <>
    <label className="mt-3 block max-w-72 text-sm">Order by<select value={sort} onChange={(e) => setSort(e.target.value as TitleSort)} className={field}><option value="cap">Cheapest, as a share of the cap</option><option value="perWin">Cheapest per win, in today’s cap</option><option value="payroll">Lowest payroll at the time</option><option value="today">Lowest payroll in 2026 dollars</option><option value="season">Newest first</option></select></label>
    <p className="mt-3 text-sm text-slate-300">{rows.filter((r) => r.full).length} title teams have every salary on file and are ranked. The rest come after them, unranked, because missing salaries make a team look cheaper than it was.</p>
    <ol className="mt-3 divide-y divide-white/10">{rows.map((r, i) => (
      <li key={r.season} className="border-l-4 py-3 pl-3 text-sm" style={{ borderLeftColor: colors[r.abbr] }}>
        <div className="flex items-center gap-3"><span className="w-6 text-right tabular-nums text-slate-400">{sort === 'season' || r.full ? i + 1 : '–'}</span><TeamLogo team={r.abbr} size={32} /><span className="min-w-0 flex-1"><Link className="font-medium underline decoration-white/30 underline-offset-4" href={`/champions?season=${encodeURIComponent(r.season)}`}>{r.season} {r.team}</Link><span className="block text-xs text-slate-400">{r.w}-{r.l}, {r.pw}-{r.pl} in the playoffs. Finals: {r.finals}</span></span></div>
        <div className="mt-2 pl-9"><div className="h-2 rounded-full bg-white/10" aria-hidden="true"><span className="block h-full rounded-full bg-[#3987e5]" style={{ width: `${(r.cap / max) * 100}%` }} /></div>
          <dl className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-5">{([['Payroll', mil(r.payroll)], ['Share of the cap', pct(r.cap * 100, 0)], ['In 2026 dollars', mil(r.today)], ['Per win, today’s cap', mil(r.perWin)], ['Per playoff win, today’s cap', mil(r.perPlayoffWin)]] as const).map(([k, v]) => <div key={k}><dt className="text-xs text-slate-400">{k}</dt><dd className="font-medium tabular-nums">{v}</dd></div>)}</dl>
          {!r.full && <p className="mt-2 text-xs text-amber-200">Incomplete: {r.missing} {r.missing === 1 ? 'salary is' : 'salaries are'} missing, so the real cost was higher. Not ranked.</p>}
          {r.note && <p className="mt-1 text-xs text-slate-400">{r.note}.</p>}</div>
      </li>
    ))}</ol>
    <p className="mt-3 text-xs text-slate-400"><DataBadge label="Estimated" /> “Today’s cap” applies each team’s share of its own salary cap to the current cap.</p>
  </>
}

function Split({ t, teams, names, setTeam, color }: { t: TeamRow; teams: TeamRow[]; names: Record<string, string>; setTeam: (t: string) => void; color: string }) {
  return <>
    <label className="mt-3 block max-w-sm text-sm">Team<select value={t.team} onChange={(e) => setTeam(e.target.value)} className={field}>{[...teams].sort((a, b) => names[a.team].localeCompare(names[b.team])).map((x) => <option key={x.team} value={x.team}>{names[x.team]}</option>)}</select></label>
    <div className="mt-4 flex items-center gap-3 border-l-4 pl-3" style={{ borderColor: color }}><TeamLogo team={t.team} size={44} /><div><p className="text-2xl font-bold tabular-nums">{mil(t.high)}</p><p className="text-xs text-slate-400">in listed salaries. Highest-paid player: {pct(t.top1 * 100, 0)}. Top three: {pct(t.top3 * 100, 0)}.</p></div></div>
    <div className="mt-4 flex h-5 gap-0.5" role="img" aria-label={t.groups.map((g) => `${g.label} ${pct((g.amount / t.high) * 100, 0)}`).join(', ')}>{t.groups.map((g) => <span key={g.key} className="h-full rounded-sm" style={{ width: `${(g.amount / t.high) * 100}%`, background: GROUP[g.key] }} />)}</div>
    <div className="mt-4 grid gap-4 md:grid-cols-2">{t.groups.map((g) => (
      <div key={g.key}><h3 className="flex items-center gap-2 font-semibold"><span className="size-3 rounded-sm" style={{ background: GROUP[g.key] }} />{g.label}<span className="ml-auto tabular-nums">{mil(g.amount)} · {pct((g.amount / t.high) * 100, 0)}</span></h3>
        <ul className="mt-1 divide-y divide-white/5 text-sm">{g.players.map((p) => <li key={p.name} className="flex justify-between gap-3 py-1.5">{p.id ? <Link className="underline decoration-white/30 underline-offset-4" href={`/player/${p.id}`}>{p.name}</Link> : p.name}<span className="tabular-nums text-slate-300">{mil(p.salary)}</span></li>)}</ul></div>
    ))}</div>
    <p className="mt-3 text-xs text-slate-400">A starter has started at least half his games. “Injured and out” follows the injury report on file. {t.groups.some((g) => g.key === 'shared') && 'Players paid by two teams are shown at full salary because the split is not on file. '}Money owed to released players is mostly not on file.</p>
  </>
}
