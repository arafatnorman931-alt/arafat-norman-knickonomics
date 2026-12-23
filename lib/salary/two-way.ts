// Two-way contracts for this season. Every one pays the same league-set amount.
import data from '@/data/league/two-way.json'
import { LEAGUE_ROWS } from '@/lib/league/store'
import { fold } from '@/lib/players/search.mjs'
import playerIds from '@/data/nba-player-ids.json'

export const TWO_WAY_PAY = { amount: data.amount, asOf: data.asOf, source: data.source, amountSource: data.amountSource }
const key = (s: string) => (fold(s) as string).replace(/\b(jr|sr|ii|iii|iv)\b/g, '').replace(/[^a-z]/g, '')
const rows = new Map(LEAGUE_ROWS.map((r) => [key(r.name), r]))
/** Only players without a listed standard salary: a converted player keeps his new deal. */
export const TWO_WAY = (data.players as [string, string][]).flatMap(([team, name]) => {
  const r = rows.get(key(name))
  return r && r.salary !== null ? [] : [{ name: r?.name ?? name, bref: r?.id, nba: r ? String((playerIds.ids as Record<string, number>)[r.id] ?? r.nbaId ?? '') : '', team, pos: r?.pos ?? '', age: r?.age ?? null, row: r ?? null }]
})
