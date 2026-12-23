import { VIEWS, type ViewId } from '@/lib/ratings/views'
import { ESTIMATE, FIRST_PBP, FIRST_PLAYERS, FIRST_TEAMS, THROUGH, label } from '@/lib/ratings/store'

export const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

/** The eleven sections, always in reach. */
export function Sections({ current }: { current?: ViewId }) {
  return (
    <nav aria-label="Net Rating sections" className="mt-6">
      <ul className="flex gap-2 overflow-x-auto pb-2 md:flex-wrap md:overflow-visible">
        {VIEWS.map((v) => <li key={v.id} className="shrink-0"><a href={`/net-rating/${v.id}`} aria-current={v.id === current ? 'page' : undefined} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm ${v.id === current ? 'border-[var(--team-accent)] bg-[var(--team-accent)] font-semibold text-slate-950' : 'border-white/20 hover:border-white/60'}`}>{v.title}</a></li>)}
      </ul>
    </nav>
  )
}

export function Guide() {
  return (
    <section aria-labelledby="guide-h" className="mt-10 rounded-2xl border border-white/15 bg-slate-950/80 p-4 md:p-6">
      <h2 id="guide-h" className="text-xl font-semibold">How to read these numbers</h2>
      <p className="mt-2 text-slate-300">Every rating is points per 100 possessions. For defense, lower is better.</p>
      <dl className="mt-4 grid gap-4 text-sm md:grid-cols-2">
        <div><dt className="font-semibold">ORtg, DRtg, Net: the player himself</dt><dd className="mt-1 text-slate-300">Points he produces per 100 possessions he uses, minus points he allows per 100 he faces. A big man who only finishes dunks can rate very high here.</dd></div>
        <div><dt className="font-semibold">On and Off: his team</dt><dd className="mt-1 text-slate-300">How the whole team did while he was on the floor, and while he sat in games he played. Teammates and opponents count too.</dd></div>
        <div><dt className="font-semibold">On/Off</dt><dd className="mt-1 text-slate-300">On-court net rating minus off-court net rating. Plus means his team did better with him playing.</dd></div>
        <div><dt className="font-semibold">Rel. (league-relative)</dt><dd className="mt-1 text-slate-300">The on-court rating minus the league average that season, so different eras can be compared.</dd></div>
      </dl>
      <details className="mt-4 text-sm"><summary className="min-h-11 cursor-pointer py-3 font-medium underline underline-offset-4">What years are covered, and where the numbers come from</summary>
        <ul className="list-disc space-y-2 pl-5 text-slate-300">
          <li>Team ratings are calculated from box scores since {label(FIRST_TEAMS)}. Before that they are estimates, because turnovers and offensive rebounds were not kept. On {ESTIMATE.tested} later team seasons where the real answer is known, the estimate missed offense and defense by {ESTIMATE.miss[0]} points on average and net rating by {ESTIMATE.miss[2]}.</li>
          <li>Individual ratings start in {label(FIRST_PLAYERS)}, the first season with player turnovers.</li>
          <li>On/off numbers and lineups start in {label(FIRST_PBP)}, the first season with free play-by-play. ABO rebuilds who was on the floor for every play. Seasons with over 15% of games missing (2002–03) are left out of single-season on/off rankings. A dash means nobody recorded it, not zero.</li>
          <li>Playoff ratings also start in {label(FIRST_PBP)}.</li>
          <li>Sites count possessions in slightly different ways, so numbers can differ by a point or two from other places.</li>
          <li>Play-by-play and box scores: <a className="underline" href="https://github.com/sportsdataverse/sportsdataverse-data" target="_blank" rel="noreferrer">SportsDataverse</a> (CC BY 4.0), through {day(THROUGH)}. Older totals: DatabaseBasketball archive. Ratings are calculated by ABO. <a className="underline" href="/methodology#net-rating">Full method</a>.</li>
        </ul>
      </details>
    </section>
  )
}
