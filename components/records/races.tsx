import Link from 'next/link'
import { Portrait } from '@/components/records/portrait'
import { LADDER, ODDS, awardRaces, recordRaces, sayChance, verdict, type AwardRace, type Contender, type RecordRace } from '@/lib/records/races'
import { longDay } from '@/lib/records/words'
import { TEAM_NOW } from '@/lib/salary/team-names'
import { teamTheme } from '@/lib/teams'

export const PANEL = 'overflow-hidden rounded-md border border-white/[0.12] bg-[#07090d] [font-family:var(--font-condensed),var(--font-condensed-ext),var(--font-geist-sans),sans-serif]'
const ACCENT = 'text-[var(--team-accent)]', RULE = 'border-white/[0.12]', n0 = (n: number) => n.toLocaleString('en-US')
export const glow = (team: string) => ({ backgroundImage: `radial-gradient(120% 80% at 50% 30%, ${teamTheme(team || 'NBA').primary}66 0%, transparent 75%), linear-gradient(180deg, #171b22 0%, #07090d 78%)` })
export const FADE = '[mask-image:linear-gradient(180deg,transparent,#000_5%,#000_62%,transparent_94%)]'

/** Now, the goal, and where players in his place usually end up. */
function Track({ r }: { r: RecordRace }) {
  const end = Math.max(r.mark, r.high) + (Math.max(r.mark, r.high) - r.have) * 0.04, at = (v: number) => `${(100 * (v - r.have)) / (end - r.have)}%`
  return (
    <div className="px-3 pb-3 pt-4 sm:px-4">
      <div role="img" aria-label={`Now ${n0(r.have)}. Goal ${n0(r.mark)}. Most likely finish ${n0(r.likely)}, usually between ${n0(r.low)} and ${n0(r.high)}.`} className="relative h-7">
        <span className="absolute inset-x-0 top-3 h-1 rounded-full bg-white/[0.14]" />
        <span className="absolute top-2 h-3 rounded-full bg-[color-mix(in_srgb,var(--team-accent)_38%,transparent)]" style={{ left: at(r.low), width: `calc(${at(r.high)} - ${at(r.low)})` }} />
        <span className="absolute top-1 h-5 w-[3px] -translate-x-1/2 rounded-full bg-[var(--team-accent)]" style={{ left: at(r.likely) }} />
        <span className="absolute top-0 h-7 w-[2px] -translate-x-1/2 bg-white" style={{ left: at(r.mark) }} />
      </div>
      <dl className="mt-1.5 grid grid-cols-3 text-base leading-tight">
        <div><dt className="text-sm text-slate-400">Now</dt><dd className="font-semibold tabular-nums">{n0(r.have)}</dd></div>
        <div className="text-center"><dt className="text-sm text-slate-400"><span aria-hidden="true" className="mr-1 inline-block h-2.5 w-[3px] rounded-full bg-[var(--team-accent)] align-[-1px]" />Likely finish</dt><dd className={`font-semibold tabular-nums ${ACCENT}`}>{n0(r.likely)}</dd></div>
        <div className="text-right"><dt className="text-sm text-slate-400"><span aria-hidden="true" className="mr-1 inline-block h-2.5 w-[2px] bg-white align-[-1px]" />Goal</dt><dd className="font-semibold tabular-nums">{n0(r.mark)}</dd></div>
      </dl>
    </div>
  )
}

function Ladder({ r }: { r: RecordRace }) {
  return (
    <ol className={`border-t ${RULE}`}>
      {r.ladder.map((x) => (
        <li key={x.id} className="border-b border-white/[0.09] last:border-b-0"><Link prefetch={false} href={`/player/${x.id}`} className="flex min-h-12 items-center gap-2.5 px-3 py-1.5 text-[17px] leading-tight hover:bg-white/[0.06] sm:px-4">
          <span className="w-6 shrink-0 text-right tabular-nums text-slate-400">{x.rank}</span>
          <span className="min-w-0 flex-1 font-medium">{x.name}<span className="block text-sm text-slate-400">{x.value} · {x.need} away{x.games ? `, about ${x.games} ${x.games === 1 ? 'game' : 'games'}` : x.active ? ', still playing' : ''}</span></span>
          <span className="shrink-0 text-right font-semibold tabular-nums">{sayChance(x.chance)}</span>
        </Link></li>
      ))}
    </ol>
  )
}

function Lead({ r }: { r: RecordRace }) {
  return (
    <article data-race={r.key} className={`${PANEL} mt-4 md:grid md:grid-cols-[19rem_1fr]`}>
      <div className="relative" style={glow(r.team)}><Portrait id={r.id} name={r.name} fit="object-contain object-bottom md:object-cover" className={`h-52 md:h-[30rem] ${FADE}`} /></div>
      <div className={`md:border-l ${RULE}`}>
        <div className="px-3 pt-3 sm:px-4 sm:pt-4"><p className={`text-base font-semibold ${ACCENT}`}>{TEAM_NOW[r.team]}{r.status && `. ${r.status}`}</p>
          <h3 className="mt-1 text-balance text-[2rem] font-bold uppercase leading-[0.98] tracking-tight sm:text-4xl">{r.question}</h3>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-3"><span className={`text-4xl font-bold tabular-nums ${ACCENT}`}>{sayChance(r.chance)}</span><span className="text-xl font-semibold">{verdict(r.chance)}</span></p>
          <p className="mt-2 text-lg leading-snug text-slate-200">{r.everyText}</p></div>
        <Track r={r} />
        {r.ladder.length > 0 && <><h4 className="px-3 pb-2 pt-1 text-lg font-semibold sm:px-4">Who he has to pass, and his chance to do it</h4><Ladder r={r} /></>}
      </div>
    </article>
  )
}

function Card({ r }: { r: RecordRace }) {
  return (
    <article data-race={r.key} className={`${PANEL} w-full`}>
      <div className="grid grid-cols-[6.5rem_1fr]">
        <div style={glow(r.team)}><Portrait id={r.id} name={r.name} lazy fit="object-cover object-bottom" className={`h-full min-h-36 ${FADE}`} /></div>
        <div className="min-w-0 px-3 pb-2 pt-3"><h3 className="text-balance text-[1.45rem] font-bold leading-[1.02]">{r.question}</h3>
          <p className="mt-2 leading-tight"><span className={`text-2xl font-bold tabular-nums ${ACCENT}`}>{sayChance(r.chance)}</span><span className="block text-base font-medium text-slate-200">{verdict(r.chance)}{r.status && `. ${r.status}`}</span></p></div>
      </div>
      <Track r={r} />
      <p className={`border-t px-3 py-2.5 text-base leading-snug text-slate-300 ${RULE}`}>{r.everyText}</p>
      {r.ladder.length > 0 && <details className={`group border-t ${RULE}`}><summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-3 text-lg font-semibold hover:bg-white/[0.06] [&::-webkit-details-marker]:hidden"><span>{r.key.includes('rank') ? 'Who he has to pass' : 'Who he can pass on the way'}</span><svg aria-hidden="true" width="14" height="9" viewBox="0 0 14 9" fill="none" stroke="currentColor" strokeWidth="2" className={`transition-transform group-open:rotate-180 motion-reduce:transition-none ${ACCENT}`}><path d="M1 1l6 6 6-6" /></svg></summary><Ladder r={r} /></details>}
    </article>
  )
}

const Method = () => <p className="mt-4 max-w-3xl text-sm text-slate-400">The chances are ABO estimates, not facts. They take each player’s average this season and how often he plays, and count how things went for about {ODDS.cases} players at the same point of the {ODDS.from - 1}–{String(ODDS.from).slice(-2)} to {ODDS.to - 1}–{String(ODDS.to).slice(-2)} seasons. Tested on past seasons, the method was about five points off on average, so chances are rounded. They do not know about injuries. Players who have not played for three weeks are left out. The orange band is where eight in ten finish. They change every morning. <Link href="/methodology#records" className="underline">How it works</Link>.</p>

export function RecordRaces() {
  const l = recordRaces()
  return (
    <section aria-labelledby="race-h" className="mt-6">
      <h2 id="race-h" className="text-2xl font-semibold md:text-3xl">Record races</h2>
      <p className="mt-1 max-w-3xl text-sm text-slate-300">Will he get there by the end of this season? Regular-season career totals, with every game played so far.</p>
      <nav aria-label="On this page" className="mt-2 flex gap-5 text-sm"><a href="#award-races" className="inline-flex min-h-11 items-center underline underline-offset-4">Go to award races</a><Link href="/records?view=unique" className="inline-flex min-h-11 items-center underline underline-offset-4">One of a kind seasons</Link></nav>
      {!l.length ? <p className="mt-4 rounded-md border border-white/15 p-5 text-slate-300">There are no open races right now. They start once the season is about a month old.</p> : <><Lead r={l[0]} /><ul className="mt-5 grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">{l.slice(1, 7).map((r) => <li key={r.key} className="flex"><Card r={r} /></li>)}</ul>{l.length > 7 && <details className="group mt-5"><summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-full border border-white/25 px-5 text-sm font-semibold hover:border-white/60 [&::-webkit-details-marker]:hidden"><span className="group-open:hidden">Show {l.length - 7} more races</span><span className="hidden group-open:inline">Show fewer races</span></summary><ul className="mt-5 grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">{l.slice(7).map((r) => <li key={r.key} className="flex"><Card r={r} /></li>)}</ul></details>}<Method /></>}
    </section>
  )
}

function Row({ c, big }: { c: Contender; big: boolean }) {
  return (
    <li className={`border-t ${RULE}`}>
      <div className={`grid ${big ? 'grid-cols-[7rem_1fr] sm:grid-cols-[11rem_1fr]' : 'grid-cols-[4.5rem_1fr] sm:grid-cols-[6rem_1fr]'}`}>
        <div style={glow(c.team)}><Portrait id={c.id} name={c.name} lazy fit="object-cover object-bottom" className={`${big ? 'h-full min-h-44' : 'h-24'} ${FADE}`} /></div>
        <div className="min-w-0 px-3 py-3 sm:px-4">
          <h4 className={`font-bold leading-none ${big ? 'text-2xl uppercase sm:text-3xl' : 'text-xl'}`}><Link href={`/player/${c.id}`} className="hover:underline">{c.name}</Link></h4>
          <p className="mt-1 text-base text-slate-400">{TEAM_NOW[c.team] ?? c.team}</p>
          <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{c.line.map(([v, k]) => <div key={k} className="flex flex-col-reverse"><dt className="text-sm leading-tight text-slate-400">{k}</dt><dd className="text-xl font-semibold leading-none tabular-nums">{v}</dd></div>)}</dl>
          <p className="mt-2.5 text-base leading-snug text-slate-200">{c.case.join(' ')} {c.games}</p>
          <p className="mt-2 text-base font-semibold leading-snug">{c.ladder && <span className={ACCENT}>No. {c.ladder} on NBA.com’s ladder</span>}{c.ladder && ' · '}<span className="font-medium text-slate-300">ABO model: {c.model}</span></p>
        </div>
      </div>
    </li>
  )
}

function Award({ a }: { a: AwardRace }) {
  return (
    <article data-award={a.id} className={`${PANEL} mt-5`}>
      <header className="px-3 pb-4 pt-3.5 sm:px-4"><p className={`text-base font-semibold ${ACCENT}`}>{a.name}</p><h3 className="mt-1 text-balance text-[1.9rem] font-bold leading-[1] tracking-tight sm:text-4xl">{a.question}</h3></header>
      <ol className="md:grid md:grid-cols-2">{a.contenders.slice(0, 2).map((c) => <Row key={c.id} c={c} big />)}</ol>
      <ol className="md:grid md:grid-cols-2 xl:grid-cols-3">{a.contenders.slice(2).map((c) => <Row key={c.id} c={c} big={false} />)}</ol>
      <p className={`border-t px-3 py-2.5 text-base text-slate-400 sm:px-4 ${RULE}`}>{a.note}</p>
    </article>
  )
}

export function AwardRaces() {
  const l = awardRaces(); if (!l.length) return null
  return (
    <section id="award-races" aria-labelledby="award-h" className="mt-12 scroll-mt-24">
      <h2 id="award-h" className="text-2xl font-semibold md:text-3xl">Award races</h2>
      <p className="mt-1 max-w-3xl text-sm text-slate-300">Two views that can disagree. {LADDER && <><a href={LADDER.source.url} target="_blank" rel="noreferrer" className="underline">NBA.com’s MVP ladder</a> is one columnist’s ranking, from {longDay(LADDER.date)}. </>}ABO’s model reads only the statistics. It counts defense and efficiency along with scoring, and leaves out team record and what voters think. Neither is a vote.</p>
      {l.map((a) => <Award key={a.id} a={a} />)}
      <p className="mt-3 text-sm"><Link href="/awards" className="inline-flex min-h-11 items-center underline underline-offset-4">Every award race and past votes</Link></p>
    </section>
  )
}

/** Three questions on the front of the Records page. */
export function RaceStrip() {
  const l = recordRaces().slice(0, 2), mvp = awardRaces().find((a) => a.id === 'mvp'), face = mvp && [...mvp.contenders].sort((a, b) => (mvp.question.indexOf(a.name) + 1 || 999) - (mvp.question.indexOf(b.name) + 1 || 999))[0]; if (!l.length && !mvp) return null
  const rows = [...l.slice(0, 1).map((r) => ({ key: r.key, id: r.id, name: r.name, team: r.team, q: r.question, a: `${sayChance(r.chance)}. ${verdict(r.chance)}.`, href: '/records?view=races' })), ...(mvp && face ? [{ key: 'mvp', id: face.id, name: face.name, team: face.team, q: mvp.question, a: 'MVP race', href: '/records?view=races#award-races' }] : []), ...l.slice(1).map((r) => ({ key: r.key, id: r.id, name: r.name, team: r.team, q: r.question, a: `${sayChance(r.chance)}. ${verdict(r.chance)}.`, href: '/records?view=races' }))]
  return (
    <section aria-labelledby="strip-h" className="mt-8">
      <div className="flex items-end justify-between gap-3"><h2 id="strip-h" className="text-xl font-semibold md:text-2xl">Races to watch</h2><Link href="/records?view=races" className="inline-flex min-h-11 shrink-0 items-center text-sm underline underline-offset-4">See every race</Link></div>
      <ul className={`${PANEL} mt-2 md:grid md:grid-cols-3`}>{rows.map((r) => <li key={r.key} className={`border-t first:border-t-0 md:border-l md:border-t-0 md:first:border-l-0 ${RULE}`}><Link href={r.href} className="grid h-full grid-cols-[5rem_1fr] hover:bg-white/[0.06]"><span className="block" style={glow(r.team)}><Portrait id={r.id} name={r.name} lazy fit="object-cover object-bottom" className={`h-full min-h-28 ${FADE}`} /></span><span className="flex flex-col justify-center px-3 py-3"><span className="text-balance text-xl font-bold leading-[1.05]">{r.q}</span><span className={`mt-1.5 text-base font-semibold ${ACCENT}`}>{r.a}</span></span></Link></li>)}</ul>
    </section>
  )
}
