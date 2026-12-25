import Link from 'next/link'
import { TeamLogo } from '@/components/media'
import { Portrait } from '@/components/records/portrait'
import { FADE, glow } from '@/components/records/panel'
import { ACCENT, Button, LINE, PANEL, StatusPill, day, mil } from '@/components/trades/parts'
import { nameOf } from '@/lib/history/store'
import { TEAM_NOW } from '@/lib/salary/team-names'
import type { Situation } from '@/lib/trades/situations'
import { get } from '@/lib/trades/data'
import { headsFor, live, movedNote, ordered, ownPicks, statusNow, updated } from '@/lib/trades/view'
import { teamTheme } from '@/lib/teams'

const Faces = ({ s, className }: { s: Situation; className: string }) => <div className={`relative ${className}`}>{s.players.slice(0, 3).map((id, i, l) => <Portrait key={id} id={id} name={nameOf(id)} lazy={i > 0} fit="object-contain object-bottom" className={`!absolute bottom-0 h-full ${FADE} ${l.length === 1 ? 'inset-x-0' : i === 0 ? 'left-1/2 z-10 w-3/5 -translate-x-1/2' : i === 1 ? 'left-0 h-[88%] w-1/2 opacity-80' : 'right-0 h-[88%] w-1/2 opacity-80'}`} />)}</div>
/** Teams tied to him by reports come first. ABO's own picks are named as such. */
function Where({ s }: { s: Situation }) {
  const reported = Object.keys(s.interest), pick = ownPicks(s, 3), own = pick.list.map((d) => d.team)
  const row = (label: string, l: string[]) => l.length > 0 && <div><dt className="text-base text-slate-400">{label}</dt><dd className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">{l.map((t) => <span key={t} className="inline-flex items-center gap-1.5 text-lg font-semibold"><TeamLogo team={t} size={24} />{TEAM_NOW[t].split(' ').at(-1) === 'Blazers' ? 'Trail Blazers' : TEAM_NOW[t].split(' ').at(-1)}</span>)}</dd></div>
  return <dl className="grid gap-3 sm:grid-cols-2">{row('Reported interest', reported.slice(0, 4))}{row(pick.none ? 'Closest fits. By ABO’s numbers no team gains much' : reported.length ? 'ABO’s own best fits' : `ABO’s best fits${s.ids.length > 1 ? ` for ${get(s.ids[0]).name}` : ''}, no team reported yet`, own)}</dl>
}
export function Lead({ s, level = 2 }: { s: Situation; level?: 2 | 3 }) {
  const a = live(s) ? get(s.ids[0]) : null, moved = movedNote(s), now = statusNow(s), H = `h${level}` as 'h2', t = teamTheme(s.team), c = s.timeline.at(-1)!
  return (
    <article data-situation={s.slug} className={PANEL}>
      <div className="relative md:grid md:grid-cols-[1fr_1.15fr]" style={{ backgroundImage: `radial-gradient(90% 90% at 22% 20%, ${t.primary}88 0%, transparent 65%), linear-gradient(180deg, #151a22, #07090d)` }}>
        <div className="relative overflow-hidden"><span aria-hidden="true" className="absolute -left-6 top-2 opacity-[0.14]"><TeamLogo team={s.team} size={260} /></span><Faces s={s} className="h-64 md:h-full md:min-h-[27rem]" /></div>
        <div className="relative flex flex-col gap-3 px-3 pb-4 pt-2 sm:px-5 md:justify-center md:py-6">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-base"><StatusPill s={now.status} /><time dateTime={updated(s)} className="text-slate-300">Updated {day(updated(s), true)}</time></p>
          <H className="text-balance text-[2.3rem] font-bold uppercase leading-[0.95] tracking-tight sm:text-5xl">{s.headline}</H>
          <p className="text-xl leading-snug text-slate-200">{s.short}</p>
          <p className="text-base text-slate-400">{c.kind}. Source: <a href={c.source.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{c.source.label}</a></p>
          {moved && <p className="text-lg font-semibold leading-snug">{moved}</p>}
          {a && <div className={`border-t pt-3 ${LINE}`}><Where s={s} /></div>}
          {a && <p className="text-lg leading-snug"><span className="text-slate-400">{s.ids.length > 1 ? `${a.name}’s pay: ` : 'Money: '}</span>{mil(a.salary)} this season, {a.later === null ? 'later years not on file' : a.later.length ? `${mil(a.later.reduce((x, y) => x + y, 0))} after it` : 'nothing after it'}.</p>}
          <div className="flex flex-wrap gap-2.5 pt-1"><Button solid href={`/trades/${s.slug}`}>Explore the Situation</Button>{a && <><Button href={`/trades/${s.slug}#trades`}>View Potential Trades</Button><Button href={`/trades/${s.slug}#analysis`}>View ABO Analysis</Button></>}</div>
        </div>
      </div>
    </article>
  )
}
export function Mini({ s }: { s: Situation }) {
  const now = statusNow(s), n = headsFor(s).length
  return (
    <Link href={`/trades/${s.slug}`} data-situation={s.slug} className={`${PANEL} grid h-full w-full grid-cols-[7rem_1fr] hover:border-white/40`}>
      <span className="block" style={glow(s.team)}><Portrait id={s.players[0]} name={nameOf(s.players[0])} lazy fit="object-cover object-top" className={`h-full min-h-40 ${FADE}`} /></span>
      <span className="flex flex-col justify-center gap-1.5 px-3 py-3"><span><StatusPill s={now.status} /></span><span className="text-balance text-[1.45rem] font-bold leading-[1.02]">{s.headline}</span><span className="text-base text-slate-400">{day(updated(s))}{n ? `. ${n} recent ${n === 1 ? 'headline' : 'headlines'}` : ''}</span></span>
    </Link>
  )
}
export function TradeSpotlight() {
  const l = ordered(); if (!l.length) return null
  return (
    <section aria-labelledby="ti-h" className="mb-12">
      <div className="mb-3 flex items-end justify-between gap-3"><h2 id="ti-h" className="text-2xl font-semibold tracking-tight md:text-3xl">Trade watch</h2><Link href="/trades" className="inline-flex min-h-11 shrink-0 items-center text-sm underline underline-offset-4">Every situation</Link></div>
      <Lead s={l[0]} level={3} />
      <ul className="relative -mx-4 mt-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:px-0">{l.slice(1, 4).map((s) => <li key={s.slug} className="w-[21rem] max-w-[86vw] shrink-0 snap-center md:w-auto md:max-w-none"><Mini s={s} /></li>)}</ul>
    </section>
  )
}
export { ACCENT }
