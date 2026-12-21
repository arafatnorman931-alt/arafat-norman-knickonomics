'use client'

import { useEffect, useState } from 'react'
import { TeamLogo } from '@/components/media'
import { label, ordinal, perGame, share, sumRows } from '@/lib/careers/careers.mjs'
import type { OnFile } from '@/lib/players/profile'

type Line = Record<string, number | null> & { g: number }
type Row = Line & { end: number; phase: 'regular' | 'playoffs'; team: string }
type Best = { rank: number; of: number; stat: string; value: number; end: number; minG: number } | null
type State = { rows: Row[]; best: Best } | null
const pct = (v: number | null) => (v === null ? '—' : v >= 1 ? '1.000' : v.toFixed(3).replace(/^0/, ''))

/** Loads the player's full career only after the profile is open. */
export function CareerTable({ id, shard, ready, onFile }: { id: string; shard: number; ready: boolean; onFile: OnFile[] }) {
  const [career, setCareer] = useState<State>(null)
  const [failed, setFailed] = useState(false)
  const [phase, setPhase] = useState<'regular' | 'playoffs'>('regular')
  const [totals, setTotals] = useState(false)
  useEffect(() => {
    if (!ready) return
    fetch(`/careers/${shard}.json`).then((r) => { if (!r.ok) throw new Error(); return r.json() }).then((j) => (j[id] ? setCareer(j[id]) : setFailed(true))).catch(() => setFailed(true))
  }, [ready, shard, id])

  const full = career !== null
  const rows: Row[] = full ? career.rows : onFile.map((r) => ({ ...r, phase: 'regular' }) as unknown as Row)
  const list = rows.filter((r) => r.phase === phase)
  const sum = sumRows(list) as Line | null
  const cell = (r: Line, k: string) => (r[k] === null || r[k] === undefined ? '—' : totals ? Math.round(r[k]!).toLocaleString() : (perGame(r, k) as number).toFixed(1))
  const pill = (on: boolean) => `min-h-11 rounded-full border px-4 text-sm ${on ? 'border-[var(--team-accent)] bg-white/10' : 'border-white/20'}`
  const cols: [string, string][] = [['min', 'MIN'], ['pts', 'PTS'], ['trb', 'REB'], ['ast', 'AST'], ['stl', 'STL'], ['blk', 'BLK'], ['tov', 'TOV']]
  const cells = (r: Line) => <><td className="px-2 text-right tabular-nums">{r.g}</td>{cols.map(([k]) => <td key={k} className="px-2 text-right tabular-nums">{cell(r, k)}</td>)}{[['fg', 'fga'], ['tp', 'tpa'], ['ft', 'fta']].map(([m, a]) => <td key={m} className="px-2 text-right tabular-nums" title={r[m] === null ? undefined : `${r[m]} of ${r[a]}`}>{pct(share(r[m], r[a]))}</td>)}</>
  return (
    <div>
      {full && career.best && <p className="mt-2 rounded-lg bg-white/5 p-3 text-sm">Best league standing: {career.best.value.toFixed(1)} {career.best.stat} per game in {label(career.best.end)}, {career.best.rank === 1 ? 'first' : ordinal(career.best.rank)} of {career.best.of} players with {career.best.minG}+ games and 15+ minutes a game.</p>}
      {!full && <p role="status" className="mt-2 text-sm text-slate-300">{ready && !failed ? 'Loading full career…' : failed ? 'The full career did not load. Reload the page to try again.' : list.length ? `Only the ${list.length === 1 ? 'season' : `${list.length} seasons`} below ${list.length === 1 ? 'is' : 'are'} on file, regular season only. Playoffs, missing seasons and true career totals need the career import, which is not connected yet.` : 'No season statistics are on file for this player. The career import that adds them is not connected yet.'}</p>}
      {(full || list.length > 0) && <div className="mt-3 flex flex-wrap gap-2">
        {full && (['regular', 'playoffs'] as const).map((p) => <button key={p} type="button" aria-pressed={phase === p} onClick={() => setPhase(p)} className={pill(phase === p)}>{p === 'regular' ? 'Regular season' : 'Playoffs'}</button>)}
        {[false, true].map((t) => <button key={String(t)} type="button" aria-pressed={totals === t} onClick={() => setTotals(t)} className={pill(totals === t)}>{t ? 'Totals' : 'Per game'}</button>)}
      </div>}
      {full && !list.length && <p className="mt-3 text-sm text-slate-300">No playoff appearances.</p>}
      {list.length > 0 && <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
        <caption className="sr-only">{phase === 'regular' ? 'Regular season' : 'Playoff'} statistics by season and team</caption>
        <thead className="text-xs text-slate-400"><tr className="border-b border-white/10"><th scope="col" className="sticky left-0 bg-slate-950 py-2 pr-2 text-left">Season</th><th scope="col" className="px-2 text-left">Team</th>{['G', ...cols.map(([, h]) => h), 'FG%', '3P%', 'FT%'].map((h) => <th key={h} scope="col" className="px-2 text-right">{h}</th>)}</tr></thead>
        <tbody>{list.map((r, i) => <tr key={`${r.end}-${r.team}-${i}`} className="border-b border-white/5"><th scope="row" className="sticky left-0 whitespace-nowrap bg-slate-950 py-2 pr-2 text-left font-medium">{label(r.end)}</th><td className="px-2"><span className="flex items-center gap-1.5"><TeamLogo team={r.team} size={18} />{r.team}</span></td>{cells(r)}</tr>)}</tbody>
        {sum && list.length > 1 && <tfoot><tr className="font-semibold"><th scope="row" colSpan={2} className="sticky left-0 bg-slate-950 py-2 text-left">{full ? 'Career' : 'Seasons on file'}</th>{cells(sum)}</tr></tfoot>}
      </table></div>}
      {list.length > 0 && <p className="mt-2 text-xs text-slate-400">Percentages are total makes divided by total attempts. A dash means the statistic is not on file. {full ? 'A season with two teams has one row for each.' : ''}</p>}
    </div>
  )
}
