import type { Metadata } from 'next'
import Link from 'next/link'
import { Button, LINE, PANEL, Source, StatusPill, day } from '@/components/trades/parts'
import { Lead, Mini } from '@/components/trades/spotlight'
import { nameOf } from '@/lib/history/store'
import { STATUSES } from '@/lib/trades/situations'
import { CONTRACT_SOURCE, DEADLINE } from '@/lib/trades/data'
import { NAMES, WEIGHTS, type Key } from '@/lib/trades/engine'
import { FEED, OPEN, SITUATIONS, ordered, statusNow } from '@/lib/trades/view'

export const metadata: Metadata = { title: 'Trade Watch | A Basketball Omnia', description: 'Player situations around the NBA: what is reported, what ABO makes of it, legal trade ideas and a trade simulator.' }
export default function Page() {
  const l = ordered(), open = OPEN(), done = l.filter((s) => !open.includes(s)), moves = SITUATIONS.filter((s) => !s.minor).flatMap((s) => s.timeline.map((m) => ({ s, m }))).sort((a, b) => (a.m.date < b.m.date ? 1 : -1)).slice(0, 10)
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-6"><h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">Trade watch</h1><p className="mt-3 max-w-3xl text-slate-300">Player situations around the league: what is official, what is reported, and what ABO’s numbers say could happen next. The trade deadline is {day(DEADLINE, true)}.</p>
        <p className="mt-4 [font-family:var(--font-condensed),var(--font-geist-sans)]"><Button href="/trades/simulator">Build your own trade</Button></p></header>
      {l[0] && <Lead s={l[0]} />}
      <section aria-labelledby="open-h" className="mt-10"><h2 id="open-h" className="text-2xl font-semibold md:text-3xl">Open situations</h2><ul className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{l.filter((s) => s !== l[0] && open.includes(s)).map((s) => <li key={s.slug}><Mini s={s} /></li>)}</ul></section>
      <section aria-labelledby="track-h" className="mt-10"><h2 id="track-h" className="text-2xl font-semibold md:text-3xl">Situation tracker</h2><p className="mt-1 max-w-3xl text-sm text-slate-300">Where each one stands. A finished trade shows by itself once the player appears for his new team. Every other step is changed by hand, after a credible report.</p>
        <ol className={`${PANEL} mt-3`}>{STATUSES.map((st) => { const in_ = l.filter((s) => statusNow(s).status === st); return <li key={st} className={`flex gap-3 border-t px-3 py-2 text-lg first:border-t-0 sm:px-4 ${LINE} ${in_.length ? '' : 'text-slate-500'}`}><span className="w-44 shrink-0 font-semibold leading-snug sm:w-64">{st}</span><span className="min-w-0 flex-1 leading-snug">{in_.length ? in_.map((s, i) => <span key={s.slug}>{i > 0 && ', '}<Link href={`/trades/${s.slug}`} className="underline decoration-white/40 underline-offset-4 hover:decoration-white">{s.players.map(nameOf).join(', ')}</Link></span>) : 'None'}</span></li> })}</ol></section>
      <section aria-labelledby="dev-h" className="mt-10"><h2 id="dev-h" className="text-2xl font-semibold md:text-3xl">Every development, newest first</h2>
        <ol className={`${PANEL} mt-3`}>{moves.map(({ s, m }, i) => <li key={i} className={`border-t px-3 py-3 text-lg leading-snug first:border-t-0 sm:px-4 ${LINE}`}><p className="flex flex-wrap items-center gap-x-3 text-base text-slate-400"><time dateTime={m.date}>{day(m.date)}</time><span>{m.kind}</span><Source s={m.source} />{m.status && <StatusPill s={m.status} />}</p><p className="mt-1"><Link href={`/trades/${s.slug}`} className="font-semibold underline decoration-white/40 underline-offset-4">{s.players.length > 1 ? 'Knicks' : nameOf(s.players[0])}</Link>: {m.text}</p></li>)}</ol></section>
      {FEED.items.length > 0 && <section aria-labelledby="feed-h" className="mt-10"><h2 id="feed-h" className="text-2xl font-semibold md:text-3xl">Latest headlines</h2><p className="mt-1 max-w-3xl text-sm text-slate-300">Collected several times a day from the public feeds of Hoops Rumors, CBS Sports and Yahoo Sports{FEED.checked && `. The newest were added on ${new Date(FEED.checked).toLocaleString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })} ET`}. ABO has not checked them, and they change nothing on this page.</p>
        <ul className={`${PANEL} mt-3`}>{FEED.items.slice(0, 12).map((h) => <li key={h.id} className={`border-t first:border-t-0 ${LINE}`}><a href={h.url} target="_blank" rel="noreferrer" className="block px-3 py-2.5 hover:bg-white/[0.06] sm:px-4"><span className="block text-lg font-semibold leading-snug">{h.title}</span><span className="text-base text-slate-400">{h.source}, {day(h.at)}</span></a></li>)}</ul></section>}
      {done.length > 0 && <section aria-labelledby="done-h" className="mt-10"><h2 id="done-h" className="text-2xl font-semibold md:text-3xl">Settled</h2><ul className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{done.map((s) => <li key={s.slug}><Mini s={s} /></li>)}</ul></section>}
      <section id="method" aria-labelledby="how-h" className="mt-12 scroll-mt-24"><h2 id="how-h" className="text-2xl font-semibold md:text-3xl">How the ABO trade score works</h2>
        <p className="mt-2 max-w-3xl text-slate-300">Every team in a trade gets its own score from 0 to 100. Ten parts are scored, then averaged with these weights. 50 means no real change.</p>
        <dl className={`${PANEL} mt-3 grid sm:grid-cols-2`}>{(Object.keys(WEIGHTS) as Key[]).map((k) => <div key={k} className={`flex justify-between gap-3 border-b px-3 py-2 text-lg sm:px-4 ${LINE}`}><dt>{NAMES[k]}</dt><dd className="font-semibold tabular-nums">{WEIGHTS[k]}%</dd></div>)}</dl>
        <ul className="mt-4 max-w-3xl list-disc space-y-1.5 pl-5 text-sm text-slate-300">
          <li><strong>Team strength</strong> comes from the roster builder’s model: each player’s box-score impact, pulled toward an average backup when he has played little, spread over 240 minutes. A team’s starting point is half its real results and half the model. Projected wins show a range, because the model is usually within about 3 points per 100 possessions.</li>
          <li><strong>What the rules check covers:</strong> salary matching, both aprons, combining salaries, players traded this month, minimum contracts, roster size, a reported hard cap and the deadline. <strong>What it cannot check:</strong> who owns which draft picks, trade exceptions, no-trade clauses, trade bonuses and every signing date.</li>
          <li><strong>ABO’s trade ideas</strong> come from a search of every team’s roster for the fairest legal package of up to four players. A team’s two most valuable players are never offered. They are not reports, and no team has discussed them as far as ABO knows, unless the page says so.</li>
          <li><strong>What it does not know:</strong> private relationships, medical files, and what a player wants. Where a part is a judgment, the reason says so.</li>
          <li>Contract years come from <a className="underline" href={CONTRACT_SOURCE.url}>{CONTRACT_SOURCE.label}</a>. Options are not marked there, so they are counted as owed.</li>
        </ul></section>
    </main>
  )
}
