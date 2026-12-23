'use client'
// Most Improved Player and Coach of the Year: the two races that need last season as well as this one.
import { useMemo } from 'react'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import context from '@/data/awards/context.json'
import coachesJson from '@/data/league/coaches.json'
import { fmtHundredths } from '@/lib/awards/percentages'
import { clutchRace, coyRace, lastLabel, mipRace } from '@/lib/league/extra-races'
import { COY, MIP } from '@/lib/league/more-races.mjs'
import { LEAGUE, LEAGUE_SEASON, RATINGS_THROUGH } from '@/lib/league/store'
import { franchiseAbbr } from '@/lib/media'

type Entry = { key: string; name: string; score: number; share: number; team: string; head: React.ReactNode; line: string }

const p3 = (v: number) => v.toFixed(3).replace(/^0/, '')

export function MoreRace({ id }: { id: 'mip' | 'coy' | 'clutch' }) {
  const { rows, pool } = useMemo((): { rows: Entry[]; pool: number } => {
    if (id === 'mip') { const l = mipRace(); return { pool: l.length, rows: l.slice(0, 10).map(({ r, now, last, best, share, score }) => ({ key: r.id, name: r.name, score, share, team: r.team, head: <PlayerHeadshot id={r.id} name={r.name} team={r.team} nbaId={r.nbaId} size={44} />, line: `Production ${now.toFixed(1)} a game, from ${last.toFixed(1)} last season${best > last + 0.05 ? ` (earlier best ${best.toFixed(1)})` : ''}. ${r.pts.toFixed(1)} points, ${r.trb.toFixed(1)} rebounds, ${r.ast.toFixed(1)} assists.` })) } }
    if (id === 'clutch') { const l = clutchRace(); return { pool: l.length, rows: l.slice(0, 10).map((x) => ({ key: x.r.id, name: x.r.name, score: x.score, share: x.share, team: x.r.team, head: <PlayerHeadshot id={x.r.id} name={x.r.name} team={x.r.team} nbaId={x.r.nbaId} size={44} />, line: `${x.pts} clutch points in ${x.g} close games. ${x.fg} of ${x.fga} shots, ${x.ft} of ${x.fta} free throws, ${x.ast} assists, ${x.tov} turnovers.` })) } }
    const l = coyRace(); return { pool: l.length, rows: l.slice(0, 10).map(({ s, coach, last, expected, share, score }) => ({ key: s.team, name: coach, score, share, team: s.team, head: <TeamLogo team={s.team} size={40} />, line: `${s.w}-${s.l} (${p3(s.pct)}). Last season’s ${p3(last)} pointed to about ${p3(expected)}.${coachesJson.changed.includes(s.team) ? ' The team changed coaches this season; the record covers both.' : ''}` })) }
  }, [id])
  const listed = rows.reduce((t, r) => t + r.share, 0), t = context.races[id]
  return (
    <div>
      <ol className="mt-3 divide-y divide-white/10">
        {rows.map((r, i) => <li key={r.key} className="py-3">
          <div className="flex items-center gap-3"><span className="w-6 shrink-0 text-right text-sm tabular-nums text-slate-300">{i + 1}</span>{r.head}
            <div className="min-w-0 flex-1"><p className="font-semibold leading-tight">{r.name}</p><p className="flex items-center gap-1 text-xs text-slate-400">{id !== 'coy' && <TeamLogo team={r.team} size={16} />}{franchiseAbbr(r.team) ?? r.team}</p></div>
            <div className="shrink-0 text-right"><p className="text-lg font-semibold tabular-nums" data-share={r.share}>{r.share === 0 ? 'under 0.01%' : fmtHundredths(r.share)}</p><p className="text-[11px] text-slate-400">ABO win estimate</p></div></div>
          <p className="mt-1.5 text-sm text-slate-300 sm:pl-[4.5rem]">{r.line}</p>
        </li>)}
      </ol>
      <dl className="mt-2 grid grid-cols-3 gap-2 rounded-lg border border-white/10 p-3 text-sm" data-testid="chance-total">
        <div><dt className="text-xs text-slate-400">{rows.length} listed</dt><dd className="font-semibold tabular-nums">{fmtHundredths(listed)}</dd></div>
        <div><dt className="text-xs text-slate-400">{pool - rows.length} other {id === 'mip' ? 'eligible players' : id === 'coy' ? 'coaches' : 'players'}</dt><dd className="font-semibold tabular-nums">{fmtHundredths(10_000 - listed)}</dd></div>
        <div><dt className="text-xs text-slate-400">Total</dt><dd className="font-semibold tabular-nums">100.00%</dd></div>
      </dl>
      <div className="mt-3 rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-slate-200">
        <p><strong>Track record.</strong> Tested on {t.seasons} past seasons, ABO’s favorite won {t.favoriteWon} times and the winner was in its top five {t.topFive} times.{id === 'clutch' && ' The award is only that old, so treat these percentages as rough.'}</p>
        <details className="mt-1"><summary className="min-h-9 cursor-pointer py-2 underline underline-offset-4">See every season</summary><div className="max-h-80 overflow-auto"><table className="w-full text-left text-xs"><thead className="text-slate-400"><tr><th scope="col" className="py-1 pr-2">Season</th><th scope="col" className="pr-2">ABO’s favorite</th><th scope="col" className="pr-2">Winner</th><th scope="col" className="text-right">Winner’s ABO rank</th></tr></thead><tbody>{[...(t.results as unknown as [number, string, string, number | null][])].reverse().map(([end, fav, won, rank]) => <tr key={end} className="border-t border-white/5"><td className="whitespace-nowrap py-1.5 pr-2 tabular-nums">{end - 1}–{String(end).slice(-2)}</td><td className="pr-2">{fav}</td><td className="pr-2">{won}</td><td className={`text-right tabular-nums ${rank === 1 ? 'font-semibold text-emerald-300' : ''}`}>{rank ?? 'Not eligible'}</td></tr>)}</tbody></table></div></details>
      </div>
      <p className="mt-3 text-xs text-slate-400">{id === 'clutch'
        ? <>The score is points in the last five minutes of games within five points, at an 82-game pace, for the 60 highest scorers. Counted by ABO from <a href="https://github.com/sportsdataverse/sportsdataverse-data" className="underline" target="_blank" rel="noreferrer">SportsDataverse play-by-play</a> (CC BY 4.0) through {RATINGS_THROUGH}.</> : id === 'mip'
        ? <>Production is points + 1.2 × rebounds + 1.5 × assists + 2 × steals and blocks, minus turnovers and missed shots. The score is his rise over {lastLabel} and over his best earlier season, with less credit for a second-year jump. Needs {MIP.minutes} minutes a game and {MIP.share * 100}% of games this season, and a regular role last season. Stats through {LEAGUE.box.asOf}.</>
        : <>The score is how far a team is ahead of the record its {lastLabel} finish points to, plus {COY.record * 100}% of its winning percentage. {LEAGUE_SEASON} records from the standings; <a href={coachesJson.source.url} className="underline" target="_blank" rel="noreferrer">coaches</a> as of {coachesJson.asOf}.</>} It ignores injuries, trades and voter opinion. It is not betting advice.</p>
    </div>
  )
}
