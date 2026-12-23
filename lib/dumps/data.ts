// Server-only: adds the salary cap of the day and what each player did for his new team.
import { toNow } from '@/lib/cpi'
import playersJson from '@/data/ratings/players.json'
import nowJson from '@/data/ratings/now.json'
import metaJson from '@/data/ratings/meta.json'
import { franchise, nameTeam } from '@/lib/ratings/store'
import { SALARY_CAP, seasonForEndYear } from '@/lib/salary-cap'
import { DUMPS, type Dump } from '@/lib/dumps/trades'

export type DumpRow = Dump & { fromName: string; toName: string; season: string; /** Salary sent out, in today's dollars. */ now: number; netNow: number | null; /** Share of that season's cap. */ share: number; played: { name: string; games: number }[] }
// One line per player, season and team, so a season split between teams still counts for the right one.
const LINES = [...(playersJson.rows as unknown as [number, number, number, string, number][]), ...(nowJson.season > metaJson.last ? (nowJson.players as unknown as [number, number, number, string, number][]) : [])]
const games = (id: string, d: Dump) => LINES.filter(([who, end, phase, team]) => String(who) === id && !phase && end >= d.end && franchise(team) === franchise(d.to)).reduce((t, r) => t + r[4], 0)
export const DUMP_ROWS: DumpRow[] = DUMPS.map((d) => ({ ...d, fromName: nameTeam(d.from), toName: nameTeam(d.to), season: seasonForEndYear(d.end), now: toNow(d.salary, d.end)!, netNow: d.net === null ? null : toNow(d.net, d.end), share: d.salary / SALARY_CAP[seasonForEndYear(d.end)], played: d.players.map((p) => ({ name: p.name, games: games(p.id, d) })) }))
