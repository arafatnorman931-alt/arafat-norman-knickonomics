'use client'
import { useMemo, useState } from 'react'
import { PlayerHeadshot } from '@/components/media'
import { KINDS, KIND_LABEL, THRESHOLDS, fmtPct, pctOf, type Kind } from '@/lib/shooting/core'
import type { ScanRow } from '@/lib/shooting/archive-scan'
import { franchiseAbbr } from '@/lib/media'

type Meta = { scanned: number; qualifiedThen: number; qualifiedToday: number; from: string; to: string }
const field = 'mt-1 block h-11 w-full min-w-0 rounded-lg border border-white/20 bg-slate-950 px-2 text-base'
const ERAS: [string, string, number, number][] = [['', 'All seasons', 0, 9999], ['80s', '1979–80 to 1988–89', 1980, 1989], ['90s', '1989–90 to 1998–99', 1990, 1999], ['00s', '1999–00 to 2009–10', 2000, 2010], ['10s', '2010–11 to 2019–20', 2011, 2020], ['20s', '2020–21 on', 2021, 9999]]
const PAGE = 15
const n = (x: number) => x.toLocaleString('en-US')

export function FullHistory({ rows, meta, source }: { rows: ScanRow[]; meta: Meta; source: { label: string; url: string } }) {
  const [rule, setRule] = useState<'then' | 'today'>('then')
  const [show, setShow] = useState<'near' | 'club' | 'volume'>('near')
  const [era, setEra] = useState(''), [pos, setPos] = useState(''), [missed, setMissed] = useState<'' | Kind>(''), [once, setOnce] = useState(false)
  const [limit, setLimit] = useState(PAGE)
  const count = (f: (r: ScanRow) => boolean) => rows.filter(f).length
  const club = count((r) => r.hit && r[rule]), near = count((r) => !r.hit && r[rule]), volume = count((r) => r.hit && !r[rule])
  const lost = rows.filter((r) => r.hit && r.then && !r.today)
  const list = useMemo(() => {
    const e = ERAS.find((x) => x[0] === era)!
    const found = rows.filter((r) => (show === 'near' ? !r.hit && r[rule] : show === 'club' ? r.hit && r[rule] : r.hit && !r[rule]) && r.end >= e[2] && r.end <= e[3] && (!pos || r.pos === pos) && (show !== 'near' || !missed || (r.by[missed] > 0 && KINDS.every((k) => k === missed || r.by[k] === 0))))
    const seen = new Set<string>()
    return once ? found.filter((r) => !seen.has(r.id) && seen.add(r.id)) : found
  }, [rows, rule, show, era, pos, missed, once])
  const tab = (on: boolean) => `min-h-11 rounded-full border px-4 text-sm ${on ? 'border-white bg-white/15 font-semibold' : 'border-white/20 hover:border-white/50'}`
  const choose = (f: () => void) => { f(); setLimit(PAGE) }

  return (
    <section id="all-shooters" aria-labelledby="all-shooters-h" className="scroll-mt-28 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6">
      <h2 id="all-shooters-h" className="text-xl font-semibold md:text-2xl">Every shooter, {meta.from} to {meta.to}</h2>
      <p className="mt-2 max-w-3xl text-sm text-slate-300">All {n(meta.scanned)} player seasons in that span were checked. {n(rule === 'then' ? meta.qualifiedThen : meta.qualifiedToday)} had enough made shots to qualify, and {club} of those reached 50–40–90.</p>
      <fieldset className="mt-4"><legend className="text-sm text-slate-300">Made shots needed</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" aria-pressed={rule === 'then'} onClick={() => choose(() => setRule('then'))} className={tab(rule === 'then')}>Rules at the time</button>
          <button type="button" aria-pressed={rule === 'today'} onClick={() => choose(() => setRule('today'))} className={tab(rule === 'today')}>Today’s rules</button>
        </div>
      </fieldset>
      {rule === 'today' && lost.length > 0 && <p className="mt-3 text-sm text-slate-300">{lost.map((r) => `${r.name}’s ${r.season} season (${r.tp} threes)`).join(' and ')} counted under the rules at the time and stays official, but would not have enough threes today.</p>}
      <div role="group" aria-label="Which seasons to list" className="mt-5 flex flex-wrap gap-2 border-t border-white/15 pt-5">
        {([['near', `Near misses (${near})`], ['club', `Reached it (${club})`], ['volume', `Too few makes (${volume})`]] as const).map(([k, text]) => <button key={k} type="button" aria-pressed={show === k} onClick={() => choose(() => setShow(k))} className={tab(show === k)}>{text}</button>)}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <label className="text-sm">Era<select value={era} onChange={(e) => choose(() => setEra(e.target.value))} className={field}>{ERAS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
        <label className="text-sm">Position<select value={pos} onChange={(e) => choose(() => setPos(e.target.value))} className={field}><option value="">All</option><option value="G">Guard</option><option value="F">Forward</option><option value="C">Center</option></select></label>
        {show === 'near' && <label className="text-sm">Missed only on<select value={missed} onChange={(e) => choose(() => setMissed(e.target.value as '' | Kind))} className={field}><option value="">Any</option><option value="fg">Field goals</option><option value="tp">Threes</option><option value="ft">Free throws</option></select></label>}
        <label className="flex min-h-11 items-center gap-2 self-end text-sm"><input type="checkbox" checked={once} onChange={(e) => choose(() => setOnce(e.target.checked))} className="size-5 accent-[var(--team-accent)]" />Best season per player</label>
      </div>
      <p role="status" className="mt-4 text-sm text-slate-300">{list.length} {list.length === 1 ? 'season' : 'seasons'}{show === 'near' ? ', closest first. Points short adds up the gaps in all three percentages.' : show === 'volume' ? '. The percentages were there, but not the made shots.' : '.'}</p>
      {list.length === 0 ? <p className="mt-3 rounded-xl border border-white/15 p-5 text-slate-300">No season matches these filters.</p> : (
        <ol className="mt-3 divide-y divide-white/10">{list.slice(0, limit).map((r, i) => (
          <li key={`${r.id}|${r.end}`} className="grid gap-3 py-3 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.6fr)_7.5rem] md:items-center">
            <a href={`/player/${r.id}`} className="flex min-h-11 items-center gap-3 hover:underline"><span className="w-6 shrink-0 text-right text-sm tabular-nums text-slate-400">{i + 1}</span><PlayerHeadshot id={`nba-${r.id}`} name={r.name} team={franchiseAbbr(r.team) ?? undefined} size={40} /><span className="min-w-0"><span className="block font-medium leading-tight">{r.name}</span><span className="block text-xs text-slate-400">{r.season} · {r.team === 'TOT' ? 'Multiple teams' : r.team} · {r.g} games</span></span></a>
            <dl className="grid grid-cols-3 gap-2 pl-9 text-sm md:pl-0">{KINDS.map((k) => { const at = ({ fg: r.fga, tp: r.tpa, ft: r.fta })[k]; const ok = r.by[k] === 0; return (
              <div key={k}><dt className="text-xs text-slate-400">{KIND_LABEL[k]}</dt><dd><span className={`font-semibold tabular-nums ${ok ? 'text-white' : 'text-amber-300'}`}>{fmtPct(pctOf(r, k))}</span><span className="block text-xs tabular-nums text-slate-400">{r[k]} of {at}</span>{!ok && <span className="block text-xs text-amber-200">{r.by[k].toFixed(1)} short of {fmtPct(THRESHOLDS[k])}</span>}</dd></div>) })}</dl>
            <p className="pl-9 text-sm md:pl-0 md:text-right">{r.hit ? <span className="text-slate-300">{r.then ? 'Official' : 'Not official'}</span> : <><span className="font-semibold tabular-nums">{r.short.toFixed(1)} points</span><span className="block text-xs text-slate-400">{r.makes} more {r.makes === 1 ? 'make' : 'makes'} needed</span></>}</p>
          </li>))}</ol>
      )}
      {limit < list.length && <button type="button" onClick={() => setLimit(limit + PAGE)} className="mt-4 min-h-11 rounded-full border border-white/20 px-5 text-sm hover:border-white/50">Show {Math.min(PAGE, list.length - limit)} more</button>}
      <details className="mt-5 text-sm text-slate-300"><summary className="min-h-11 cursor-pointer py-2">Made shots needed each season</summary>
        <table className="mt-2 w-full max-w-xl text-left"><thead className="text-xs text-slate-400"><tr><th scope="col" className="py-1.5 font-normal">Seasons</th><th scope="col" className="text-right font-normal">Field goals</th><th scope="col" className="text-right font-normal">Threes</th><th scope="col" className="text-right font-normal">Free throws</th></tr></thead>
          <tbody className="tabular-nums">{([['1979–80 to 1989–90', 300, 25, 125], ['1990–91 to 1993–94', 300, 50, 125], ['1994–95 to 1996–97', 300, 82, 125], ['1997–98', 300, 55, 125], ['1998–99, 50 games', 183, 34, 76], ['1999–00 to 2012–13', 300, 55, 125], ['2013–14 on', 300, 82, 125]] as const).map((r) => <tr key={r[0]} className="border-t border-white/10"><th scope="row" className="py-1.5 font-normal">{r[0]}</th>{r.slice(1).map((v, i) => <td key={i} className="text-right">{v}</td>)}</tr>)}</tbody></table>
        <p className="mt-2 text-xs text-slate-400">Source: <a href={source.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{source.label}</a></p>
      </details>
      <p className="mt-3 text-xs text-slate-400">Totals: <a href="https://www.databasebasketball.com/stats_download.htm" target="_blank" rel="noreferrer" className="underline underline-offset-4">DatabaseBasketball archive</a> to 2009–10 and <a href="https://github.com/sportsdataverse/hoopR-nba-data" target="_blank" rel="noreferrer" className="underline underline-offset-4">SportsDataverse box scores</a> after that, which can differ from Basketball-Reference by a shot or two. Lists seasons within 5 points of 50–40–90. Shortened seasons need fewer makes, in proportion.</p>
    </section>
  )
}
