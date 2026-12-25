import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { ACCENT, LINE, ScoreBox, mil } from '@/components/trades/parts'
import { ordinal, type Asset, type Result, type Side } from '@/lib/trades/engine'

const n1 = (n: number) => n.toFixed(1), pct = (n: number) => `${(100 * n).toFixed(1)}%`
const ROWS: [string, (s: Side) => string, (s: Side) => number, boolean | null][] = [
  ['Offensive rating', (s) => n1(s.ortg), (s) => s.ortg, true], ['Defensive rating', (s) => n1(s.drtg), (s) => s.drtg, false], ['Net rating, expected', (s) => `${s.net >= 0 ? '+' : '−'}${n1(Math.abs(s.net))}`, (s) => s.net, true],
  ['Projected wins', (s) => `${Math.round(s.wins)} (${Math.round(s.low)}–${Math.round(s.high)})`, (s) => s.wins, true], ['Threes made, 3P%', (s) => `${n1(s.threes * s.tpp)}, ${pct(s.tpp)}`, (s) => s.threes * s.tpp, true], ['Assists', (s) => n1(s.ast), (s) => s.ast, true], ['Rebounds', (s) => n1(s.reb), (s) => s.reb, true], ['Steals and blocks', (s) => n1(s.stocks), (s) => s.stocks, true],
  ['Points from top three', (s) => pct(s.top3), (s) => s.top3, null], ['Bench impact', (s) => `${s.bench >= 0 ? '+' : '−'}${n1(Math.abs(s.bench))}`, (s) => s.bench, true], ['Average age', (s) => n1(s.age), (s) => s.age, null], ['Payroll', (s) => mil(s.payroll), (s) => s.payroll, false], ['Owed after this season', (s) => mil(s.owed), (s) => s.owed, false],
]
export type Ranked = { before: number; after: number }
const outlook = (r: number) => (r <= 4 ? 'Title contender' : r <= 10 ? 'Likely playoff team' : r <= 20 ? 'Play-in range' : 'Lottery range')
/** One trade, side by side for every team in it. */
export function Deal({ result, find, names, ranks, open = false }: { result: Result; find: (id: string) => Asset; names: Record<string, string>; ranks: Ranked[]; open?: boolean }) {
  return (
    <div className={`grid gap-px bg-white/[0.12] ${result.teams.length > 1 ? 'lg:grid-cols-2' : ''}`}>
      {result.teams.map(({ leg, check, before, after, score }, i) => (
        <section key={leg.team} aria-label={names[leg.team]} className="bg-[#07090d] p-3 sm:p-4">
          <h4 className="flex items-center gap-2 text-2xl font-bold leading-none"><TeamLogo team={leg.team} size={30} />{names[leg.team]}</h4>
          <p className="mt-3 text-base font-semibold text-slate-400">Gets</p>
          <ul>{leg.in.length ? leg.in.map((id) => { const p = find(id); return <li key={id} className={`flex items-center gap-2.5 border-t py-1.5 first:border-t-0 ${LINE}`}><PlayerHeadshot id={`nba-${p.nba}`} nbaId={Number(p.nba)} name={p.name} team={p.team} size={36} /><span className="min-w-0 flex-1 text-lg font-semibold leading-tight">{p.name}<span className="block text-sm font-medium text-slate-400">{[p.pos, p.age].filter(Boolean).join(', ')}{p.line ? `. ${p.line}` : '. No games this season'}</span></span><span className="shrink-0 text-right leading-tight"><span className="block text-lg font-semibold tabular-nums">{mil(p.salary)}</span><span className="block text-sm text-slate-400">{p.later === null ? 'later years not on file' : p.later.length ? `+ ${p.later.length} ${p.later.length === 1 ? 'year' : 'years'}` : 'expiring'}</span></span></li> }) : <li className="py-1.5 text-lg">No player. {check.sent ? 'It opens a roster spot.' : ''}</li>}</ul>
          <p className={`mt-3 border-l-[3px] pl-2.5 text-base leading-snug ${check.ok ? 'border-emerald-400' : 'border-rose-400'}`}><span className="font-semibold">{check.ok ? 'Allowed. ' : 'Not allowed. '}</span>{check.problems.length ? check.problems.join(' ') : check.rule}</p>
          {check.notes.map((n) => <p key={n} className="mt-1.5 pl-3 text-sm leading-snug text-amber-100/90">{n}</p>)}
          <p className="mt-2 text-base text-slate-300">{check.status} after the trade. Sends {mil(check.sent)}, takes back {mil(check.back)}.</p>
          <details open={open} className={`mt-2 border-t ${LINE}`}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center text-lg font-semibold underline decoration-white/30 underline-offset-4 [&::-webkit-details-marker]:hidden">Before and after</summary>
            <table className="w-full text-base"><thead><tr className="text-sm text-slate-400"><th scope="col" className="py-1 text-left font-medium">Per game or per 100</th><th scope="col" className="text-right font-medium">Now</th><th scope="col" className="text-right font-medium">After</th></tr></thead>
              <tbody>{ROWS.map(([name, show, num, up]) => { const d = num(after) - num(before), good = up !== null && Math.abs(d) > 1e-6 && show(before) !== show(after) ? (d > 0) === up : null; return <tr key={name} className={`border-t ${LINE}`}><th scope="row" className="py-1.5 text-left font-medium text-slate-300">{name}</th><td className="text-right tabular-nums">{show(before)}</td><td className={`pl-2 text-right font-semibold tabular-nums ${good === null ? '' : good ? 'text-emerald-300' : 'text-rose-300'}`}>{show(after)}{good !== null && <span className="sr-only">{good ? ', better' : ', worse'}</span>}</td></tr> })}
                <tr className={`border-t ${LINE}`}><th scope="row" className="py-1.5 text-left font-medium text-slate-300">Outlook</th><td className="text-right">{outlook(ranks[i].before)}</td><td className="pl-2 text-right font-semibold">{outlook(ranks[i].after)}</td></tr></tbody></table>
            <p className="mt-2 text-base leading-snug"><span className="text-slate-400">Likely starters after: </span>{after.starters.map((id) => find(id).name).join(', ')}.</p>
            <p className="mt-1.5 text-base leading-snug"><span className="text-slate-400">What it fixes: </span>{fixes(before, after, true)}</p><p className="mt-1.5 pb-2 text-base leading-snug"><span className="text-slate-400">What it hurts: </span>{fixes(before, after, false)}</p>
          </details>
          <div className={`border-t pt-1 ${LINE}`}><ScoreBox total={score.total} parts={score.parts} label={`Score for ${names[leg.team].split(' ').at(-1)}`} /></div>
          <p className="sr-only">Expected rank {ordinal(ranks[i].before)} before, {ordinal(ranks[i].after)} after.</p>
        </section>
      ))}
    </div>
  )
}
function fixes(b: Side, a: Side, good: boolean): string {
  const l: [string, number, number][] = [['scoring', a.ortg - b.ortg, 0.4], ['defense', b.drtg - a.drtg, 0.4], ['shooting from three', a.threes * a.tpp - b.threes * b.tpp, 0.5], ['passing', a.ast - b.ast, 0.8], ['rebounding', a.reb - b.reb, 0.8], ['steals and blocks', a.stocks - b.stocks, 0.35], ['the bench', a.bench - b.bench, 0.4], ['payroll', (b.payroll - a.payroll) / 1e6, 1.5]]
  const hit = l.filter(([, d, min]) => (good ? d >= min : d <= -min)).map((x) => x[0]); return hit.length ? `${hit.length > 1 ? `${hit.slice(0, -1).join(', ')} and ${hit.at(-1)}` : hit[0]}.`.replace(/^./, (c) => c.toUpperCase()) : 'Nothing large.'
}
export const verdictText = (ok: boolean) => <span className={`font-semibold ${ok ? 'text-emerald-300' : 'text-rose-300'}`}>{ok ? 'Passes the rules ABO can check' : 'Not allowed'}</span>
export { ACCENT }
