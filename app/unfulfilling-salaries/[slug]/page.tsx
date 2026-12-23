import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CpiNote, NowLine } from '@/components/salary/salary-now'
import { DataBadge } from '@/components/data-badge'
import { Timeline } from '@/components/finessors/timeline'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { mil, panel, pct } from '@/lib/salary/format'
import { FINESSORS, bySlug, type Row } from '@/lib/finessors/data'
import { PARTS, type Part } from '@/lib/finessors/model'
import { bioOf } from '@/lib/history/store'
import { usd } from '@/lib/payroll'
import { teamTheme } from '@/lib/teams'

export const dynamicParams = false
export const generateStaticParams = () => FINESSORS.map((f) => ({ slug: f.slug }))
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> { const f = bySlug((await params).slug); return f ? { title: `${f.name}: ${f.years} years, ${mil(f.total)} | Unfulfilling Salaries`, description: `What ${f.name}’s ${f.team} contract cost, what it returned and what happened after he signed.` } : {} }
const avg = (rows: Row[], k: 'mp' | 'pts' | 'trb' | 'ast' | 'stl' | 'blk') => { const l = rows.filter((r) => r.line), g = l.reduce((t, r) => t + r.line!.g, 0); return g ? l.reduce((t, r) => t + r.line![k] * r.line!.g, 0) / g : null }
const H = 'text-2xl font-bold tracking-tight md:text-3xl'
const Facts = ({ list }: { list: [string, string][] }) => <dl className="mt-4 grid grid-cols-2 gap-4 text-sm md:grid-cols-4">{list.map(([k, v]) => <div key={k}><dt className="text-xs text-slate-400">{k}</dt><dd className={`font-semibold tabular-nums ${v === 'Not on file' ? 'text-slate-500' : k === 'Pay now' ? 'text-sky-300' : ''}`}>{v}</dd></div>)}</dl>

export default async function Page({ params }: Props) {
  const f = bySlug((await params).slug)
  if (!f) notFound()
  const color = teamTheme(f.team).accent, bio = bioOf(f.id), before = f.rows.filter((r) => r.phase === 'before'), during = f.rows.filter((r) => r.phase === 'during')
  const best = [...before].filter((r) => r.line).sort((a, b) => b.share - a.share)[0]
  const peers = FINESSORS.filter((x) => x.slug !== f.slug).sort((a, b) => Math.abs(a.capShare - f.capShare) - Math.abs(b.capShare - f.capShare)).slice(0, 3)
  const stat = (k: Parameters<typeof avg>[1]) => [avg(before, k), avg(during, k)].map((n) => (n === null ? '—' : n.toFixed(1)))
  const where = (r: Row) => (r.phase === 'left' ? 'Paid after leaving' : r.phase === 'after' ? 'After the contract' : r.phase === 'before' ? 'Before the contract' : r.line ? '' : 'Did not play')
  return (
    <main className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 md:px-8 md:py-12">
      <p className="text-sm"><Link href="/unfulfilling-salaries" className="underline underline-offset-4">Unfulfilling Salaries</Link></p>
      <header className="rounded-2xl border border-white/15 p-5 md:p-10" style={{ background: `linear-gradient(115deg, ${color}66, rgba(2,6,23,0.94) 60%)` }}>
        <div className="flex items-center gap-4 md:gap-8"><PlayerHeadshot id={f.id} nbaId={Number(f.id)} name={f.name} team={f.team} size={104} /><div className="min-w-0"><p className="flex items-center gap-2 text-sm text-slate-200"><TeamLogo team={f.team} size={24} />Signed {f.signed}</p><h1 className="text-balance text-3xl font-bold leading-tight tracking-tight md:text-6xl">{f.name}</h1><p className="mt-1 text-lg text-slate-200">{f.years} years, {mil(f.total)}</p></div></div>
        <dl className="mt-6 grid grid-cols-3 gap-3">{([[mil(f.gap), 'above estimated value'], [`${f.games} of ${f.possible}`, 'games played'], [f.index.toFixed(1), `Finesse Index, ${f.level.toLowerCase()}`]] as const).map(([v, l]) => <div key={l} className="flex flex-col-reverse justify-end"><dt className="text-xs text-slate-300">{l}</dt><dd className="text-xl font-bold tabular-nums md:text-4xl">{v}</dd></div>)}</dl>
      </header>

      <section className={panel}><h2 className={H}>The Rise</h2>
        <p className="mt-3 text-slate-200">{f.why}</p>
        {f.stars.length > 0 && <ul className="mt-3 list-disc pl-5 text-sm text-slate-300">{f.stars.map((s) => <li key={s}>{s}</li>)}</ul>}
        <Facts list={[...(bio?.draft ? [['Draft', bio.draft[1] === 1 ? `${bio.draft[0]}, No. ${bio.draft[2]} pick` : `${bio.draft[0]}, round ${bio.draft[1]}, pick ${bio.draft[2]}`] as [string, string]] : []), ...(best?.line ? [['Best of the three seasons before', best.season], ['That season', `${best.line.pts.toFixed(1)} PTS, ${best.line.trb.toFixed(1)} REB, ${best.line.ast.toFixed(1)} AST`]] as [string, string][] : [])]} />
      </section>

      <section className={panel}><h2 className={H}>Securing the Bag</h2>
        <Facts list={[['Signed', f.signed], ['Signed with', f.team], ['Length', `${f.years} years`], ['Total', mil(f.total)], ['Average a year', mil(f.total / f.years)], ['Average share of the cap', pct(f.capShare * 100)], ['Guaranteed money', 'Not on file'], ['First season', f.rows.find((r) => r.end === f.first)?.season ?? '']]} />
        {f.countedNote && <p className="mt-3 text-sm text-amber-200">{mil(f.cost)} is counted here. {f.countedNote}</p>}
        {f.notes?.map((n) => <p key={n} className="mt-3 text-sm text-amber-200">{n}</p>)}
        <p className="mt-3 text-sm text-slate-300">Closest in cap share: {peers.map((p, i) => <span key={p.slug}>{i ? ', ' : ''}<Link className="underline underline-offset-4" href={`/unfulfilling-salaries/${p.slug}`}>{p.name}, {p.team}</Link> ({pct(p.capShare * 100, 0)})</span>)}.</p>
      </section>

      <section className={panel}><h2 className={H}>The Aftermath</h2>
        <p className="mt-3 text-slate-200">{f.after}</p>
        <ul className="mt-3 flex flex-wrap gap-2">{f.reasons.map((r) => <li key={r} className="rounded-full border border-white/20 px-3 py-1 text-sm">{r}</li>)}</ul>
        <ol className="mt-4 border-l border-white/20 pl-4 text-sm">{f.events.map(([d, t]) => <li key={d + t} className="py-1.5"><span className="font-semibold">{d}</span><span className="block text-slate-300">{t}</span></li>)}</ol>
        <div className="mt-6"><Timeline data={f.rows.map((r) => ({ season: r.season.slice(2), pay: r.pay === null ? null : r.pay / 1e6, value: r.phase === 'left' ? 0 : r.value / 1e6, games: r.line?.g ?? 0, note: [r.line ? `${r.line.g} games for ${r.team}` : 'No games', where(r)].filter(Boolean).join('. ') }))} /></div>
        <div className="relative mt-4 overflow-x-auto"><table className="w-full min-w-[34rem] text-left text-sm"><caption className="sr-only">Season by season</caption><thead className="text-xs text-slate-400"><tr>{['Season', 'Team', 'Games', 'MIN', 'PTS', 'REB', 'AST', ''].map((h, i) => <th key={i} className="py-2 pr-3 font-normal">{h}</th>)}</tr></thead><tbody className="divide-y divide-white/10 tabular-nums">{f.rows.map((r) => <tr key={r.end} className={r.phase === 'during' ? '' : 'text-slate-400'}><th scope="row" className="py-2 pr-3 font-medium">{r.season}</th><td className="pr-3">{r.team || '—'}</td><td className="pr-3">{r.line?.g ?? 0}</td>{(['mp', 'pts', 'trb', 'ast'] as const).map((k) => <td key={k} className="pr-3">{r.line ? r.line[k].toFixed(1) : '—'}</td>)}<td className="text-xs">{where(r)}</td></tr>)}</tbody></table></div>
        <h3 className="mt-6 font-semibold">Before and during</h3>
        <div className="relative overflow-x-auto"><table className="mt-2 w-full text-left text-sm"><thead className="text-xs text-slate-400"><tr><th className="py-2 pr-3 font-normal">Per game</th><th className="pr-3 font-normal">Three seasons before</th><th className="font-normal">Under the contract</th></tr></thead><tbody className="divide-y divide-white/10 tabular-nums">{([['Minutes', 'mp'], ['Points', 'pts'], ['Rebounds', 'trb'], ['Assists', 'ast'], ['Steals', 'stl'], ['Blocks', 'blk']] as const).map(([l, k]) => <tr key={k}><th scope="row" className="py-2 pr-3 font-normal text-slate-300">{l}</th>{stat(k).map((v, i) => <td key={i} className="pr-3">{v}</td>)}</tr>)}</tbody></table></div>
      </section>

      <section className={panel}><h2 className={H}>The Financial Damage</h2>
        <Facts list={[['Original pay counted', mil(f.cost)], ['Pay now', mil(f.today)], ['Estimated production value', mil(f.value)], ['Likely range', `${mil(f.low)} to ${mil(f.high)}`], ['Estimated overpayment', mil(f.gap)], ['ABO ROI', pct(f.roi, 0)], ['Per game', f.perGame ? mil(f.perGame) : 'None played'], ['Per minute', f.perMinute ? usd.format(f.perMinute) : 'None played'], ['Per point', f.perPoint ? usd.format(f.perPoint) : 'None scored'], ['Per rebound', f.rebounds ? usd.format(f.cost / f.rebounds) : 'None'], ['Per assist', f.assists ? usd.format(f.cost / f.assists) : 'None'], ['Pay in seasons without a game', f.zero.seasons ? `${mil(f.zero.pay)}, ${f.zero.seasons} ${f.zero.seasons === 1 ? 'season' : 'seasons'}` : 'None']]} />
        <CpiNote />
        <h3 className="mt-6 font-semibold">Pay by season</h3>
        <ul className="mt-2 grid gap-x-8 text-sm sm:grid-cols-2">{f.rows.filter((r) => r.pay !== null).map((r) => <li key={r.end} className="flex justify-between gap-3 border-t border-white/10 py-2"><span>{r.season}</span><span className="text-right tabular-nums">{mil(r.pay!)}<NowLine amount={r.pay!} year={r.end} /></span></li>)}</ul>
        <h3 className="mt-6 font-semibold">ABO Finesse Index: {f.index.toFixed(1)}</h3>
        <ul className="mt-2 divide-y divide-white/10 text-sm">{(Object.keys(PARTS) as Part[]).map((k) => <li key={k} className="py-2"><div className="flex justify-between gap-3"><span>{PARTS[k].label}</span><span className="tabular-nums">{(f.parts[k] * PARTS[k].weight).toFixed(1)} of {PARTS[k].weight}</span></div><div className="mt-1 h-1.5 rounded-full bg-white/10" aria-hidden="true"><span className="block h-full rounded-full bg-[#d95926]" style={{ width: `${f.parts[k] * 100}%` }} /></div></li>)}</ul>
        <p className="mt-3 text-sm text-slate-300">Ranked {f.rank} of {FINESSORS.length}. {f.range[0] === f.range[1] ? 'That place holds when any one weight is changed by half.' : `When any one weight is changed by half, he lands between ${f.range[0]} and ${f.range[1]}.`}</p>
        <p className="mt-4 text-xs text-slate-400"><DataBadge label="Estimated" /> The contract total is reported. Season-by-season pay is an even split by salary cap, and value is modeled from box scores. <Link className="underline" href="/methodology#finesse">Method</Link>. Sources: {f.sources.map(([l, u], i) => <span key={u}>{i ? ', ' : ''}<a className="underline" href={u} target="_blank" rel="noreferrer">{l}</a></span>)}. Statistics through 2009–10: DatabaseBasketball archive. Wikipedia pages are under CC BY-SA; the stories here are retold in ABO’s own words.</p>
      </section>
      <p className="flex flex-wrap gap-4 text-sm"><Link href={`/player/${f.id}`} className="underline underline-offset-4">{f.name}’s full profile</Link><Link href="/unfulfilling-salaries?view=compare" className="underline underline-offset-4">Compare contracts</Link></p>
    </main>
  )
}
