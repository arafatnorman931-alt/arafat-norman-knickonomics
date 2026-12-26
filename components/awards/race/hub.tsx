import Link from 'next/link'
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { Chance, Move } from '@/components/awards/race/bits'
import { FADE, PANEL, glow } from '@/components/records/panel'
import { Portrait } from '@/components/records/portrait'
import { Button, LINE } from '@/components/trades/parts'
import { AWARD_DATA, caseOf, isPlayer, raceOf } from '@/lib/awards/cases'
import { RACES } from '@/lib/awards/live'
import { longDay } from '@/lib/records/words'
import { teamTheme } from '@/lib/teams'

/** The front of the awards page: ABO's own award, then a card for each NBA race. */
export function RaceHub() {
  const a = raceOf('apoy')!, top = a.list[0], t = teamTheme(top.team)
  return (
    <>
      <section aria-labelledby="apoy-h" className="mb-12">
        <h2 id="apoy-h" className="text-2xl font-semibold tracking-tight md:text-3xl">ABO Player of the Year</h2>
        <p className="mt-1 max-w-3xl text-slate-300">ABO’s own award. It rates the best overall player and never looks at NBA voting.</p>
        <article className={`${PANEL} mt-4 md:grid md:grid-cols-[1.05fr_1fr]`} style={{ backgroundImage: `radial-gradient(80% 100% at 20% 20%, ${t.primary}99 0%, transparent 65%), linear-gradient(180deg, #151a22, #07090d)` }}>
          <div className="relative"><Portrait id={top.key} name={top.name} className={`h-64 md:h-full md:min-h-[24rem] ${FADE}`} /></div>
          <div className="px-4 pb-5 pt-3 md:px-7 md:py-7">
            <h3 className="text-balance text-5xl font-bold uppercase leading-[0.92] tracking-tight md:text-6xl">{top.name}</h3>
            <p className="mt-2 text-xl leading-snug text-slate-200">{caseOf('apoy', top).why.slice(0, 2).join(' ')}</p>
            <ol className="mt-4">{a.list.slice(0, 5).map((c) => <li key={c.key} className={`border-t ${LINE}`}><Link href={`/awards/apoy/${c.key}`} className="flex min-h-14 items-center gap-3 hover:bg-white/[0.06]"><span className="w-6 text-right text-2xl font-bold tabular-nums">{c.rank}</span><span className="w-8"><Move c={c} /></span><PlayerHeadshot id={`nba-${c.key}`} nbaId={Number(c.key)} name={c.name} team={c.team} size={40} /><span className="min-w-0 flex-1 truncate text-xl font-semibold">{c.name}</span><span className="text-2xl font-bold tabular-nums">{c.score.toFixed(1)}</span></Link></li>)}</ol>
            <p className="mt-4"><Button solid href="/awards/apoy">See the top 10</Button></p>
          </div>
        </article>
      </section>
      <section aria-labelledby="race-h" className="mb-12">
        <h2 id="race-h" className="text-2xl font-semibold tracking-tight md:text-3xl">NBA award predictions</h2>
        <p className="mt-1 max-w-3xl text-slate-300">Who ABO expects to win each {AWARD_DATA.season} award. Every formula was tested on past seasons. These are predictions, not votes or official results. Games through {longDay(AWARD_DATA.through)}.</p>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{RACES.filter((x) => x.id !== 'apoy').map((x) => { const r = raceOf(x.id)!, c = r.list[0]; return (
          <li key={x.id} data-race={x.id}><Link href={`/awards/${x.id}`} className={`${PANEL} grid h-full grid-cols-[8rem_1fr] hover:border-white/40`}>
            <span className="grid place-items-center" style={glow(c.team)}>{isPlayer(x.id) ? <Portrait id={c.key} name={c.name} lazy fit="object-cover object-top" className={`h-full min-h-52 w-full ${FADE}`} /> : <TeamLogo team={c.team} size={92} />}</span>
            <span className="flex min-w-0 flex-col px-3 py-3"><span className="text-lg leading-tight text-[var(--team-accent)]">{x.name}</span><span className="mt-1 text-balance text-[1.75rem] font-bold leading-[1]">{c.name}</span>
              {c.chance !== null && !['all-nba', 'all-defensive', 'all-rookie'].includes(x.id) && <span className="mt-1.5 text-lg text-slate-300"><Chance c={c} /> to win</span>}
              <span className="mt-auto pt-2">{r.list.slice(1, 4).map((o) => <span key={o.key} className="flex gap-2 text-lg leading-snug text-slate-200"><span className="w-4 text-right text-slate-400">{o.rank}</span><span className="truncate">{o.name}</span></span>)}</span></span>
          </Link></li>) })}</ul>
      </section>
    </>
  )
}
