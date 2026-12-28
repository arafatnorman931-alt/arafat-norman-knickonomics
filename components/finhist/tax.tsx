'use client'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { DataBadge } from '@/components/data-badge'
import { TeamLogo } from '@/components/media'
import { SeasonBars } from '@/components/finhist/charts'
import { SERIES } from '@/lib/finhist/colors'
import { Facts, Sources } from '@/components/finhist/shell'
import { Tabs, field, mil, panel, pill } from '@/components/salary/parts'
import { toNow } from '@/lib/cpi'
import type { Source } from '@/lib/data-labels'
import type { SeasonTotal, TeamTotal } from '@/lib/finhist/tax'

/** [end year, team, name then, payroll, over, tax, repeater, precision, result, source index, note] */
export type Slim = [number, string, string, number, number, number, 0 | 1, 'Exact' | 'Rounded' | 'Worked out', string | null, number, string | null]
type View = 'season' | 'team' | 'all'
type Props = { rows: Slim[]; totals: SeasonTotal[]; teams: TeamTotal[]; sources: Source[]; colors: Record<string, string>; owners: Record<string, string> }
const hyphen = (s: string) => s.replace(/[-–]/g, '–')

function Bill({ r, t, rank, of, color, sources, owner, lead }: { r: Slim; t: SeasonTotal; rank: number; of: number; color: string; sources: Source[]; owner: string; lead: 'team' | 'season' }) {
  const [end, abbr, team, payroll, over, tax, repeat, precision, result, si, note] = r
  return (
    <li><details className="group">
      <summary className="relative flex min-h-16 cursor-pointer list-none items-center gap-3 border-l-4 py-2 pl-2 hover:bg-white/5 [&::-webkit-details-marker]:hidden" style={{ borderLeftColor: color }}>
        <span className="w-6 shrink-0 text-right text-sm tabular-nums text-slate-400">{rank}</span>{lead === 'team' && <TeamLogo team={abbr} size={32} />}
        <span className="min-w-0 flex-1"><span className="block font-medium leading-tight">{lead === 'team' ? team : t.season}</span><span className="block text-xs text-slate-400">{[`Payroll ${mil(payroll)}`, repeat && tax ? 'repeater' : '', result ?? ''].filter(Boolean).join(' · ')}</span>
          <span aria-hidden="true" className="mt-1 block h-1.5 rounded-full bg-white/10"><span className="block h-full rounded-full" style={{ width: `${of ? (tax / of) * 100 : 0}%`, background: color }} /></span></span>
        <span className="shrink-0 text-right"><span className="block text-lg font-semibold tabular-nums">{tax ? mil(tax) : '$0'}</span><span className="block text-xs text-slate-400">tax</span></span>
        <span aria-hidden="true" className="shrink-0 text-slate-400 transition-transform group-open:rotate-90 motion-reduce:transition-none">›</span>
      </summary>
      <div className="pb-5 pl-9 pt-2">
        <Facts rows={[['Salary cap', mil(t.cap)], ['Tax line', t.line ? mil(t.line) : 'None'], ['Over the line', tax ? mil(over) : 'Not over'], ['Tax rate used', !tax ? 'None' : repeat ? 'Repeater' : 'Standard'], ['Payroll and tax', mil(payroll + tax)], ['In today’s dollars', mil(toNow(payroll + tax, end)!)], ['Season result', result ?? 'No title'], ['Owner today', owner]]} />
        {note && <p className="mt-3 text-sm text-slate-300">{note}</p>}
        <p className="mt-3 flex flex-wrap items-center gap-2"><DataBadge label={precision === 'Worked out' ? 'Calculated' : 'Reported'} /><span className="text-xs text-slate-400">{tax ? (precision === 'Exact' ? 'Bill shown to the dollar in the source.' : precision === 'Rounded' ? 'Bill rounded in the source.' : 'Bill worked out from published season and team totals.') : 'No bill was reported for this team.'}</span></p>
        {tax > 0 && <Sources list={[sources[si]]} className="mt-1" />}
        <p className="mt-2 flex flex-wrap gap-x-5 text-sm"><Link className="inline-flex min-h-11 items-center underline underline-offset-4" href={`/financial-history/calculators?tool=tax&season=${end}&payroll=${Math.round((t.line ?? 0) + over)}&repeater=${repeat}`}>Change this payroll</Link>{result === 'Champion' && <Link className="inline-flex min-h-11 items-center underline underline-offset-4" href={`/champions?season=${encodeURIComponent(t.season)}`}>See the roster</Link>}</p>
      </div>
    </details></li>
  )
}

export function TaxHistory({ rows, totals, teams, sources, colors, owners }: Props) {
  const [view, setView] = useState<View>('season'), [season, setSeason] = useState(totals[0].season), [team, setTeam] = useState('GSW'), [everyone, setEveryone] = useState(false), [least, setLeast] = useState(false)
  useEffect(() => { const q = new URLSearchParams(window.location.search), s = hyphen(q.get('season') ?? ''), t = q.get('team')?.toUpperCase(); if (totals.some((x) => x.season === s)) { setSeason(s); setView('season') } else if (t && teams.some((x) => x.abbr === t)) { setTeam(t); setView('team') } else if (q.get('view') === 'all') setView('all') }, [totals, teams])
  const save = (q: string) => window.history.replaceState(null, '', window.location.pathname + q)
  const pickSeason = (s: string) => { setSeason(s); setView('season'); save(`?season=${s}`) }, pickTeam = (t: string) => { setTeam(t); setView('team'); save(`?team=${t}`) }
  const byEnd = useMemo(() => new Map(totals.map((t) => [t.end, t])), [totals]), now = totals.find((t) => t.season === season)!, club = teams.find((t) => t.abbr === team)!
  const inSeason = useMemo(() => rows.filter((r) => r[0] === now.end && (everyone || r[5] > 0)).sort((a, b) => (least ? a[5] - b[5] || a[3] - b[3] : b[5] - a[5] || b[3] - a[3])), [rows, now, everyone, least])
  const ofTeam = useMemo(() => rows.filter((r) => r[1] === team).sort((a, b) => b[0] - a[0]), [rows, team])
  const order = useMemo(() => (least ? [...teams].reverse() : teams), [teams, least])
  const most = <label className="block w-44 text-sm">Order<select value={least ? 'l' : 'm'} onChange={(e) => setLeast(e.target.value === 'l')} className={field}><option value="m">Most tax first</option><option value="l">Least tax first</option></select></label>
  return (
    <div className="grid gap-6">
      <section className={panel} aria-labelledby="tt-h">
        <h2 id="tt-h" className="text-xl font-semibold" style={{ color: 'var(--team-accent)' }}>Tax paid by the whole league</h2>
        <p className="mt-1 text-sm text-slate-300">Tap a bar to open that season.</p>
        <div className="mt-3"><SeasonBars data={[...totals].reverse().map((t) => ({ season: t.season, total: t.total, who: t.payers ? `(${t.payers} teams)` : '(no payers)' }))} series={[{ key: 'total', name: 'Tax paid', color: SERIES[0] }]} colorOf={(i) => ([...totals].reverse()[i].season === season && view === 'season' ? SERIES[1] : SERIES[0])} onPick={pickSeason} label="Luxury tax paid by all teams, by season" /></div>
      </section>
      <section className={panel} aria-labelledby="tl-h">
        <h2 id="tl-h" className="sr-only">Luxury tax database</h2>
        <Tabs tabs={[['season', 'One season'], ['team', 'One team'], ['all', 'All-time ranking']]} value={view} onChange={(v) => { setView(v); save(v === 'season' ? '' : v === 'team' ? `?team=${team}` : '?view=all') }} label="Tax views" />
        {view === 'season' && <>
          <div className="mt-4 flex flex-wrap items-end gap-3"><label className="block w-40 text-sm">Season<select value={season} onChange={(e) => pickSeason(e.target.value)} className={field}>{totals.map((t) => <option key={t.end}>{t.season}</option>)}</select></label>{most}<button type="button" aria-pressed={everyone} onClick={() => setEveryone(!everyone)} className={pill(everyone)}>Show teams that paid nothing</button></div>
          <p className="mt-4 text-lg">{now.payers ? <><strong>{now.payers} teams</strong> paid <strong>{mil(now.total)}</strong>, or {mil(now.now)} in today’s dollars.</> : 'No team paid. League-wide pay stayed under the trigger.'}</p>
          <p className="mt-1 text-sm text-slate-300">{now.rule}{now.share ? ` Half the pool, split among ${now.teams - now.payers} teams, comes to about ${mil(now.share)} each.` : ''}</p>
          <ol className="mt-3 divide-y divide-white/10">{inSeason.map((r, i) => <Bill key={r[1]} r={r} t={now} rank={least ? inSeason.length - i : i + 1} of={now.mostTax} color={colors[r[1]]} sources={sources} owner={owners[r[1]]} lead="team" />)}</ol>
        </>}
        {view === 'team' && <>
          <label className="mt-4 block max-w-72 text-sm">Team<select value={team} onChange={(e) => pickTeam(e.target.value)} className={field}>{[...teams].sort((a, b) => a.name.localeCompare(b.name)).map((t) => <option key={t.abbr} value={t.abbr}>{t.name}</option>)}</select></label>
          <p className="mt-4 text-lg">{club.total ? <><strong>{mil(club.total)}</strong> over {club.seasons} seasons. Largest: {mil(club.biggest)} in {club.biggestSeason}.</> : 'Has never paid the luxury tax.'}</p>
          <div className="mt-3"><SeasonBars data={[...ofTeam].reverse().map((r) => ({ season: byEnd.get(r[0])!.season, pay: r[3], tax: r[5] }))} series={[{ key: 'pay', name: 'Payroll', color: SERIES[0] }, { key: 'tax', name: 'Luxury tax', color: SERIES[1] }]} label={`${club.name} payroll and luxury tax by season`} onPick={pickSeason} /></div>
          <ol className="mt-3 divide-y divide-white/10">{ofTeam.map((r, i) => <Bill key={r[0]} r={r} t={byEnd.get(r[0])!} rank={i + 1} of={club.biggest} color={colors[team]} sources={sources} owner={owners[team]} lead="season" />)}</ol>
        </>}
        {view === 'all' && <>
          <div className="mt-4">{most}</div>
          <ol className="mt-3 divide-y divide-white/10">{order.map((t) => (
            <li key={t.abbr}><button type="button" onClick={() => pickTeam(t.abbr)} className="flex min-h-16 w-full items-center gap-3 border-l-4 py-2 pl-2 text-left hover:bg-white/5" style={{ borderLeftColor: colors[t.abbr] }}>
              <span className="w-6 shrink-0 text-right text-sm tabular-nums text-slate-400">{teams.indexOf(t) + 1}</span><TeamLogo team={t.abbr} size={32} />
              <span className="min-w-0 flex-1"><span className="block font-medium leading-tight">{t.name}</span><span className="block text-xs text-slate-400">{t.seasons ? `${t.seasons} seasons${t.titles ? ` · won ${t.titles} of them` : ''}` : 'Never paid'}</span><span aria-hidden="true" className="mt-1 block h-1.5 rounded-full bg-white/10"><span className="block h-full rounded-full" style={{ width: `${(t.total / teams[0].total) * 100}%`, background: colors[t.abbr] }} /></span></span>
              <span className="shrink-0 text-right"><span className="block text-lg font-semibold tabular-nums">{t.total ? mil(t.total) : '$0'}</span>{t.total > 0 && <span className="block text-xs text-sky-300">{mil(t.now)} now</span>}</span><span aria-hidden="true" className="text-slate-400">›</span>
            </button></li>))}</ol>
        </>}
      </section>
    </div>
  )
}
