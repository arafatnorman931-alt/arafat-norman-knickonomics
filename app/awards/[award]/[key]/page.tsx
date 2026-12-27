import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { TeamLogo } from '@/components/media'
import { Chance, Move, Parts } from '@/components/awards/race/bits'
import { Trend } from '@/components/awards/race/trend'
import { HistoryLink } from '@/components/records/say'
import { FADE, PANEL } from '@/components/records/panel'
import { Portrait } from '@/components/records/portrait'
import { Button, LINE } from '@/components/trades/parts'
import { AWARD_DATA, caseOf, eligibility, fmt, formula, isPlayer, raceOf, same, type Point } from '@/lib/awards/cases'
import { RACES, raceName } from '@/lib/awards/live'
import { AWARD_LIST, wonText } from '@/lib/awards/lists'
import type { AwardId } from '@/lib/awards/types'
import { factsFor } from '@/lib/history/store'
import { longDay } from '@/lib/records/words'
import { TEAM_NOW } from '@/lib/salary/team-names'
import { teamTheme } from '@/lib/teams'

type P = { params: Promise<{ award: string; key: string }> }
const find = (award: string, key: string) => raceOf(award)?.list.find((c) => c.key === key)
export const generateStaticParams = () => RACES.flatMap((r) => (raceOf(r.id)?.list ?? []).map((c) => ({ award: r.id, key: c.key })))
export async function generateMetadata({ params }: P): Promise<Metadata> { const { award, key } = await params, c = find(award, key); return { title: `${c?.name ?? 'Candidate'}: ${raceName(award)} case | A Basketball Omnia` } }
const { f1, pc, sg, nth } = fmt, H = 'text-2xl font-semibold md:text-3xl'
const Points = ({ l, none }: { l: Point[]; none: string }) => (l.length ? <ul className="mt-3 space-y-3">{l.map((p) => <li key={p.key} className="text-lg leading-snug"><b className="block text-xl">{p.label}</b>{p.text}</li>)}</ul> : <p className="mt-3 text-lg text-slate-300">{none}</p>)

export default async function Page({ params }: P) {
  const { award: id, key } = await params, r = raceOf(id), c = find(id, key); if (!r || !c) notFound()
  const k = caseOf(id, c), e = eligibility(id, c), t = teamTheme(c.team), s = c.stats, player = isPlayer(id), ladder = AWARD_DATA.ladder, at = ladder ? ladder.order.findIndex((n) => same(n, c.name)) + 1 : 0, rival = r.list.find((x) => x.key !== c.key)!, i = r.list.indexOf(c)
  const own = (id === 'apoy' ? 'mvp' : id) as AwardId, had = player ? [own, ...(['mvp', 'dpoy', 'fmvp', 'all-nba', 'all-defensive'] as const).filter((a) => a !== own && AWARD_LIST[a])].flatMap((a) => wonText(a, c.key) ?? []) : [], past = player ? factsFor(c.key).filter((f) => f.href && f.kind !== 'award').slice(0, 4) : []
  const rows: [string, string, string][] = player ? [['Points', f1(s.pts), 'pts'], ['Rebounds', f1(s.trb), 'trb'], ['Assists', f1(s.ast), 'ast'], ['Steals', f1(s.stl), 'stl'], ['Blocks', f1(s.blk), 'blk'], ['True shooting', pc(s.ts), 'ts'], ['Usage rate', `${f1(s.usg)}%`, 'usg'], ['Player efficiency rating', f1(s.per), 'per'], ['Box plus-minus', sg(s.bpm), 'bpm'], ['Offensive box plus-minus', sg(s.obpm), 'obpm'], ['Defensive box plus-minus', sg(s.dbpm), 'dbpm'], ['Value over replacement', f1(s.vorp), 'vorp'], ['Win shares (estimated)', f1(s.ws), 'ws'], ['Net rating on the court', sg(s.on), 'on'], ['On/off difference', sg(s.swing), 'swing'], ['Team winning percentage', pc(s.pct), ''], ['Team defensive rating', f1(s.drtg), ''], ['Schedule strength', sg(s.sos), '']]
    : [['Record', `${s.w}–${s.l}`, ''], ['Winning percentage', pc(s.pct), ''], ['Last season', pc(s.last), ''], ['Expected from last season', pc(s.expected), ''], ['Net rating', sg(s.net), ''], ['Offensive rating', f1(s.ortg), ''], ['Defensive rating', f1(s.drtg), ''], ['Schedule strength', sg(s.sos), '']]
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-12">
      <p className="text-base"><Link href={`/awards/${id}`} className="inline-flex min-h-11 items-center underline underline-offset-4">{raceName(id)} race</Link></p>
      <article className={`${PANEL} mt-2 md:grid md:grid-cols-[1fr_1.15fr]`} style={{ backgroundImage: `radial-gradient(80% 100% at 20% 20%, ${t.primary}99 0%, transparent 65%), linear-gradient(180deg, #151a22, #07090d)` }}>
        {player ? <Portrait id={c.key} name={c.name} className={`h-64 md:h-full md:min-h-[24rem] ${FADE}`} /> : <div className="grid h-56 place-items-center md:h-full md:min-h-[20rem]"><TeamLogo team={c.team} size={190} /></div>}
        <div className="flex flex-col gap-3 px-4 pb-6 pt-3 md:justify-center md:px-7 md:py-8">
          <h1 className="text-balance text-5xl font-bold uppercase leading-[0.92] tracking-tight md:text-7xl">{c.name}</h1>
          <p className="flex flex-wrap items-center gap-x-3 text-xl text-slate-200"><TeamLogo team={c.team} size={26} />{TEAM_NOW[c.team] ?? c.team}</p>
          <dl className="flex flex-wrap gap-x-8 gap-y-2"><div><dd className="flex items-center gap-2 text-4xl font-bold tabular-nums">{nth(c.rank)}<Move c={c} /></dd><dt className="text-base text-slate-300">{c.prev ? `was ${nth(c.prev)} the game day before` : 'no earlier rank'}</dt></div><div><dd className="text-4xl font-bold tabular-nums">{c.score.toFixed(1)}</dd><dt className="text-base text-slate-300">score</dt></div>{c.chance !== null && <div><dd><Chance c={c} big /></dd><dt className="text-base text-slate-300">{formula(id).picks ? 'chance to make a team' : 'chance to win'}</dt></div>}</dl>
          <p className="text-lg leading-snug text-slate-200">{e.text}</p>
        </div>
      </article>
      <p className="mt-2 text-sm text-slate-400">{id === 'apoy' ? 'An ABO award, not an NBA one.' : 'An ABO prediction, not an official result.'} Games through {longDay(AWARD_DATA.through)}.</p>

      <div className="mt-10 grid gap-10 lg:grid-cols-3">
        <section aria-labelledby="why-h"><h2 id="why-h" className={H}>Why he belongs here</h2>{k.why.length ? k.why.map((w) => <p key={w} className="mt-3 text-lg leading-snug">{w}</p>) : <p className="mt-3 text-lg text-slate-300">No single part of his case stands out. He ranks here by being solid across the formula.</p>}</section>
        <section aria-labelledby="good-h"><h2 id="good-h" className={H}>Strengths</h2><p className="mt-1 text-base text-slate-400">Better than the other leading candidates</p><Points l={k.strengths} none="Nothing clearly above the other leading candidates." /></section>
        <section aria-labelledby="bad-h"><h2 id="bad-h" className={H}>Weaknesses</h2><p className="mt-1 text-base text-slate-400">Behind the other leading candidates, or a risk</p><Points l={k.weaknesses} none="Nothing clearly below the other leading candidates." /></section>
      </div>

      {had.length + past.length > 0 && <section aria-labelledby="hist-h" className="mt-12"><h2 id="hist-h" className={H}>His place in history</h2>
        {had.length > 0 && <p data-h="case-had" className="mt-3 text-lg leading-relaxed">{had.map((x, n) => <span key={x.href}>{n ? ' · ' : ''}<HistoryLink href={x.href} label={`${c.name}: ${raceName(id)} case`}>{x.text}</HistoryLink></span>)}</p>}
        {past.length > 0 && <ul className="mt-3 grid gap-x-10 gap-y-4 md:grid-cols-2">{past.map((f) => <li key={f.title} data-h={`case-${f.href}`} className="text-lg leading-snug"><b className="block text-xl"><HistoryLink href={f.href!} label={f.title}>{f.title}</HistoryLink></b>{f.text} <span className="text-slate-400">{f.season}</span></li>)}</ul>}
        <p className="mt-3 text-base text-slate-400">This is background. It does not count toward the score.</p></section>}

      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="parts-h"><h2 id="parts-h" className={H}>Where the score comes from</h2><div className={`${PANEL} mt-3 p-3 sm:p-5`}><Parts parts={c.parts} weights={r.weights} other={{ me: c.name, name: `${rival.name} (${nth(rival.rank)})`, parts: rival.parts }} /></div></section>
        <section aria-labelledby="move-h"><h2 id="move-h" className={H}>His rank this season</h2><div className={`${PANEL} mt-3 p-3 sm:p-5`}><Trend days={r.days} floor={40} series={[{ key: c.key, name: c.name, trail: c.trail }]} /></div></section>
      </div>

      <div className="mt-12 grid items-start gap-10 lg:grid-cols-2">
        <section aria-labelledby="num-h"><h2 id="num-h" className={H}>{player ? 'Season statistics' : 'Team numbers'}</h2><div className={`${PANEL} mt-3`}><table className="w-full text-left text-lg"><thead className="sr-only"><tr><th scope="col">Statistic</th><th scope="col">Value</th><th scope="col">Place among candidates</th></tr></thead><tbody>{rows.map(([n, v, x]) => <tr key={n} className={`border-t first:border-t-0 ${LINE}`}><th scope="row" className="px-3 py-1.5 font-medium sm:px-4">{n}</th><td className="px-2 text-right font-bold tabular-nums">{v}</td><td className="w-24 px-3 text-right text-base tabular-nums text-slate-400 sm:px-4">{c.spots?.[x] ? nth(c.spots[x]) : ''}</td></tr>)}</tbody></table></div><p className="mt-2 text-base text-slate-400">{player ? `Places are among the ${r.pool} players ranked for this award. ` : ''}Schedule strength is the average net rating of the teams faced. A dash means the number is not available.</p></section>
        <div className="space-y-10">
          {player && <section aria-labelledby="form-h"><h2 id="form-h" className={H}>Recent form</h2><div className={`${PANEL} mt-3 overflow-x-auto`}><table className="w-full text-right text-lg tabular-nums"><thead className="text-base text-slate-400"><tr><th scope="col" className="px-3 py-2 text-left font-medium sm:px-4">Games</th>{['Pts', 'Reb', 'Ast', 'TS', 'Wins'].map((h) => <th key={h} scope="col" className="px-2 font-medium last:pr-3">{h}</th>)}</tr></thead><tbody>{([['Season', { ...s, w: null }], ['Last 10', c.last10], ['Last 5', c.last5]] as [string, Record<string, number | null> | null][]).map(([n, f]) => <tr key={n} className={`border-t ${LINE}`}><th scope="row" className="px-3 py-1.5 text-left font-medium sm:px-4">{n}</th>{f ? <><td className="px-2">{f1(f.pts)}</td><td className="px-2">{f1(f.trb)}</td><td className="px-2">{f1(f.ast)}</td><td className="px-2">{pc(f.ts)}</td><td className="px-2 pr-3">{f.w ?? ''}</td></> : <td colSpan={5} className="px-3 text-slate-400">Not enough games</td>}</tr>)}</tbody></table></div></section>}
          {id !== 'apoy' && <section aria-labelledby="say-h"><h2 id="say-h" className={H}>Media and voters</h2>{id === 'mvp' && ladder ? <p className="mt-3 text-lg leading-snug">{at ? `No. ${at} on ` : 'Not among the 15 names on '}<a className="underline underline-offset-4" href={ladder.source.url} target="_blank" rel="noreferrer">{ladder.source.label}</a>, {longDay(ladder.date)}{at && ladder.last[at - 1] ? `, after No. ${ladder.last[at - 1]} the week before` : ''}. It is one columnist’s ranking, not a vote.</p> : <p className="mt-3 text-lg leading-snug text-slate-300">No current ranking from a source ABO can use is on file for this award.</p>}</section>}
          <p className="flex flex-wrap gap-3">{player && <Button href={`/player/${c.key}`}>Player profile</Button>}{r.list[i + 1] && <Button href={`/awards/${id}/${r.list[i + 1].key}`}>Next: {r.list[i + 1].name}</Button>}</p>
        </div>
      </div>
    </main>
  )
}
