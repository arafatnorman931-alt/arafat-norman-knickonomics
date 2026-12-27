import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { StoryList } from '@/components/news/story-list'
import { RatingPanel } from '@/components/ratings/panel'
import { HistoryPortfolio } from '@/components/player/history-portfolio'
import { PayHistory } from '@/components/player/pay-history'
import { CareerTable } from '@/components/player/career-table'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { STORIES } from '@/lib/news/store'
import { AWARDS_CHECKED, CAREERS_READY, buildProfile, canonicalId } from '@/lib/players/profile'
import { shardOf } from '@/lib/players/shard.mjs'
import { AdvancedTable, BioFacts, FactList, Neighbors } from '@/components/player/history-sections'
import { LAST, bioOf, careerComplete, factsFor, neighbors, playerOf, rowsOf, starCount } from '@/lib/history/store'
import { seasonLabel } from '@/lib/history/engine'
import { GAMES_SINCE, GAMES_THROUGH, gamesOf } from '@/lib/history/games'
import { GameHighs } from '@/components/player/game-highs'
import { positionLabel } from '@/lib/players/search.mjs'
import { valueFor } from '@/lib/value/data'
import { teamTheme } from '@/lib/teams'
import { franchiseAbbr } from '@/lib/media'

type Props = { params: Promise<{ id: string }> }
const panel = 'rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = buildProfile(canonicalId((await params).id) ?? '')
  return p ? { title: `${p.name} career profile | A Basketball Omnia`, description: `${p.name}: career statistics, what stands out, historic feats, awards and honors.` } : { title: 'Player not found | A Basketball Omnia' }
}

export default async function PlayerPage({ params }: Props) {
  const { id } = await params
  const real = canonicalId(id)
  if (!real) notFound()
  if (real !== id) permanentRedirect(`/player/${real}`)
  const p = buildProfile(real)
  if (!p) notFound()
  const value = valueFor(real)
  const bio = bioOf(real), facts = factsFor(real), similar = neighbors(real), entry = playerOf(real)
  const lastTeam = franchiseAbbr(p.team || entry?.teams[0] || '')
  const theme = teamTheme(lastTeam || 'NYK')
  const news = STORIES.filter((s) => s.players.some((x) => x.id === p.id)).slice(0, 5)
  const Source = ({ s }: { s: { label: string; url: string } }) => <a href={s.url} target="_blank" rel="noreferrer" className="text-xs text-slate-300 underline underline-offset-4">{s.label}</a>
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10 md:px-8 md:py-14" style={{ '--team-accent': theme.accent } as React.CSSProperties}>
      <header className="flex items-center gap-4 md:gap-6">
        <PlayerHeadshot id={`nba-${p.id}`} name={p.name} team={lastTeam || undefined} size={104} />
        <div className="min-w-0">
          <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">{p.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-300">
            {p.team && <span className="flex items-center gap-1.5"><TeamLogo team={p.team} size={20} />{p.team}</span>}
            {(p.pos || entry?.pos) && <span>{p.pos || positionLabel(entry!.pos)}</span>}
            <span>{p.years || (p.active ? 'Active' : 'No NBA games on record')}</span>
            {p.injury && <span className="text-amber-200">Injury report: {p.injury.toLowerCase()}</span>}
          </p>
        </div>
      </header>
      {p.sameName.length > 0 && <p className="text-sm text-slate-300">Another NBA player shares this name: {p.sameName.map((s, i) => <a key={s.id} href={`/player/${s.id}`} className="underline underline-offset-4">{p.name} (ID {s.id}){i < p.sameName.length - 1 ? ', ' : ''}</a>)}.</p>}
      {p.links.length > 0 && <nav aria-label={`More on ${p.name}`} className="flex flex-wrap gap-2"><a href="#history" className="inline-flex min-h-11 items-center rounded-full border border-white/40 px-4 text-sm font-semibold hover:border-[var(--team-accent)]">Place in history</a><a href="#timeline" className="inline-flex min-h-11 items-center rounded-full border border-white/40 px-4 text-sm font-semibold hover:border-[var(--team-accent)]">Year by year</a>{p.links.map((l) => <a key={l.href} href={l.href} className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 text-sm hover:border-[var(--team-accent)]">{l.label}</a>)}</nav>}

      {bio && <section className={panel} aria-label="Player details"><BioFacts bio={bio} /></section>}

      {(value.current || value.career) && <section className={panel} aria-label="ABO Value Index">
        <dl className="flex flex-wrap gap-x-10 gap-y-3 text-sm">
          {value.current?.index != null && <div><dt className="text-xs text-slate-400">ABO Value Index, this season</dt><dd className="mt-0.5"><span className="text-lg font-semibold tabular-nums">{value.current.index.toFixed(1)}</span></dd></div>}
          {value.current && <div><dt className="text-xs text-slate-400">Performance, this season</dt><dd className="mt-0.5"><span className="text-lg font-semibold tabular-nums">{value.current.performance.toFixed(1)}</span> {value.current.tier}</dd></div>}
          {value.career && <div><dt className="text-xs text-slate-400">Career performance through {seasonLabel(LAST)}</dt><dd className="mt-0.5"><span className="text-lg font-semibold tabular-nums">{value.career.performance.toFixed(1)}</span> {value.career.tier}</dd></div>}
        </dl>
        <p className="mt-2 text-xs text-slate-400">Out of 100, using ABO’s default weights. <a href="/value-index#method" className="underline underline-offset-4">How it works</a></p>
      </section>}

      <HistoryPortfolio id={p.id} name={p.name} className={panel} />

      <section className={panel} aria-labelledby="diff-h">
        <h2 id="diff-h" className="text-xl font-semibold md:text-2xl" style={{ color: 'var(--team-accent)' }}>What Makes This Player Different?</h2>
        {p.highlights.length > 0 && <ul className="mt-4 grid gap-4 md:grid-cols-3">{p.highlights.map((h) => <li key={h.title + h.text} className="border-l-2 pl-4" style={{ borderColor: 'var(--team-accent)' }}><h3 className="font-semibold">{h.title}</h3><p className="mt-1 text-sm text-slate-200">{h.text}</p><p className="mt-2"><Source s={h.source} /></p></li>)}</ul>}
        <FactList facts={facts} />
        {!p.highlights.length && !facts.length && <p className="mt-3 text-sm text-slate-300">Nothing here can be shown yet, because the data on file is too thin to support a fair claim about {p.name}.</p>}
      </section>

      <section className={panel} aria-labelledby="career-h">
        <h2 id="career-h" className="text-xl font-semibold md:text-2xl" style={{ color: 'var(--team-accent)' }}>Career stats</h2>
        <CareerTable id={p.id} shard={shardOf(p.id)} ready={CAREERS_READY} seasons={rowsOf(p.id)} onFile={p.onFile} complete={careerComplete(p.id) || p.onFile.length > 0} />
      </section>

      {gamesOf(p.id) && <section className={panel} aria-labelledby="highs-h">
        <h2 id="highs-h" className="text-xl font-semibold md:text-2xl" style={{ color: 'var(--team-accent)' }}>Game highs</h2>
        <GameHighs id={p.id} games={gamesOf(p.id)!} earlier={(rowsOf(p.id, 0)[0]?.end ?? 9999) < GAMES_SINCE} through={GAMES_THROUGH} />
      </section>}

      {rowsOf(p.id, 0).length > 0 && <section className={panel} aria-labelledby="adv-h">
        <h2 id="adv-h" className="text-xl font-semibold md:text-2xl" style={{ color: 'var(--team-accent)' }}>Advanced stats</h2>
        <AdvancedTable id={p.id} />
      </section>}

      <PayHistory id={p.id} className={panel} />

      <RatingPanel id={p.id} className={panel} />

      {similar.length > 0 && <section className={panel} aria-labelledby="sim-h">
        <h2 id="sim-h" className="text-xl font-semibold md:text-2xl" style={{ color: 'var(--team-accent)' }}>Most similar careers</h2>
        <Neighbors id={p.id} name={p.name} list={similar} />
      </section>}

      <section className={panel} aria-labelledby="feats-h">
        <h2 id="feats-h" className="text-xl font-semibold md:text-2xl" style={{ color: 'var(--team-accent)' }}>Historic feats and rare company</h2>
        {p.feats.map((f) => <div key={f.title} className="mt-4"><h3 className="font-semibold">{f.title}: {f.status}</h3><dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2"><div><dt className="text-xs text-slate-400">Criteria</dt><dd>{f.criteria}</dd></div><div><dt className="text-xs text-slate-400">Compared with</dt><dd>{f.group}</dd></div><div><dt className="text-xs text-slate-400">Date checked</dt><dd>{f.checked}</dd></div><div><dt className="text-xs text-slate-400">Source</dt><dd><Source s={f.source} /></dd></div></dl></div>)}
        <p className="mt-3 text-sm text-slate-300">{facts.length ? 'Rankings and team highs counted by ABO are listed above. ' : ''}Official league, franchise and playoff records are not on file{p.feats.length ? ', so this list may be incomplete' : ''}. Check the <a className="underline underline-offset-4" href="https://www.nba.com/stats/alltime-leaders" target="_blank" rel="noreferrer">NBA all-time leaders</a>.</p>
      </section>

      <section className={panel} aria-labelledby="honors-h">
        <h2 id="honors-h" className="text-xl font-semibold md:text-2xl" style={{ color: 'var(--team-accent)' }}>Awards and honors</h2>
        {bio && bio.stars.length > 0 && <p className="mt-3"><span className="font-semibold">{starCount(bio.stars.length)} × All-Star</span> <span className="text-sm text-slate-300">{bio.stars.join(', ')}</span></p>}
        {p.honors.length > 0 && <ul className="mt-3 divide-y divide-white/10">{p.honors.map((h) => <li key={h.label} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2"><span className="font-semibold">{h.count} × {h.label}</span><span className="text-sm text-slate-300">{h.seasons}</span><Source s={h.source} /></li>)}</ul>}
        <p className="mt-3 text-sm text-slate-300">On file: every winner of the major player awards, every All-NBA, All-Defensive and All-Rookie team (checked {AWARDS_CHECKED}), championship rosters since 1996–97, and All-Star rosters. Titles before 1997 are missing. Check the <a className="underline underline-offset-4" href="https://www.nba.com/news/history-all-time-awards" target="_blank" rel="noreferrer">NBA award history</a>.</p>
        {p.aboRank && <p className="mt-3 border-t border-white/10 pt-3 text-sm"><span className="mr-2 rounded-full border border-violet-300/40 bg-violet-300/10 px-2 py-0.5 text-[11px] text-violet-200">ABO ranking, not an award</span>{p.aboRank}.</p>}
      </section>

      {news.length > 0 && <section className={panel} aria-labelledby="news-h"><h2 id="news-h" className="text-xl font-semibold md:text-2xl" style={{ color: 'var(--team-accent)' }}>News</h2><StoryList stories={news} /></section>}
    </main>
  )
}
