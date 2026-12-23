import data from '@/data/history/attendance.json'

type Row = [number, number, number]
const TEAMS = data.teams as unknown as Record<string, Record<string, Row>>
const label = (end: number) => `${end - 1}–${String(end).slice(-2)}`

/** Home attendance for every regular season since 2001–02. A season with games missing a figure says so. */
export function AttendanceHistory({ team, name }: { team: string; name: string }) {
  const rows = Object.entries(TEAMS[team] ?? {}).map(([y, r]) => ({ end: Number(y), counted: r[0], total: r[1], home: r[2], average: Math.round(r[1] / r[0]) })).sort((a, b) => b.end - a.end)
  if (!rows.length) return null
  const top = Math.max(...rows.map((r) => r.average))
  return (
    <details className="mt-3">
      <summary className="min-h-11 cursor-pointer py-2 text-sm underline underline-offset-4">Every season since {label(rows[rows.length - 1].end)}</summary>
      <div className="max-h-96 overflow-auto"><table className="w-full text-sm"><caption className="sr-only">{name} home attendance by regular season</caption>
        <thead className="text-xs text-slate-400"><tr><th scope="col" className="py-2 text-left">Season</th><th scope="col" className="w-2/5 px-2 text-left"><span className="sr-only">Compared with the best season</span></th><th scope="col" className="px-2 text-right">Average</th><th scope="col" className="text-right">Total</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.end} className="border-t border-white/5"><th scope="row" className="whitespace-nowrap py-1.5 text-left font-medium">{label(r.end)}{r.home - r.counted > 0 && <span className="block text-xs font-normal text-amber-200">{r.counted} of {r.home} games</span>}</th><td className="px-2"><span aria-hidden="true" className="block h-1.5 rounded-full bg-[var(--team-accent)]" style={{ width: `${(100 * r.average) / top}%` }} /></td><td className="px-2 text-right tabular-nums">{r.average.toLocaleString('en-US')}</td><td className="text-right tabular-nums">{r.total.toLocaleString('en-US')}</td></tr>)}</tbody></table></div>
      <p className="mt-2 text-xs text-slate-400">Announced attendance, added up by ABO from <a className="underline" href={data.source.url} target="_blank" rel="noreferrer">SportsDataverse schedules</a> (CC BY 4.0). Neutral-site games are left out. In 2019–20 and 2020–21 many games had no fans or no figure; averages use games with one.</p>
    </details>
  )
}
