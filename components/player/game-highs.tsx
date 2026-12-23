import type { GameLine } from '@/lib/history/games'

const day = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
const COUNTS: [keyof GameLine, string][] = [['p60', '60-point games'], ['p50', '50-point games'], ['p40', '40-point games'], ['p30', '30-point games'], ['td', 'Triple-doubles'], ['dd', 'Double-doubles'], ['qd', 'Quadruple-doubles']]

function Phase({ title, line }: { title: string; line: GameLine }) {
  const counts = COUNTS.filter(([k]) => (line[k] as number) > 0)
  return (
    <div className="mt-4">
      <h3 className="font-semibold">{title}</h3>
      <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 md:grid-cols-6">{line.highs.filter((h) => h.value > 0).map((h) => <div key={h.key}><dt className="text-xs capitalize text-slate-400">{h.stat}</dt><dd><span className="text-2xl font-semibold tabular-nums">{h.value}</span><span className="block text-xs text-slate-400">vs. {h.opp}, {day(h.date)}</span></dd></div>)}</dl>
      {counts.length > 0 && <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">{counts.map(([k, t]) => <li key={k}><strong className="tabular-nums">{(line[k] as number).toLocaleString('en-US')}</strong> {line[k] === 1 ? t.replace(/s$/, '').toLowerCase() : t.toLowerCase()}</li>)}</ul>}
    </div>
  )
}
export function GameHighs({ games, earlier, through }: { games: { regular: GameLine | null; playoffs: GameLine | null }; earlier: boolean; through: string }) {
  return (
    <>
      {earlier && <p className="mt-2 text-sm text-amber-200">Box scores start in 2001–02. His earlier games are not counted here.</p>}
      {games.regular && <Phase title="Regular season" line={games.regular} />}
      {games.playoffs && <Phase title="Playoffs" line={games.playoffs} />}
      <p className="mt-4 text-xs text-slate-400">Counted by ABO from <a href="https://github.com/sportsdataverse/hoopR-nba-data" target="_blank" rel="noreferrer" className="underline underline-offset-4">SportsDataverse box scores</a> (CC BY 4.0) through {day(through)}. About one game in a thousand has no box score. If he matched a high more than once, the first date is shown.</p>
    </>
  )
}
