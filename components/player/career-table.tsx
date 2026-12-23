'use client'

import { useEffect, useState } from 'react'
import { TeamLogo } from '@/components/media'
import { label, ordinal, perGame, share, sumRows } from '@/lib/careers/careers.mjs'
import archiveReport from '@/data/careers/archive-report.json'
import type { OnFile } from '@/lib/players/profile'

type Line = { [k: string]: number | string | null | undefined; g: number }
type Row = { [k: string]: number | string | null | undefined; g: number; end: number; phase: 'regular' | 'playoffs'; team: string; origin?: 'archive' | 'snapshot' | 'feed' }
type Packed = [number, number, string, number, ...Array<number | null>]
const unpack = (x: Packed): Row => ({
  end: x[0], phase: x[1] === 1 ? 'playoffs' : 'regular', team: x[2], g: x[3],
  min: x[4], pts: x[5], trb: x[6], ast: x[7], stl: x[8], blk: x[9], tov: x[10],
  fg: x[11], fga: x[12], tp: x[13], tpa: x[14], ft: x[15], fta: x[16], drb: x[18],
  origin: 'archive',
})
type Best = { rank: number; of: number; stat: string; value: number; end: number; minG: number } | null
type State = { rows: Row[]; best: Best } | null
const pct = (v: number | null) => (v === null ? '—' : v >= 1 ? '1.000' : v.toFixed(3).replace(/^0/, ''))

/** Loads the player's full career only after the profile is open. */
export function CareerTable({ id, shard, ready, onFile, complete = false }: { id: string; shard: number; ready: boolean; onFile: OnFile[]; complete?: boolean }) {
  const [career, setCareer] = useState<State>(null)
  const [failed, setFailed] = useState(false)
  const [archive, setArchive] = useState<Row[]>([])
  const [archiveLoading, setArchiveLoading] = useState(true)
  const [archiveFailed, setArchiveFailed] = useState(false)
  useEffect(() => {
    let cancelled = false
    setArchive([])
    setArchiveFailed(false)
    if (!/^\d+$/.test(id)) { setArchiveLoading(false); return }
    setArchiveLoading(true)
    fetch('/careers-archive/' + (Number(id) % archiveReport.shards) + '.json')
      .then(r => { if (!r.ok) throw new Error('archive unavailable'); return r.json() })
      .then((j: Record<string, Packed[]>) => { if (!cancelled) setArchive((j[id] ?? []).map(unpack)) })
      .catch(() => { if (!cancelled) setArchiveFailed(true) })
      .finally(() => { if (!cancelled) setArchiveLoading(false) })
    return () => { cancelled = true }
  }, [id])
  const [phase, setPhase] = useState<'regular' | 'playoffs'>('regular')
  const [view, setView] = useState<'pergame' | 'totals' | 'per36'>('pergame')
  useEffect(() => {
    if (!ready) return
    fetch(`/careers/${shard}.json`).then((r) => { if (!r.ok) throw new Error(); return r.json() }).then((j) => (j[id] ? setCareer(j[id]) : setFailed(true))).catch(() => setFailed(true))
  }, [ready, shard, id])

  const full = career !== null
  const snapshots = onFile.map(r => ({ ...r, phase: 'regular', origin: 'snapshot' }) as unknown as Row)
  // An archive season takes precedence over the curated snapshot for the same phase.
  // Never count both the combined season and team splits.
  const archiveKeys = new Set(archive.map(r => r.end + ':' + r.phase))
  const imported = career?.rows.map(r => ({ ...r, origin: 'feed' as const })) ?? []
  const importedKeys = new Set(imported.map(r => r.end + ':' + r.phase))
  const rows: Row[] = (full
    ? [...imported, ...archive.filter(r => !importedKeys.has(r.end + ':' + r.phase))]
    : [...archive, ...snapshots.filter(r => !archiveKeys.has(r.end + ':' + r.phase))]
  ).sort((a,b) => a.end - b.end || a.phase.localeCompare(b.phase))
  const hasArchive = rows.some(r => r.origin === 'archive')
  const hasSnapshot = rows.some(r => r.origin === 'snapshot')
  const hasPlayoffs = rows.some(r => r.phase === 'playoffs')
  const partial = !complete && (!full || hasArchive)

  const list = rows.filter((r) => r.phase === phase)
  const sum = sumRows(list) as Line | null
  const n = (v: unknown) => (typeof v === 'number' ? v : null)
  const cell = (r: Line, k: string) => {
    const v = n(r[k]), min = n(r.min)
    if (v === null) return '—'
    if (view === 'totals') return Math.round(v).toLocaleString('en-US')
    if (view === 'per36') return k === 'min' || !min ? '—' : ((v * 36) / min).toFixed(1)
    return (perGame(r, k) as number | null)?.toFixed(1) ?? '—'
  }
  const pill = (on: boolean) => `min-h-11 rounded-full border px-4 text-sm ${on ? 'border-[var(--team-accent)] bg-white/10' : 'border-white/20'}`
  const cols: [string, string][] = [['min', 'MIN'], ['pts', 'PTS'], ['trb', 'REB'], ['ast', 'AST'], ['stl', 'STL'], ['blk', 'BLK'], ['tov', 'TOV'], ['fg', 'FGM'], ['fga', 'FGA'], ['tp', '3PM'], ['tpa', '3PA'], ['ft', 'FTM'], ['fta', 'FTA']]
  const cells = (r: Line) => <><td className="px-2 text-right tabular-nums">{r.g}</td>{cols.map(([k]) => <td key={k} className="px-2 text-right tabular-nums">{cell(r, k)}</td>)}{[['fg', 'fga'], ['tp', 'tpa'], ['ft', 'fta']].map(([m, a]) => <td key={m} className="px-2 text-right tabular-nums" title={r[m] === null ? undefined : `${r[m]} of ${r[a]}`}>{pct(share(n(r[m]), n(r[a])))}</td>)}</>
  return (
    <div>
      {full && career.best && <p className="mt-2 rounded-lg bg-white/5 p-3 text-sm">Best league standing: {career.best.value.toFixed(1)} {career.best.stat} per game in {label(career.best.end)}, {career.best.rank === 1 ? 'first' : ordinal(career.best.rank)} of {career.best.of} players with {career.best.minG}+ games and 15+ minutes a game.</p>}
      {partial && <p role="status" className="mt-2 text-sm text-slate-300">
        {archiveLoading ? 'Loading historical statistics…' : rows.length ? 'Partial career coverage. These are the seasons currently on file, not necessarily the player’s entire career.' : 'No season statistics are currently on file for this player.'}
        {ready && !failed && !full ? ' Loading licensed career data…' : ''}
        {archiveFailed || failed ? ' One data source failed to load. Reload the page to try again.' : ''}
      </p>}
      {!partial && archiveLoading && <p role="status" className="mt-2 text-sm text-slate-300">Loading career statistics…</p>}
      {!partial && archiveFailed && <p role="status" className="mt-2 text-sm text-amber-200">Career statistics failed to load. Reload the page to try again.</p>}
      {hasArchive && <p className="mt-2 text-xs text-slate-400">Sources: <a href={archiveReport.source.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">DatabaseBasketball</a> to 2009–10, and <a href={archiveReport.modern.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{archiveReport.modern.label}</a> (<a href={archiveReport.modern.licenseUrl} target="_blank" rel="noreferrer" className="underline">{archiveReport.modern.license}</a>, totaled by ABO) after that. NBA games only. Seasons split between teams are combined.</p>}
      {hasSnapshot && <p className="mt-2 text-xs text-slate-400">This season comes from ABO’s daily snapshot, so its totals are approximate.</p>}
      {full && <p className="mt-2 text-xs text-slate-400">Licensed box-score source: <a href="https://nba.balldontlie.io/" className="underline" target="_blank" rel="noreferrer">BALLDONTLIE</a>.</p>}
      {(rows.length > 0) && <div className="mt-3 flex flex-wrap gap-2">
        {(full || hasArchive || hasPlayoffs) && (['regular', 'playoffs'] as const).map((p) => <button key={p} type="button" aria-pressed={phase === p} onClick={() => setPhase(p)} className={pill(phase === p)}>{p === 'regular' ? 'Regular season' : 'Playoffs'}</button>)}
        {([['pergame', 'Per game'], ['totals', 'Totals'], ['per36', 'Per 36 min']] as const).map(([v, text]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={pill(view === v)}>{text}</button>)}
      </div>}
      {!list.length && rows.length > 0 && <p className="mt-3 text-sm text-slate-300">{partial ? 'No statistics for this phase are currently on file.' : 'No appearances in the imported data for this phase.'}</p>}
      {list.length > 0 && <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[1100px] text-sm">
        <caption className="sr-only">{phase === 'regular' ? 'Regular season' : 'Playoff'} statistics by season and team</caption>
        <thead className="text-xs text-slate-400"><tr className="border-b border-white/10"><th scope="col" className="sticky left-0 bg-slate-950 py-2 pr-2 text-left">Season</th><th scope="col" className="px-2 text-left">Team</th>{['G', ...cols.map(([, h]) => h), 'FG%', '3P%', 'FT%'].map((h) => <th key={h} scope="col" className="px-2 text-right">{h}</th>)}</tr></thead>
        <tbody>{list.map((r, i) => <tr key={`${r.end}-${r.team}-${i}`} className="border-b border-white/5"><th scope="row" className="sticky left-0 whitespace-nowrap bg-slate-950 py-2 pr-2 text-left font-medium">{label(r.end)}</th><td className="px-2"><span className="flex items-center gap-1.5"><TeamLogo team={r.team} size={18} />{r.team === 'TOT' ? 'Multiple teams' : r.team}</span></td>{cells(r)}</tr>)}</tbody>
        {sum && <tfoot><tr className="font-semibold"><th scope="row" colSpan={2} className="sticky left-0 bg-slate-950 py-2 text-left">{partial ? 'Seasons on file' : 'Career'}</th>{cells(sum)}</tr></tfoot>}
      </table></div>}
      {list.length > 0 && <p className="mt-2 text-xs text-slate-400">Percentages are total makes divided by total attempts. A dash means the statistic is not on file. {partial ? 'Only the available seasons are included in the total.' : 'Team splits are counted once.'}</p>}
    </div>
  )
}
