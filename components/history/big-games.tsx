import { HistoryLink } from '@/components/records/say'
import { GAMES_THROUGH, mostGames, topGames, type CountKey } from '@/lib/history/games'

const day = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
const COUNTS: [CountKey, string][] = [['td', 'Most triple-doubles'], ['dd', 'Most double-doubles'], ['p50', 'Most 50-point games'], ['p40', 'Most 40-point games']]
const HIGHS: [string, string][] = [['pts', 'Most points in a game'], ['trb', 'Most rebounds in a game'], ['ast', 'Most assists in a game'], ['tp', 'Most threes in a game']]
const Board = ({ title, href, rows }: { title: string; href: string; rows: { id: string; name: string; value: number; sub: string }[] }) => (
  <div data-h={title} className="rounded-2xl border border-white/15 bg-slate-950/80 p-4"><h3 className="font-semibold"><HistoryLink href={href} label={title}>{title}</HistoryLink></h3>
    <ol className="mt-2 divide-y divide-white/10">{rows.map((r, i) => <li key={r.id}><a href={`/player/${r.id}`} className="flex min-h-11 items-center gap-3 py-1.5 hover:underline"><span className="w-5 text-right text-xs tabular-nums text-slate-400">{i + 1}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm">{r.name}</span><span className="block text-xs text-slate-400">{r.sub}</span></span><strong className="tabular-nums">{r.value.toLocaleString('en-US')}</strong></a></li>)}</ol></div>
)
export function BigGames() {
  return (
    <section aria-labelledby="big-h" className="mt-12">
      <h2 id="big-h" className="text-xl font-semibold md:text-2xl">Big games since 2001–02</h2>
      <p className="mt-1 text-sm text-slate-300">Regular season, through {day(GAMES_THROUGH)}. Earlier games are not on file, so players from before then are missing or undercounted.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {COUNTS.map(([k, t]) => <Board key={k} title={t} href={`/record-books?board=${k}`} rows={mostGames(k, 0, 5).map((r) => ({ ...r, sub: `${r.g.toLocaleString('en-US')} games` }))} />)}
        {HIGHS.map(([k, t]) => <Board key={k} title={t} href={`/record-books?board=high-${k}`} rows={topGames(k, 0, 5).map((r) => ({ ...r, sub: `vs. ${r.opp}, ${day(r.date)}` }))} />)}
      </div>
      <p className="mt-3 text-xs text-slate-400">Each player appears once per list. Source: <a href="https://github.com/sportsdataverse/hoopR-nba-data" target="_blank" rel="noreferrer" className="underline underline-offset-4">SportsDataverse box scores</a> (CC BY 4.0), counted by ABO.</p>
    </section>
  )
}
