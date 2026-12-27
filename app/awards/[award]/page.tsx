import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { Chance, Move } from '@/components/awards/race/bits'
import { Compare } from '@/components/awards/race/compare'
import { Trend } from '@/components/awards/race/trend'
import { HistoryLink } from '@/components/records/say'
import { FADE, PANEL } from '@/components/records/panel'
import { Portrait } from '@/components/records/portrait'
import { Button, LINE } from '@/components/trades/parts'
import { AWARD_DATA, FINALISTS, MODEL, caseOf, eligibility, fmt, formula, gaps, isPlayer, partOf, poolText, raceOf, type Cand } from '@/lib/awards/cases'
import { RACES, raceName } from '@/lib/awards/live'
import { AWARD_LIST, awardHref, wonText } from '@/lib/awards/lists'
import type { AwardId } from '@/lib/awards/types'
import { AWARD_WINNERS } from '@/lib/awards/winners'
import { nameOf } from '@/lib/history/store'
import { longDay } from '@/lib/records/words'
import { TEAM_NOW } from '@/lib/salary/team-names'
import { teamTheme } from '@/lib/teams'

type P = { params: Promise<{ award: string }> }
export const generateStaticParams = () => RACES.map((r) => ({ award: r.id }))
export async function generateMetadata({ params }: P): Promise<Metadata> { const { award } = await params; return { title: `${raceName(award)} Race | A Basketball Omnia`, description: `${award === 'apoy' ? 'ABO’s own award for the best overall player' : 'ABO’s prediction'}: top candidates, scores, movement and the full case for each.` } }
const { f1, pc } = fmt, label = (end: number) => `${end - 1}–${String(end).slice(-2)}`, H = 'text-2xl font-semibold md:text-3xl'
const TONE = { good: 'text-emerald-300', warn: 'text-amber-200', plain: 'text-slate-300' }

/** ABO's own award has no history, so its candidates are shown with their MVP awards. */
const official = (id: string) => (id === 'apoy' ? 'mvp' : id) as AwardId
function Row({ c, id }: { c: Cand; id: string }) {
  const k = caseOf(id, c), e = eligibility(id, c), s = c.stats, had = isPlayer(id) ? wonText(official(id), c.key) : null, href = `/awards/${id}/${c.key}`, form = (f: Cand['last5'], n: number) => f && <p key={n}><span className="text-slate-400">Last {n}: </span>{f1(f.pts)} points, {f1(f.trb)} rebounds, {f1(f.ast)} assists. {f.w} wins</p>
  return (
    <li data-candidate={c.key} data-h={`race-${c.key}`} className={`grid gap-x-6 gap-y-3 border-t px-3 py-4 first:border-t-0 sm:px-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.2fr)_minmax(0,1.2fr)] ${LINE}`}>
      <div className="flex items-start gap-3">
        <span className="w-9 shrink-0 text-center"><span className="block text-4xl font-bold leading-none tabular-nums">{c.rank}</span><Move c={c} /></span>
        {isPlayer(id) ? <PlayerHeadshot id={`nba-${c.key}`} nbaId={Number(c.key)} name={c.name} team={c.team} size={68} /> : <TeamLogo team={c.team} size={64} />}
        <div className="min-w-0"><h3 className="text-[1.7rem] font-bold leading-[1.02]"><Link href={href} className="hover:underline">{c.name}</Link></h3><p className="mt-1 flex items-center gap-1.5 text-lg text-slate-300"><TeamLogo team={c.team} size={20} />{TEAM_NOW[c.team] ?? c.team}</p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-4"><span><span className="text-2xl font-bold tabular-nums">{c.score.toFixed(1)}</span> <span className="text-base text-slate-400">score</span></span>{c.chance !== null && <span><Chance c={c} /> <span className="text-base text-slate-400">{formula(id).picks ? 'to make it' : 'to win'}</span></span>}</p></div>
      </div>
      <div className="space-y-1.5 text-lg leading-snug">
        {isPlayer(id) ? <><p className="tabular-nums"><b>{f1(s.pts)}</b> points, <b>{f1(s.trb)}</b> rebounds, <b>{f1(s.ast)}</b> assists{['dpoy', 'all-defensive'].includes(id) ? <>, <b>{f1(s.blk)}</b> blocks, <b>{f1(s.stl)}</b> steals</> : <>, <b>{pc(s.ts)}</b> true shooting</>} in {s.g} games</p>{form(c.last5, 5)}{form(c.last10, 10)}</> : <p className="tabular-nums"><b>{s.w}–{s.l}</b>, from {pc(s.last)} last season. Net rating <b>{fmt.sg(s.net)}</b></p>}
        <p className={TONE[e.tone]}>{e.text}</p>
        {had && <p><span className="text-slate-400">Already has </span><HistoryLink href={had.href} label={`${raceName(id)}: ${c.name}`}>{had.text}</HistoryLink></p>}
      </div>
      <div className="space-y-1.5 text-lg leading-snug">
        {k.strengths[0] && <p><b className="text-emerald-300">For, {k.strengths[0].label.toLowerCase()}: </b>{k.strengths[0].text}</p>}{k.weaknesses[0] && <p><b className="text-rose-300">Against, {k.weaknesses[0].label.toLowerCase()}: </b>{k.weaknesses[0].text}</p>}
        <Link href={href} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Full case<span className="sr-only"> for {c.name}</span></Link>
      </div>
    </li>
  )
}

export default async function Page({ params }: P) {
  const { award: id } = await params, r = raceOf(id); if (!r || !r.list.length) notFound()
  const own = id === 'apoy', name = raceName(id), m = MODEL.awards[id as 'mvp'], picks = formula(id).picks, top = r.list[0], best = caseOf(id, top), t = teamTheme(top.team), tiers = picks ? (picks === 15 ? ['First Team', 'Second Team', 'Third Team'] : ['First Team', 'Second Team']) : null, off = id === 'mvp' ? gaps() : [], five = r.list.slice(0, 5)
  const test = m.after?.test, train = m.after?.train, winners = AWARD_WINNERS[id as 'mvp'] ?? []
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-12">
      <p className="text-base"><Link href="/awards" className="inline-flex min-h-11 items-center underline underline-offset-4">All award races</Link></p>
      <h1 className="text-balance text-4xl font-bold tracking-tight md:text-6xl">{name}</h1>
      <p className="mt-3 max-w-3xl text-lg text-slate-200">{own ? 'ABO’s own award for the best overall player this season. It never looks at NBA voting, ladders or team record.' : `ABO’s prediction of how the ${AWARD_DATA.season} vote will go, from the numbers so far. It is not an official result.`}</p>
      <p className="mt-2 text-sm text-slate-400">Games through {longDay(AWARD_DATA.through)}. Updated <time dateTime={AWARD_DATA.updated}>{new Date(AWARD_DATA.updated).toLocaleString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })} ET</time>. {AWARD_DATA.games} of {AWARD_DATA.of} games played.</p>

      <article className={`${PANEL} mt-6 md:grid md:grid-cols-[1fr_1.15fr]`} style={{ backgroundImage: `radial-gradient(80% 100% at 20% 20%, ${t.primary}99 0%, transparent 65%), linear-gradient(180deg, #151a22, #07090d)` }}>
        {isPlayer(id) ? <Portrait id={top.key} name={top.name} className={`h-64 md:h-full md:min-h-[24rem] ${FADE}`} /> : <div className="grid h-56 place-items-center md:h-full md:min-h-[20rem]"><TeamLogo team={top.team} size={190} /></div>}
        <div className="flex flex-col gap-3 px-4 pb-6 pt-3 md:justify-center md:px-7 md:py-8">
          <p className="text-lg text-[var(--team-accent)]">{own ? 'Leading today' : picks ? 'Top of the list' : 'ABO’s favorite'}</p>
          <h2 className="text-balance text-5xl font-bold uppercase leading-[0.92] tracking-tight md:text-7xl">{top.name}</h2>
          <p className="flex flex-wrap items-baseline gap-x-8 gap-y-1"><span><span className="text-4xl font-bold tabular-nums">{top.score.toFixed(1)}</span> <span className="text-lg text-slate-300">score</span></span>{top.chance !== null && <span><Chance c={top} big /> <span className="text-lg text-slate-300">{picks ? 'chance to make a team' : 'chance to win'}</span></span>}</p>
          {best.why.map((w) => <p key={w} className="text-xl leading-snug text-slate-100">{w}</p>)}
          <p className="pt-1"><Button solid href={`/awards/${id}/${top.key}`}>See the full case</Button></p>
        </div>
      </article>
      {!own && !r.chances && <p className="mt-3 max-w-3xl text-base text-slate-300">{id === 'clutch' ? 'No win chances here. This award has only been given four times, which is too few to test a percentage.' : 'No chances are shown right now. At this point of the season, ABO’s percentages for this award did not match past seasons closely enough.'}</p>}

      {(tiers ?? [null]).map((tier, n) => (
        <section key={tier ?? 'all'} aria-label={tier ?? 'Top 10'} className="mt-10">
          <h2 className={H}>{tier ?? 'Top 10'}</h2>
          <ol className={`${PANEL} mt-3`}>{r.list.slice(tier ? n * 5 : 0, tier ? n * 5 + 5 : 10).map((c) => <Row key={c.key} c={c} id={id} />)}</ol>
        </section>
      ))}
      {r.next.length > 0 && <p className="mt-3 text-base text-slate-300">Next in line: {r.next.map((x) => x[1]).join(', ')}.</p>}
      <p className="mt-3 text-base text-slate-400">{r.pool} {isPlayer(id) ? 'players' : 'coaches'} ranked: {poolText(id)}. Arrows show the change since the last game day.{r.out.length ? ` Ruled out by the 65-game rule: ${r.out.map((x) => x.name).join(', ')}.` : ''}</p>

      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="trend-h"><h2 id="trend-h" className={H}>How the race has moved</h2><div className={`${PANEL} mt-3 p-3 sm:p-5`}><Trend days={r.days} series={five.map((c) => ({ key: c.key, name: c.name, trail: c.trail }))} /></div><p className="mt-2 text-base text-slate-400">Today’s top five. Each day is worked out again from the box scores up to that day{id === 'mvp' ? ', without the ladder' : ''}.</p></section>
        <section aria-labelledby="cmp-h"><h2 id="cmp-h" className={H}>Compare two candidates</h2><div className={`${PANEL} mt-3 p-3 sm:p-5`}><Compare coach={!isPlayer(id)} weights={r.weights} list={r.list.map(({ key, name: nm, team, rank, prev, score, chance, over, parts }) => ({ key, name: nm, team, rank, prev, score, chance, over, parts }))} /></div></section>
      </div>

      {!own && <section aria-labelledby="ext-h" className="mt-12"><h2 id="ext-h" className={H}>What others say</h2>
        {id === 'mvp' && AWARD_DATA.ladder ? <><p className="mt-2 max-w-3xl text-lg text-slate-200"><a href={AWARD_DATA.ladder.source.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{AWARD_DATA.ladder.source.label}</a>, {longDay(AWARD_DATA.ladder.date)}. It is one columnist’s ranking, not a vote. It counts for 5% of ABO’s MVP score.</p>
          <ol className={`${PANEL} mt-3 grid grid-cols-2 sm:grid-cols-5`}>{AWARD_DATA.ladder.order.slice(0, 10).map((n, i) => <li key={n} className={`border-b px-3 py-2.5 text-lg leading-tight ${LINE}`}><span className="text-slate-400">{i + 1}</span> <b>{n}</b><span className="block text-base text-slate-400">ABO: {r.list.find((c) => c.name === n)?.rank ?? 'outside the top 10'}</span></li>)}</ol>
          {off.length > 0 && <><h3 className="mt-6 text-xl font-semibold">Where they disagree</h3><ul className="mt-2 space-y-3">{off.map(({ c, ladder, text }) => <li key={c.key} className="max-w-3xl text-lg leading-snug"><b>{c.name}</b>: ABO {c.rank}, ladder {ladder || 'not in the top 15'}. {text}</li>)}</ul></>}</>
          : <p className="mt-2 max-w-3xl text-lg text-slate-300">No current ranking from a source ABO can use is on file for this award, so nothing here is compared and voter opinion is not part of the score.</p>}</section>}

      <section aria-labelledby="how-h" className="mt-12"><h2 id="how-h" className={H}>How the score works</h2>
        <p className="mt-2 max-w-3xl text-lg text-slate-200">{own ? 'The formula was set by ABO and is never adjusted to match a vote.' : id === 'clutch' ? 'Four past seasons are too few to adjust a formula, so the starting weights are used as they are.' : m.changed ? `ABO set starting weights, then adjusted them on ${label(MODEL.train[0])} to ${label(MODEL.train[1])}. Later seasons were kept aside for the test.` : `ABO tried adjusting the starting weights on ${label(MODEL.train[0])} to ${label(MODEL.train[1])}. It did not help, so they were kept.`}</p>
        <div className={`${PANEL} mt-3 overflow-x-auto`}><table className="w-full text-left text-lg"><thead className="text-base text-slate-400"><tr><th scope="col" className="px-3 py-2 font-medium sm:px-4">Part</th><th scope="col" className="px-2 text-right font-medium">Started at</th><th scope="col" className="px-3 text-right font-medium sm:px-4">Now</th></tr></thead>
          <tbody>{Object.keys({ ...m.start, ...r.weights }).sort((a, b) => (r.weights[b] ?? 0) - (r.weights[a] ?? 0)).map((k) => <tr key={k} className={`border-t align-top ${LINE}`}><th scope="row" className="px-3 py-2 font-semibold sm:px-4">{partOf(k).label}<span className="block text-base font-normal leading-snug text-slate-400">{partOf(k).about}</span></th><td className="px-2 py-2 text-right tabular-nums">{id === 'mvp' ? { production: 25, impact: 25, team: 20, efficiency: 15, available: 10, sentiment: 5 }[k] : Math.round((m.start[k] ?? 0) * 100)}%</td><td className="px-3 py-2 text-right font-semibold tabular-nums sm:px-4">{Math.round((r.weights[k] ?? 0) * 100)}%</td></tr>)}</tbody></table></div>
        <p className="mt-2 max-w-3xl text-base text-slate-400">Each part is measured against regular rotation players, so different statistics can be added fairly. {Object.keys(m.start).some((k) => m.start[k] >= 0.05 && (r.weights[k] ?? 0) < 0.01) ? 'A part at 0% told ABO nothing more about past votes once the others were counted. ' : ''}Statistics that say nearly the same thing share one part. Rates from few minutes are pulled toward average. Estimated plus-minus (EPM) belongs to another site and is not used. <Link href="/methodology#award-races" className="underline">Full method</Link></p>
      </section>

      {m.past && <section aria-labelledby="past-h" className="mt-12"><h2 id="past-h" className={H}>Who would have won before</h2><p className="mt-2 max-w-3xl text-lg text-slate-200">The same formula on the last 20 seasons. It agreed with the MVP vote {m.past.filter((p) => p.top[0][0] === p.mvp).length} times, although it never tries to.</p>
        <ol className={`${PANEL} mt-3 grid sm:grid-cols-2 lg:grid-cols-4`}>{[...m.past].reverse().map((p) => <li key={p.end} data-h={`past-${p.end}`} className={`flex items-center gap-3 border-b px-3 py-2.5 ${LINE}`}><PlayerHeadshot id={`nba-${p.top[0][0]}`} nbaId={Number(p.top[0][0])} name={nameOf(p.top[0][0])} team={p.top[0][2]} size={44} /><span className="text-lg leading-tight"><span className="block text-base text-slate-400">{label(p.end)}</span><b>{nameOf(p.top[0][0])}</b>{p.mvp && p.mvp !== p.top[0][0] && <span className="block text-base text-slate-400">MVP: <HistoryLink href={awardHref('mvp', p.mvp)!} label={`${label(p.end)}, ${name}`}>{nameOf(p.mvp)}</HistoryLink></span>}</span></li>)}</ol></section>}
      {m.results && <section aria-labelledby="test-h" className="mt-12"><h2 id="test-h" className={H}>How it did on past seasons</h2>
        <p className="mt-2 max-w-3xl text-lg text-slate-200">{picks ? `On ${test.seasons} seasons it had not seen, it named ${test.hits} of the ${test.of} players picked.` : `On ${test.seasons} seasons ${id === 'clutch' ? '' : 'it had not seen'}, its favorite won ${test.first}, and the winner was in its top three ${test.three} times.`}{train ? (picks ? ` On the ${train.seasons} it learned from, ${train.hits} of ${train.of}.` : ` On the ${train.seasons} it learned from, ${train.first} and ${train.three}.`) : ''}{m.changed && m.before ? (picks ? ` The starting weights named ${m.before.test.hits} on the unseen seasons.` : ` The starting weights got ${m.before.test.first} of the unseen seasons.`) : ''}</p>
        <div className={`${PANEL} mt-3 max-h-[32rem] overflow-auto`}><table className="w-full text-left text-lg"><thead className="sticky top-0 bg-[#0d1117] text-base text-slate-400"><tr><th scope="col" className="px-3 py-2 font-medium sm:px-4">Season</th>{!picks && <th scope="col" className="px-2 font-medium">ABO’s top three</th>}<th scope="col" className="px-2 font-medium">{picks ? 'Players named' : 'Winner'}</th>{!picks && <th scope="col" className="px-3 text-right font-medium sm:px-4">Winner’s ABO rank</th>}</tr></thead>
          <tbody>{[...m.results].reverse().map((x) => <tr key={x.end} data-h={`res-${x.end}`} className={`border-t ${LINE}`}><th scope="row" className="whitespace-nowrap px-3 py-1.5 font-medium tabular-nums sm:px-4">{label(x.end)}{id !== 'clutch' && x.end > MODEL.train[1] && <span className="ml-2 text-sm font-normal text-slate-400">unseen</span>}</th>{!picks && <td className="px-2">{isPlayer(id) ? nameOf(x.top[0][0]) : TEAM_NOW[x.top[0][0]] ?? x.top[0][0]}<span className="block text-base leading-tight text-slate-400">then {x.top.slice(1, 3).map((q) => (isPlayer(id) ? nameOf(q[0]) : TEAM_NOW[q[0]] ?? q[0])).join(', ')}</span></td>}<td className="px-2">{picks ? `${x.hits} of ${picks}` : winners.filter((w) => w.end === x.end).map((w, i) => <span key={w.name}>{i ? ' and ' : ''}{w.id && AWARD_LIST[id as AwardId] ? <HistoryLink href={awardHref(id as AwardId, w.id)!} label={`${name}, ${label(x.end)}`}>{w.name}</HistoryLink> : w.name}</span>)}</td>{!picks && <td className={`px-3 text-right tabular-nums sm:px-4 ${x.rank === 1 ? 'font-bold text-emerald-300' : ''}`}>{x.rank ?? 'Not ranked'}</td>}</tr>)}</tbody></table></div>
        {m.finalists && <p className="mt-2 max-w-3xl text-base text-slate-300">Of the top three in each vote since 2020–21, {m.finalists.reduce((a, x) => a + x[1], 0)} of {m.finalists.reduce((a, x) => a + x[2], 0)} were in ABO’s top 10. <a className="underline" href={FINALISTS.sources['2025']} target="_blank" rel="noreferrer">NBA results</a></p>}
        {r.chances && r.stage !== null && m.chance && <details className="mt-3 max-w-3xl text-lg"><summary className="flex min-h-11 cursor-pointer items-center font-semibold underline underline-offset-4">Are the percentages fair?</summary><p className="text-slate-200">ABO made the same predictions with about {Math.round(r.stage * 100)}% of the season played, for each of the last 20 seasons, using a formula that had not seen that season.</p><ul className="mt-2 space-y-1 tabular-nums">{m.chance[String(r.stage)].bins.filter((b) => b[2] > 0).map((b) => <li key={b[0]}>Given {Math.round(b[0] * 100)}% to {Math.round(b[1] * 100)}%: {Math.round((b[3] ?? 0) * 100)}% on average, and it happened {Math.round((b[4] ?? 0) * 100)}% of the time, in {b[2]} cases.</li>)}</ul><p className="mt-2 text-slate-300">“Over” means the score is stronger than any the tests could check.</p></details>}
      </section>}
      <p data-h="race-end" className="mt-10 flex flex-wrap items-center gap-3">{!own && AWARD_LIST[id as AwardId] && <HistoryLink href={awardHref(id as AwardId)!} label={name} className="inline-flex min-h-11 items-center rounded-full bg-[var(--team-accent)] px-5 font-semibold text-slate-950 hover:brightness-110">Full list: {AWARD_LIST[id as AwardId]!.title}</HistoryLink>}{!own && <Button href="/awards#winners">Past winners</Button>}{['mvp', 'roy'].includes(id) && <Button href={`/awards?award=${id}#votes`}>Past vote counts</Button>}</p>
    </main>
  )
}
