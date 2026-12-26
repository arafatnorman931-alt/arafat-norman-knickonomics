'use client'
// A short list of one race, for pages that are not about awards. The full races live at /awards.
import { PlayerHeadshot, TeamLogo } from '@/components/media'
import { RACES_THROUGH, raceList, raceName, sayChance, type RaceId } from '@/lib/awards/live'
import { LEAGUE_BY_ID } from '@/lib/league/store'

export function AwardRaces({ only }: { only: RaceId }) {
  const l = raceList(only).slice(0, 10)
  return (
    <div>
      <ol className="mt-3 divide-y divide-white/10">{l.map((c) => { const p = LEAGUE_BY_ID.get(c.ref); return (
        <li key={c.key}><a href={`/awards/${only}/${c.key}`} className="flex min-h-14 items-center gap-3 py-2 hover:bg-white/5"><span className="w-6 text-right text-lg font-bold tabular-nums">{c.rank}</span>{p ? <PlayerHeadshot id={p.id} name={p.name} team={p.team} nbaId={p.nbaId} size={40} /> : <TeamLogo team={c.key} size={36} />}<span className="min-w-0 flex-1 truncate font-semibold">{p?.name ?? c.ref}</span><span className="text-sm text-slate-300">{sayChance(c)}</span><span className="w-12 text-right text-lg font-bold tabular-nums">{c.score.toFixed(1)}</span></a></li>) })}</ol>
      <p className="mt-3 text-sm text-slate-300">ABO’s prediction, not a vote. Games through {RACES_THROUGH}. <a href={`/awards/${only}`} className="underline">Full {raceName(only)} race</a></p>
    </div>
  )
}
