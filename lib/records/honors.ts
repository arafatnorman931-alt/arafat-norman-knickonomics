// Server-only: the short honors line under a name.
import { AWARD_WINNERS } from '@/lib/awards/winners'
import { bioOf } from '@/lib/history/store'
import { CHAMPIONS } from '@/lib/records/books'

const tally = (l: { id: string }[]) => { const m = new Map<string, number>(); for (const x of l) m.set(x.id, (m.get(x.id) ?? 0) + 1); return m }
const T: [Map<string, number>, string, string][] = [[tally(AWARD_WINNERS.mvp ?? []), 'MVP', 'MVPs'], [tally(CHAMPIONS), 'title', 'titles'], [tally(AWARD_WINNERS.dpoy ?? []), 'DPOY', 'DPOYs'], [tally(AWARD_WINNERS['all-nba'] ?? []), 'All-NBA', 'All-NBA']]
export function honorsLine(id: string) {
  const l = T.flatMap(([m, one, many]) => { const n = m.get(id); return n ? [`${n} ${n === 1 ? one : many}`] : [] }), s = bioOf(id)?.stars.length
  if (s) l.push(`${s} All-Star`)
  return l.slice(0, 4).join(', ')
}
