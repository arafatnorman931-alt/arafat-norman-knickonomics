import { METRICS, label, rates, ratingsOf, show, total, type Metric } from '@/lib/ratings/store'

/** Career and latest-season ratings on a player's profile. */
export function RatingPanel({ id, className }: { id: string; className: string }) {
  const rows = ratingsOf(id).filter((r) => r.phase === 0)
  if (!rows.length) return null
  const last = rows[rows.length - 1], lines = [{ name: label(last.end), r: rates(last) }, ...(rows.length > 1 ? [{ name: 'Career', r: rates(total(rows)) }] : [])]
  const cols = (['ortg', 'drtg', 'net', 'onNet', 'offNet', 'diff'] as Metric[]).filter((c) => lines.some((l) => l.r[c] !== null))
  return (
    <section className={className} aria-labelledby="rating-h">
      <h2 id="rating-h" className="text-xl font-semibold md:text-2xl" style={{ color: 'var(--team-accent)' }}>Net rating</h2>
      <p className="mt-1 text-sm text-slate-300">Points per 100 possessions. On and Off are his team’s net rating with him playing and sitting.</p>
      <div className="relative mt-3 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-xs text-slate-300"><th scope="col" className="py-2 text-left font-medium">Season</th>{cols.map((c) => <th key={c} scope="col" title={METRICS[c].name} className="whitespace-nowrap px-2 py-2 text-right font-medium">{METRICS[c].short}</th>)}</tr></thead>
        <tbody className="divide-y divide-white/10">{lines.map((l) => <tr key={l.name}><th scope="row" className="whitespace-nowrap py-2 text-left font-medium">{l.name}</th>{cols.map((c) => <td key={c} className="whitespace-nowrap px-2 py-2 text-right tabular-nums">{show(c, l.r[c])}</td>)}</tr>)}</tbody></table></div>
      <a href={`/net-rating/by-player?player=${id}`} className="mt-1 inline-flex min-h-11 items-center text-sm underline underline-offset-4">Every season, playoffs and lineups</a>
    </section>
  )
}
