import { HistoryLink } from '@/components/records/say'
import { featId, listHref } from '@/lib/records/links'
import type { GameLine } from '@/lib/history/games'

const day = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
const COUNTS: [keyof GameLine, string][] = [['p60', '60-point games'], ['p50', '50-point games'], ['p40', '40-point games'], ['p30', '30-point games'], ['td', 'Triple-doubles'], ['dd', 'Double-doubles'], ['qd', 'Quadruple-doubles']]

/** Smallest value whose games are all listed one by one. Below it there is no complete list to open. */
const MIN: Record<string, number> = { pts: 30, trb: 20, ast: 15, stl: 5, blk: 5, tp: 7 }
const highHref = (id: string, key: string, v: number, on: string) => (v < MIN[key] ? null : listHref({ board: featId({ [key]: key === 'pts' || key === 'trb' || key === 'ast' ? v - (v % 5) : v }), focus: id, on }))
const countHref = (id: string, k: string, games: number) => (k === 'dd' ? listHref({ board: 'dd', games: games || undefined, focus: id }) : listHref({ board: k === 'td' || k === 'qd' ? featId({}, { kind: k, who: true }) : featId({ pts: Number(k.slice(1)) }, { who: true }), focus: id }))
function Phase({ id, games, title, line }: { id: string; games: 0 | 1; title: string; line: GameLine }) {
  const counts = COUNTS.filter(([k]) => (line[k] as number) > 0)
  return (
    <div data-h={`highs_${games}`} className="mt-4">
      <h3 className="font-semibold">{title}</h3>
      <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 md:grid-cols-6">{line.highs.filter((h) => h.value > 0).map((h) => <div key={h.key}><dt className="text-xs capitalize text-slate-400">{h.stat}</dt><dd><span className="text-2xl font-semibold tabular-nums">{((to) => (to ? <HistoryLink href={to} label={`${title}: ${h.value} ${h.stat}`}>{h.value}</HistoryLink> : h.value))(highHref(id, h.key, h.value, h.date))}</span><span className="block text-xs text-slate-400">vs. {h.opp}, {day(h.date)}</span></dd></div>)}</dl>
      {counts.length > 0 && <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">{counts.map(([k, t]) => <li key={k}><HistoryLink href={countHref(id, k, games)} label={`${title}: ${t.toLowerCase()}`}><strong className="tabular-nums">{(line[k] as number).toLocaleString('en-US')}</strong> {line[k] === 1 ? t.replace(/s$/, '').toLowerCase() : t.toLowerCase()}</HistoryLink></li>)}</ul>}
    </div>
  )
}
export function GameHighs({ id, games, earlier, through }: { id: string; games: { regular: GameLine | null; playoffs: GameLine | null }; earlier: boolean; through: string }) {
  return (
    <>
      {earlier && <p className="mt-2 text-sm text-amber-200">Box scores start in 2001–02. His earlier games are not counted here.</p>}
      {games.regular && <Phase id={id} games={0} title="Regular season" line={games.regular} />}
      {games.playoffs && <Phase id={id} games={1} title="Playoffs" line={games.playoffs} />}
      <p className="mt-4 text-xs text-slate-400">Counted by ABO from <a href="https://github.com/sportsdataverse/hoopR-nba-data" target="_blank" rel="noreferrer" className="underline underline-offset-4">SportsDataverse box scores</a> (CC BY 4.0) through {day(through)}. About one game in a thousand has no box score. If he matched a high more than once, the first date is shown.</p>
    </>
  )
}
