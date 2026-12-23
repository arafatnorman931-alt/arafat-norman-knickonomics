import { CareerChart } from '@/components/breakers/career-chart'
import { FactList } from '@/components/player/history-sections'
import { seasonLabel } from '@/lib/history/engine'
import { LAST, type PROFILES } from '@/lib/breakers/data'
import { CURRENT_CAP_SEASON } from '@/lib/salary-cap'
import { CpiNote, NowLine, SalaryPair } from '@/components/salary/salary-now'
import { usd } from '@/lib/payroll'

const panel = 'rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6'
const one = (v: number | null) => (v === null ? null : v.toFixed(1))
const ord = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
const span = (a: number, b: number) => `${seasonLabel(a)} to ${seasonLabel(b)}`
const Archive = () => <a href="https://www.databasebasketball.com/stats_download.htm" target="_blank" rel="noreferrer" className="underline underline-offset-4">DatabaseBasketball archive</a>
const Modern = () => <a href="https://github.com/sportsdataverse/hoopR-nba-data" target="_blank" rel="noreferrer" className="underline underline-offset-4">SportsDataverse box scores</a>
const Stats = ({ items }: { items: [string, string | null][] }) => <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-3">{items.filter(([, v]) => v !== null).map(([k, v]) => <div key={k}><dt className="text-xs text-slate-400">{k}</dt><dd className="mt-0.5 text-xl font-semibold tabular-nums">{v}</dd></div>)}</dl>

export function PlayerHistory({ profile: p }: { profile: (typeof PROFILES)[number] }) {
  const last = p.player.name.split(' ').slice(1).join(' ')
  const w = p.prime, po = p.playoffs
  const finished = p.seasons.filter((s) => !s.live)
  const later = finished.some((s) => s.end > LAST)
  const total = p.pay.reduce((a, r) => a + r.salary, 0), totalNow = p.pay.every((r) => r.now !== null) ? p.pay.reduce((a, r) => a + r.now!, 0) : null
  return (
    <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4">
      <section className={panel}>
        <h3 className="text-xl font-semibold">Prime seasons</h3>
        {w ? <>
          <p className="mt-1 text-sm text-slate-300">Best five years in a row{p.complete || later ? '' : `, counting seasons through ${seasonLabel(LAST)}`}: <strong className="text-white">{span(w.from, w.to)}</strong>, by {{ per: 'PER', production: 'points, rebounds and assists a game', points: 'points a game' }[w.by]}.</p>
          <Stats items={[['Points', one(w.pts)], ['Rebounds', one(w.trb)], ['Assists', one(w.ast)], ['True shooting', w.ts === null ? null : `${(w.ts * 100).toFixed(1)}%`], ['PER', one(w.per)], ['Games', String(w.g)]]} />
        </> : <p className="mt-1 text-sm text-slate-300">{last} does not have five completed seasons in a row on file. </p>}
        {finished.length > 1 && <div className="mt-5 border-t border-white/15 pt-5"><CareerChart name={p.player.name} seasons={p.seasons} prime={w} /></div>}
        {finished.length > 0 && <p className="mt-3 text-xs text-slate-400">Sources: <Archive /> to 2009–10, <Modern /> after that. PER starts in 1977–78.</p>}
      </section>

      {p.stretches.length > 0 && <section className={panel}>
        <h3 className="text-xl font-semibold">Historic stretches</h3>
        <p className="mt-1 text-sm text-slate-300">Best average over three straight seasons, ranked against every player through {seasonLabel(LAST)}.</p>
        <ul className="mt-3 divide-y divide-white/10">{p.stretches.map((s) => <li key={s.word} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3"><span><strong className="text-lg tabular-nums">{s.value.toFixed(1)}</strong> {s.word} a game <span className="text-sm text-slate-400">{span(s.from, s.to)}</span></span><span className="text-sm text-slate-300">{s.rank === 1 ? 'Highest' : `${ord(s.rank)} highest`} of {s.of.toLocaleString('en-US')} players</span></li>)}</ul>
        <p className="mt-2 text-xs text-slate-400">Each season needs 70% of the schedule. Each player counts once, with his best stretch.</p>
      </section>}

      {po && <section className={panel}>
        <h3 className="text-xl font-semibold">Playoffs{p.complete ? '' : ` through ${seasonLabel(LAST)}`}</h3>
        <Stats items={[['Points', one(po.pts)], ['Rebounds', one(po.trb)], ['Assists', one(po.ast)], ['Games', String(po.g)]]} />
        {po.best && <p className="mt-4 text-sm text-slate-300">Highest-scoring run of 10 or more games: <strong className="text-white">{po.best.pts.toFixed(1)} points</strong>{po.best.trb !== null && `, ${po.best.trb.toFixed(1)} rebounds`}{po.best.ast !== null && ` and ${po.best.ast.toFixed(1)} assists`} a game over {po.best.g} games in {po.best.end}.</p>}
      </section>}

      {p.facts.length > 0 && <section className={panel}><h3 className="text-xl font-semibold">Rare company</h3><FactList facts={p.facts} /></section>}

      <section className={panel}>
        <h3 className="text-xl font-semibold">Salaries on file</h3>
        {p.pay.length === 0 ? <p className="mt-1 text-sm text-slate-300">No published salary for {last} is on file yet.</p> : <>
          <p className="mt-1 text-sm text-slate-300">{p.pay.length} {p.pay.length === 1 ? 'season' : 'seasons'}, {usd.format(total)} in all. Seasons not on file are not counted.</p><div className="mt-3 max-w-md rounded-xl border border-white/10 bg-white/5 p-4"><SalaryPair amount={total} now={totalNow} /></div>
          <div className="relative mt-3 max-h-96 overflow-auto"><table className="w-full min-w-[460px] text-sm"><thead className="sticky top-0 bg-slate-950 text-xs text-slate-400"><tr><th scope="col" className="py-2 text-left font-normal">Season</th><th scope="col" className="text-right font-normal">Original Salary<span className="block text-sky-300">Salary Now</span></th><th scope="col" className="text-right font-normal">Share of cap</th><th scope="col" className="text-right font-normal">In {CURRENT_CAP_SEASON} cap dollars</th><th scope="col" className="pl-4 text-left font-normal">Source</th></tr></thead>
            <tbody>{p.pay.map((r) => <tr key={r.year} className="border-t border-white/10 tabular-nums"><th scope="row" className="py-2 text-left font-medium">{r.season}</th><td className="py-2 text-right font-semibold">{usd.format(r.salary)}<NowLine now={r.now} className="font-semibold" /></td><td className="text-right">{r.cap === null ? '—' : `${(r.cap * 100).toFixed(1)}%`}</td><td className="text-right">{r.capNow === null ? '—' : usd.format(r.capNow)}</td><td className="pl-4"><a href={r.source} target="_blank" rel="noreferrer" className="underline underline-offset-4">Source<span className="sr-only"> for {r.season}</span></a></td></tr>)}</tbody></table></div>
          <p className="mt-2 text-xs text-slate-400">Listed contract salary for the season, not take-home pay. Cap dollars are an estimate: the same share of today’s salary cap, which is not the same as inflation.</p><CpiNote current />
        </>}
      </section>
      {p.id && <p className="px-1 text-sm"><a href={`/player/${p.id}`} className="inline-flex min-h-11 items-center underline underline-offset-4">Open {p.player.name}’s full profile</a></p>}
    </div>
  )
}
