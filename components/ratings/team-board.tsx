'use client'
import { useMemo, useState } from 'react'
import { TeamLogo } from '@/components/media'
import { GAMES, board, signed, sortBoard, startsUp, tone, type BoardKey, type BoardRow, type BoardTeam, type Games } from '@/lib/ratings/board'

const chip = (on: boolean) => `inline-flex min-h-11 items-center rounded-full border px-4 text-sm ${on ? 'border-white bg-white/15 font-semibold' : 'border-white/20 hover:border-white/60'}`
const COLS: { k: BoardKey; text: string; title: string }[] = [
  { k: 'g', text: 'GP', title: 'Games played' }, { k: 'wl', text: 'W-L', title: 'Wins and losses' }, { k: 'o', text: 'ORTG', title: 'Offensive rating: points scored per 100 possessions' }, { k: 'd', text: 'DRTG', title: 'Defensive rating: points allowed per 100 possessions. Lower is better' },
  { k: 'net', text: 'NETRTG', title: 'Net rating: offensive rating minus defensive rating' }, { k: 'home', text: 'Home', title: 'Net rating in home games' }, { k: 'away', text: 'Away', title: 'Net rating in away games' }, { k: 'last10', text: 'Last 10', title: 'Net rating over the last 10 games' },
]
const SOURCE = 'https://github.com/sportsdataverse/sportsdataverse-data'

/** Team Net Rating Rankings and the comparison chart. The filters move both; the player list above is untouched. */
export function TeamBoard({ season, regular, playoffs, through, updated }: { season: string; regular: BoardTeam[]; playoffs: BoardTeam[]; through: string; updated: string }) {
  const [post, setPost] = useState(false), [games, setGames] = useState<Games>('all'), [sort, setSort] = useState<{ k: BoardKey; up: boolean }>({ k: 'net', up: false })
  const ranked = useMemo(() => board(post ? playoffs : regular, games), [post, playoffs, regular, games]), rows = useMemo(() => sortBoard(ranked, sort.k, sort.up), [ranked, sort])
  const what = `${season} ${post ? 'playoffs' : 'regular season'}, ${games === 'last10' ? 'last 10 games' : games === 'all' ? 'all games' : `${games} games`}`
  const href = (code: string) => `/net-rating/by-team?team=${code}&season=20${season.slice(-2)}${post ? '&phase=playoffs' : ''}`
  const head = (k: BoardKey, text: string, title: string, className: string) => {
    const on = sort.k === k
    return <th key={k} scope="col" aria-sort={on ? (sort.up ? 'ascending' : 'descending') : undefined} className={className}><button type="button" title={title} onClick={() => setSort({ k, up: on ? !sort.up : startsUp(k) })} className={`inline-flex min-h-11 items-center gap-1 text-xs hover:text-white ${on ? 'font-semibold text-white' : 'font-medium text-slate-300'}`}>{text}{on && <span aria-hidden="true">{sort.up ? '▲' : '▼'}</span>}</button></th>
  }
  const num = 'whitespace-nowrap px-1 py-2 text-right tabular-nums sm:px-3', stuck = 'sticky z-10 bg-slate-950'
  return <>
    <section id="team-net-rating" aria-labelledby="team-net-h" className="mt-12 scroll-mt-24">
      <h2 id="team-net-h" className="text-xl font-semibold md:text-2xl">Team Net Rating Rankings</h2>
      <p className="mt-1 max-w-3xl text-sm text-slate-300">Offensive rating minus defensive rating: how many points a team outscores opponents by per 100 possessions. Tap a team for its splits, roster and what each player adds.</p>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
        <div role="group" aria-label="Season type" className="flex flex-wrap gap-2">{[false, true].map((p) => <button key={String(p)} type="button" aria-pressed={post === p} onClick={() => setPost(p)} className={chip(post === p)}>{p ? 'Playoffs' : 'Regular season'}</button>)}</div>
        <div role="group" aria-label="Games" className="flex flex-wrap gap-2">{GAMES.map((g) => <button key={g.id} type="button" aria-pressed={games === g.id} onClick={() => setGames(g.id)} className={chip(games === g.id)}>{g.text}</button>)}</div>
      </div>
      <p className="mt-3 text-sm text-slate-300" role="status">{rows.length ? `${rows.length} teams: ${what}.` : post ? `No ${season} playoff games have been played yet, so there is nothing to rank.` : `No games to rank for ${what}.`}{!rows.length && post && <> <a href="/net-rating/playoffs?kind=teams" className="underline underline-offset-4">See past playoff ratings</a></>}</p>
      {rows.length > 0 && <p className="mt-1 text-xs text-slate-400 sm:hidden">Swipe the table for home, away and last 10. Tap a heading to sort.</p>}
      {rows.length > 0 && <div className="relative mt-3 overflow-x-auto rounded-2xl border border-white/15 bg-slate-950/80" tabIndex={0} role="region" aria-label="Team Net Rating Rankings">
        <table className="w-full text-sm" data-team-board>
          <caption className="sr-only">Team Net Rating Rankings, {what}</caption>
          <thead className="border-b border-white/15"><tr>{head('rank', '#', 'Rank by net rating', `${stuck} left-0 w-8 min-w-8 pl-2 text-left sm:w-10 sm:min-w-10 sm:pl-3`)}{head('team', 'Team', 'Team name', `${stuck} left-8 px-1 text-left sm:left-10 sm:px-2`)}{COLS.map((c) => head(c.k, c.text, c.title, 'whitespace-nowrap px-1 text-right sm:px-3'))}</tr></thead>
          <tbody className="divide-y divide-white/10">{rows.map((r) => <tr key={r.code} className="hover:bg-white/5">
            <td className={`${stuck} left-0 w-8 min-w-8 py-2 pl-2 text-left sm:w-10 sm:min-w-10 sm:pl-3 tabular-nums text-slate-300`}>{r.rank}</td>
            <th scope="row" className={`${stuck} left-8 px-1 py-1 text-left sm:left-10 sm:px-2 font-medium`}><a href={href(r.code)} aria-label={r.name} className="flex min-h-11 items-center gap-2 whitespace-nowrap hover:underline"><TeamLogo team={r.code} size={26} /><span className="sm:hidden">{r.code}</span><span className="hidden sm:inline">{r.name}</span></a></th>
            <td className={num}>{r.g}</td><td className={num}>{r.w}-{r.l}</td><td className={num}>{r.o.toFixed(1)}</td><td className={num}>{r.d.toFixed(1)}</td>
            <td className={`${num} text-base font-semibold ${tone(r.net)}`}>{signed(r.net)}</td>{(['home', 'away', 'last10'] as const).map((k) => <td key={k} className={`${num} ${tone(r[k])}`}>{signed(r[k])}</td>)}
          </tr>)}</tbody>
        </table>
      </div>}
      <p className="mt-3 text-xs text-slate-400">Home and away follow the official schedule, so a neutral-site game counts for the team listed as home. The NBA Cup final is not counted. A dash means no games yet, not zero.</p>
    </section>

    <section aria-labelledby="team-chart-h" className="mt-12">
      <h2 id="team-chart-h" className="text-xl font-semibold md:text-2xl">Team Net Rating Comparison Chart</h2>
      <p className="mt-1 text-sm text-slate-300">{ranked.length ? `Best to worst: ${what}. It follows the filters above the table.` : 'Nothing to compare for this filter yet.'}</p>
      {ranked.length > 0 && <Bars rows={ranked} href={href} />}
      <p className="mt-4 text-sm text-slate-300">Source: <a href={SOURCE} target="_blank" rel="noreferrer" className="underline underline-offset-4">SportsDataverse box scores and play-by-play</a> (CC BY 4.0), calculated by ABO. Games through {through}. Last updated <time>{updated}</time>. New games are added each morning after they finish.</p>
    </section>
  </>
}

/** Bars from a shared zero line. The sign and the number are printed, so color is never the only clue. */
function Bars({ rows, href }: { rows: BoardRow[]; href: (code: string) => string }) {
  const high = Math.max(1, ...rows.map((r) => r.net)), low = Math.min(-1, ...rows.map((r) => r.net)), zero = (100 * -low) / (high - low), size = (v: number) => (100 * Math.abs(v)) / (high - low)
  return <ol className="mt-4 rounded-2xl border border-white/15 bg-slate-950/80 p-2 sm:p-4" data-team-chart>
    {rows.map((r) => <li key={r.code}><a href={href(r.code)} title={`${r.name}: offense ${r.o.toFixed(1)}, defense ${r.d.toFixed(1)}, net ${signed(r.net)}`} className="group flex min-h-8 items-center gap-2 rounded-lg px-1 hover:bg-white/10 focus-visible:bg-white/10">
      <span className="flex w-16 shrink-0 items-center gap-1.5 text-xs font-medium sm:w-48 sm:text-sm"><TeamLogo team={r.code} size={22} /><span className="sm:hidden" aria-hidden="true">{r.code}</span><span className="sr-only sm:not-sr-only sm:truncate">{r.name}</span></span>
      <span className="relative h-5 min-w-0 flex-1" aria-hidden="true"><span className="absolute inset-y-[-6px] w-px bg-white/30" style={{ left: `${zero}%` }} /><span className={`absolute inset-y-0.5 ${r.net >= 0 ? 'rounded-r bg-emerald-500' : 'rounded-l bg-rose-500'}`} style={{ left: `${r.net >= 0 ? zero : zero - size(r.net)}%`, width: `${size(r.net)}%` }} /></span>
      <span className={`w-12 shrink-0 text-right text-sm font-semibold tabular-nums ${tone(r.net)}`}>{signed(r.net)}</span>
    </a></li>)}
  </ol>
}
