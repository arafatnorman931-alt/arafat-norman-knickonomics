import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { Deal } from '@/components/trades/deal'
import { ACCENT, Button, LINE, PANEL, ScoreBox, Source, StatusPill, Tag, day, mil } from '@/components/trades/parts'
import { Lead } from '@/components/trades/spotlight'
import { Vote } from '@/components/trades/vote'
import { nameOf } from '@/lib/history/store'
import { TEAM_NOW } from '@/lib/salary/team-names'
import { get, rankOfNet } from '@/lib/trades/data'
import { SITUATIONS, caseView, headsFor, impactOf, latelyOf, live, ownPicks, planFor, teamOf, type Option } from '@/lib/trades/view'

type P = { params: Promise<{ slug: string }> }
export const generateStaticParams = () => SITUATIONS.map((s) => ({ slug: s.slug }))
export async function generateMetadata({ params }: P): Promise<Metadata> { const { slug } = await params, s = SITUATIONS.find((x) => x.slug === slug); return { title: `${s?.headline ?? 'Situation'} | A Basketball Omnia`, description: s?.short } }
const H = ({ id, children, k }: { id: string; children: React.ReactNode; k?: 'ABO' | 'Reported' }) => <h2 id={id} className="flex scroll-mt-24 flex-wrap items-center gap-3 text-2xl font-semibold md:text-3xl">{children}{k && <span className="[font-family:var(--font-condensed),var(--font-geist-sans)]"><Tag k={k} /></span>}</h2>

function Options({ list }: { list: Option[] }) {
  return <ol className="mt-3 grid items-start gap-4 lg:grid-cols-2">{list.map((o, i) => (
    <li key={o.id} className={`${PANEL} px-3 pt-3 sm:px-4`}>
      <h4 className="text-[1.65rem] font-bold leading-none"><span className={`mr-2 ${ACCENT}`}>{i + 1}</span>{o.title}</h4><p className="mt-2 text-lg leading-snug text-slate-200">{o.what}</p>
      <dl className="mt-2.5 space-y-1.5 text-base leading-snug"><div><dt className="inline font-semibold text-emerald-300">For: </dt><dd className="inline">{o.pros.join(' ')}</dd></div><div><dt className="inline font-semibold text-rose-300">Against: </dt><dd className="inline">{o.cons.join(' ')}</dd></div><div><dt className="inline text-slate-400">Money: </dt><dd className="inline">{o.money}</dd></div><div><dt className="inline text-slate-400">{o.who === 'team' ? 'Risk' : 'Career and legacy'}: </dt><dd className="inline">{o.risk}</dd></div><div><dt className="inline text-slate-400">{o.who === 'team' ? 'On the court' : 'Winning'}: </dt><dd className="inline">{o.impact}</dd></div></dl>
      <div className={`mt-2.5 border-t pt-1 ${LINE}`}><ScoreBox total={o.score.total} parts={o.score.parts.map((p) => (o.who === 'player' ? { ...p, key: undefined, name: { fit: 'Role', money: 'Pay', title: 'Winning', feasible: 'Can it happen' }[p.key as 'fit'] ?? p.key } : p))} /></div>
    </li>))}</ol>
}

export default async function Page({ params }: P) {
  const { slug } = await params, s = SITUATIONS.find((x) => x.slug === slug); if (!s) notFound()
  const settled = !live(s), name = nameOf(s.players[0]), last = name.split(' ').slice(1).join(' ') || name, heads = headsFor(s), on = !!teamOf(s), i = on ? impactOf(s.ids[0]) : null, late = on ? latelyOf(s.ids[0]) : null, plan = settled ? null : planFor(s), group = s.players.length > 1
  const reported = plan?.best.filter((d) => d.reported) ?? [], mine = plan ? ownPicks(s, 6) : { list: [], none: false }, own = mine.none ? mine.list.slice(0, 3) : mine.list, pass = plan ? [...plan.best].reverse().filter((d) => !d.reported).slice(0, 3) : []
  const ideas = plan ? [...new Map([...reported.filter((d) => d.idea), ...own].map((d) => [d.team, d])).values()].sort((a, b) => Number(!!b.reported) - Number(!!a.reported) || b.fit - a.fit).slice(0, 4) : []
  const best = plan?.team[0]
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-12">
      <p className="mb-3 text-sm"><Link href="/trades" className="inline-flex min-h-11 items-center underline underline-offset-4">Trade watch</Link></p>
      <h1 className="sr-only">{s.headline}</h1><Lead s={s} />
      <nav aria-label="On this page" className="-mx-4 mt-5 flex gap-5 overflow-x-auto px-4 text-sm">{[['what', 'What happened'], ...(i ? [['impact', 'His impact']] : []), ...(plan ? [['analysis', 'Solutions'], ['destinations', 'Destinations'], ['trades', 'Trade ideas']] : []), ['history', 'History']].map(([k, t]) => <a key={k} href={`#${k}`} className="inline-flex min-h-11 shrink-0 items-center underline underline-offset-4">{t}</a>)}</nav>

      <section aria-labelledby="what" className="mt-8"><H id="what">What happened</H>
        <div className="mt-3 grid items-start gap-4 lg:grid-cols-2">
          <ol className={`${PANEL} px-3 py-2 sm:px-4`}>{[...s.timeline].reverse().map((m, k) => <li key={k} className={`relative border-t py-3 text-lg leading-snug first:border-t-0 ${LINE}`}><p className="mb-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-base"><time dateTime={m.date} className="font-semibold">{day(m.date, true)}</time><Tag k={m.kind} />{m.status && <StatusPill s={m.status} />}</p>{m.text} <span className="text-base text-slate-400"><Source s={m.source} /></span></li>)}</ol>
          <div className="space-y-4">
            <div className={`${PANEL} px-3 py-3 sm:px-4`}><h3 className="text-2xl font-bold leading-none">Why it happened</h3><ul className="mt-2 space-y-2 text-lg leading-snug">{s.why.map((w) => <li key={w} className="border-l-[3px] border-[var(--team-accent)] pl-2.5">{w}</li>)}</ul><h3 className="mt-4 text-2xl font-bold leading-none">{group ? 'Their roles' : 'His role'}</h3><p className="mt-2 text-lg leading-snug">{s.role}</p></div>
            <div className={`${PANEL} px-3 py-3 sm:px-4`}><h3 className="text-2xl font-bold leading-none">What the {group ? 'players' : 'player'} said</h3><p className="mt-2 text-lg leading-snug">{s.player ? <>{s.player.text}{s.player.quote && <> “{s.player.quote}”</>} <span className="text-base text-slate-400"><Source s={s.player.source} /></span></> : 'ABO found nothing on the record.'}</p><h3 className="mt-4 text-2xl font-bold leading-none">What the team said</h3><p className="mt-2 text-lg leading-snug">{s.org ? <>{s.org.text} <span className="text-base text-slate-400"><Source s={s.org.source} /></span></> : 'ABO found nothing on the record.'}</p></div>
            {heads.length > 0 && <div className={`${PANEL} px-3 py-3 sm:px-4`}><h3 className="text-2xl font-bold leading-none">New headlines</h3><p className="mt-1 text-base text-slate-400">Collected automatically. Not checked by ABO yet.</p><ul>{heads.map((h) => <li key={h.id} className={`border-t py-2 first:border-t-0 ${LINE}`}><a href={h.url} target="_blank" rel="noreferrer" className="text-lg font-semibold leading-snug hover:underline">{h.title}</a><span className="block text-base text-slate-400">{h.source}, {day(h.at)}</span></li>)}</ul></div>}
          </div>
        </div>
        <p className="mt-2 text-sm text-slate-400">Written {day(s.reviewed, true)} from the linked reports. “Reported” means a named reporter said it, often from unnamed sources, and it could change.</p>
      </section>

      {i && <section aria-labelledby="impact" className="mt-12"><H id="impact" k="ABO">{group ? `${name}’s impact` : 'His impact'}</H>
        {group && <p className="mt-1 text-sm text-slate-300">The numbers and ideas below are for {name}, reported as the most available of the three.</p>}
        <div className="mt-3 grid items-start gap-4 lg:grid-cols-2">
          <div className={PANEL}><dl className="grid grid-cols-3 sm:grid-cols-6">{i.season.map(([v, k]) => <div key={k} className="flex flex-col-reverse px-3 py-2.5"><dt className="text-sm text-slate-400">{k}</dt><dd className="text-2xl font-bold leading-none tabular-nums">{v}</dd></div>)}</dl>
            <dl className={`border-t ${LINE}`}>{i.court.map(([k, v, n]) => <div key={k} className={`flex items-baseline justify-between gap-3 border-t px-3 py-1.5 first:border-t-0 ${LINE}`}><dt className="text-lg leading-tight">{k}{n && <span className="block text-sm text-slate-400">{n}</span>}</dt><dd className="shrink-0 text-right text-lg font-semibold tabular-nums">{v}</dd></div>)}</dl></div>
          <div className="space-y-4">
            <div className={`${PANEL} px-3 py-3 sm:px-4`}><h3 className="text-2xl font-bold leading-none">{settled ? 'What he brings' : `What the ${TEAM_NOW[s.team].split(' ').at(-1)} would lose`}</h3><ul className="mt-2 space-y-2 text-lg leading-snug">{(settled ? i.lost.slice(0, 1) : i.lost).map((t) => <li key={t}>{t}</li>)}<li>{i.money}</li></ul></div>
            {late && <div className={PANEL}><h3 className="px-3 pt-3 text-2xl font-bold leading-none sm:px-4">Lately</h3><table className="mt-2 w-full text-lg"><thead><tr className="text-sm text-slate-400"><th scope="col" className="px-3 text-left font-medium sm:px-4">This season</th><th scope="col" className="text-right font-medium">Min</th><th scope="col" className="text-right font-medium">Pts</th><th scope="col" className="text-right font-medium">FG%</th><th scope="col" className="px-3 text-right font-medium sm:px-4">TS%</th></tr></thead><tbody>{late.map((r) => <tr key={r.label} className={`border-t ${LINE}`}><th scope="row" className="px-3 py-1.5 text-left font-medium sm:px-4">{r.label === 'Before' ? `First ${r.g} games` : r.label}</th><td className="text-right tabular-nums">{r.mpg.toFixed(1)}</td><td className="text-right tabular-nums">{r.ppg.toFixed(1)}</td><td className="text-right tabular-nums">{(100 * r.fg).toFixed(1)}</td><td className="px-3 text-right tabular-nums sm:px-4">{(100 * r.ts).toFixed(1)}</td></tr>)}</tbody></table><p className="px-3 pb-3 pt-1 text-sm text-slate-400 sm:px-4">Five games is a small sample.</p></div>}
            <div className={PANEL}><h3 className="px-3 pt-3 text-2xl font-bold leading-none sm:px-4">Season by season</h3><table className="mt-2 w-full text-lg"><thead><tr className="text-sm text-slate-400"><th scope="col" className="px-3 text-left font-medium sm:px-4">Season</th><th scope="col" className="text-right font-medium">Games</th><th scope="col" className="text-right font-medium">Min</th><th scope="col" className="text-right font-medium">Pts</th><th scope="col" className="px-3 text-right font-medium sm:px-4">TS%</th></tr></thead><tbody>{i.trend.map((r) => <tr key={r.end} className={`border-t ${LINE}`}><th scope="row" className="px-3 py-1.5 text-left font-medium sm:px-4">{r.end}</th><td className="text-right tabular-nums">{r.g}</td><td className="text-right tabular-nums">{r.mpg.toFixed(1)}</td><td className="text-right tabular-nums">{r.ppg.toFixed(1)}</td><td className="px-3 text-right tabular-nums sm:px-4">{(100 * r.ts).toFixed(1)}</td></tr>)}</tbody></table></div>
          </div>
        </div>
      </section>}

      {plan && <>
        <section aria-labelledby="analysis" className="mt-12"><H id="analysis" k="ABO">Solutions</H>
          <p className="mt-1 max-w-3xl text-sm text-slate-300">Ranked by the <Link href="/trades#method" className="underline">ABO trade score</Link>. {best && <>For the team, “{best.title.toLowerCase()}” scores highest today at {best.score.total}. A gap of a few points means little.</>}</p>
          <h3 className="mt-5 text-xl font-semibold md:text-2xl">What the {TEAM_NOW[s.team]} can do</h3><Options list={plan.team} />
          <h3 className="mt-8 text-xl font-semibold md:text-2xl">What {last} can do</h3><p className="mt-1 text-sm text-slate-300">ABO does not know what he wants. These are his real options and what each would mean.</p><Options list={plan.player} />
          <Vote id={`solution-${s.slug}`} question={`What should happen with ${last}?`} options={plan.team.map((o) => ({ id: o.id, label: o.title }))} />
        </section>

        <section aria-labelledby="destinations" className="mt-12"><H id="destinations">Destinations</H>
          {reported.length > 0 && <><h3 className="mt-3 flex items-center gap-2 text-xl font-semibold md:text-2xl">Teams named in reports</h3><Teams list={reported} s={s} /></>}
          <h3 className="mt-6 text-xl font-semibold md:text-2xl">{mine.none ? 'Closest fits by ABO’s numbers' : 'Teams ABO picked from the numbers'}</h3><p className="mt-1 text-sm text-slate-300">{mine.none && 'ABO’s model finds no team that would clearly gain from adding him. These three come closest. '}No report ties these teams to him as far as ABO knows. {s.minimum && 'On a minimum deal he fits any payroll, so the question is only whether he helps.'}</p><Teams list={own} s={s} />
          {s.denied && Object.entries(s.denied).map(([t, d]) => <p key={t} className="mt-3 text-sm text-slate-300"><strong>{TEAM_NOW[t]}:</strong> {d.text} <Source s={d.source} /></p>)}
          <p className="mt-3 text-sm text-slate-300">Lowest fit today: {pass.map((d) => TEAM_NOW[d.team]).join(', ')}.</p>
        </section>

        <section aria-labelledby="trades" className="mt-12"><H id="trades" k="ABO">Trade ideas</H>
          <p className="mt-1 max-w-3xl text-sm text-slate-300">Each is the fairest legal package ABO’s search found on that roster. These are ideas, not reports. “Picks” means the players alone fall short, and the seller would want draft picks too. ABO cannot confirm who owns which picks.</p>
          <ol className="mt-3 space-y-4">{ideas.map((d, k) => { const x = d.idea!; return <li key={d.team} className={PANEL}><details open={k === 0} className="group"><summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 sm:px-4 [&::-webkit-details-marker]:hidden"><TeamLogo team={d.team} size={32} /><span className="min-w-0 flex-1"><span className="block text-2xl font-bold leading-none">{TEAM_NOW[d.team]}</span><span className="text-base text-slate-300">{x.legs[1].out.length ? x.legs[1].out.map((id) => get(id).name).join(', ') : 'A roster spot'}{x.picks && ', and picks'}{d.reported && <span className="text-sky-200">. Team named in reports</span>}</span></span><span className="text-right leading-none"><span className={`block text-3xl font-bold tabular-nums ${ACCENT}`}>{x.score}</span><span className="text-sm text-slate-400">both sides</span></span></summary>
            <Deal result={x.result} find={get} names={TEAM_NOW} ranks={x.result.teams.map((t) => ({ before: rankOfNet(t.before.net), after: rankOfNet(t.after.net) }))} />
            <div className={`border-t px-3 sm:px-4 ${LINE}`}><ScoreBox total={d.player.total} parts={d.player.parts} label={`Score for ${last}`} /></div></details></li> })}</ol>
          <div className="mt-4 [font-family:var(--font-condensed),var(--font-geist-sans)]"><Button solid href={`/trades/simulator?player=${s.ids[0]}`}>Build your own trade for {last}</Button></div>
          <Vote id={`trade-${s.slug}`} question="Which trade idea is best?" options={[...ideas.map((d) => ({ id: d.team, label: TEAM_NOW[d.team] })), { id: 'none', label: 'None of these' }]} />
        </section></>}

      <section aria-labelledby="history" className="mt-12"><H id="history">It has happened before</H><p className="mt-1 max-w-3xl text-sm text-slate-300">Picked by ABO as the closest cases. Scoring and team records come from ABO’s own files. No two situations are the same.</p>
        <ul className="mt-3 grid items-start gap-4 lg:grid-cols-2">{s.history.map(caseView).map((c) => <li key={c.id} className={PANEL}><div className={`flex items-center gap-3 border-b px-3 py-3 sm:px-4 ${LINE}`}><PlayerHeadshot id={`nba-${c.pid}`} nbaId={Number(c.pid)} name={c.name} team={c.to} size={56} /><div><p className="text-base text-slate-400">{c.name}, {c.end - 1}–{String(c.end).slice(-2)}</p><h3 className="text-2xl font-bold leading-none">{c.title}</h3></div></div>
          <dl className="space-y-2 px-3 py-3 text-lg leading-snug sm:px-4">{([['Why', c.why], ['How it ended', c.how], ['What the team got', c.got], ['Money', c.money], ['Afterward', c.after]] as const).map(([k, v]) => <div key={k}><dt className="inline text-slate-400">{k}: </dt><dd className="inline">{v}</dd></div>)}</dl>
          <table className={`w-full border-t text-base ${LINE}`}><thead><tr className="text-sm text-slate-400"><th scope="col" className="px-3 pt-2 text-left font-medium sm:px-4">Season</th><th scope="col" className="pt-2 text-left font-medium">Team</th><th scope="col" className="pt-2 text-right font-medium">Games</th><th scope="col" className="px-3 pt-2 text-right font-medium sm:px-4">Points</th></tr></thead><tbody>{c.player.map((r) => <tr key={r.when}><th scope="row" className="px-3 py-0.5 text-left font-medium sm:px-4">{r.when}</th><td>{r.team}</td><td className="text-right tabular-nums">{r.g}</td><td className="px-3 text-right tabular-nums sm:px-4">{r.ppg.toFixed(1)}</td></tr>)}</tbody></table>
          <p className="px-3 pt-2 text-base text-slate-300 sm:px-4">{c.clubs.map((t) => `${t.role}: ${TEAM_NOW[t.team]} went from ${t.before} to ${t.after}.`).join(' ')}</p>
          <p className="px-3 pb-3 pt-2 text-lg font-semibold leading-snug sm:px-4">{c.lesson} <a href={c.url} target="_blank" rel="noreferrer" className="text-base font-normal text-slate-400 underline">Read more</a></p></li>)}</ul>
      </section>
    </main>
  )
  function Teams({ list, s }: { list: NonNullable<typeof plan>['best']; s: (typeof SITUATIONS)[number] }) {
    return <ul className="mt-3 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((d) => <li key={d.team} className={`${PANEL} px-3 py-3 sm:px-4`}><div className="flex items-center gap-2.5"><TeamLogo team={d.team} size={38} /><h4 className="min-w-0 flex-1 text-2xl font-bold leading-none">{TEAM_NOW[d.team]}</h4><span className={`text-3xl font-bold tabular-nums ${ACCENT}`}><span className="sr-only">Fit </span>{d.fit}</span></div>
      <p className="mt-2 text-lg font-semibold">{d.chase}</p>{s.interest[d.team] && <p className="mt-1 text-base leading-snug text-sky-100">{s.interest[d.team].text} <Source s={s.interest[d.team].source} /></p>}
      <ul className="mt-2 space-y-1 text-base leading-snug">{d.pros.slice(0, 3).map((t) => <li key={t} className="border-l-[3px] border-emerald-400 pl-2">{t}</li>)}{d.cons.slice(0, 3).map((t) => <li key={t} className="border-l-[3px] border-rose-400 pl-2">{t}</li>)}</ul>
      <p className="mt-2 text-base text-slate-400">{d.room} with him. {mil(get(s.ids[0]).salary)} to fit.</p></li>)}</ul>
  }
}
