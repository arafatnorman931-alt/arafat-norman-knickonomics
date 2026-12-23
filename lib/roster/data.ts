// Server-only: players and real teams for the roster builder.
import standingsJson from '@/data/feeds/standings.json'
import { NOW } from '@/lib/contracts'
import { LEAGUE_ROWS } from '@/lib/league/store'
import { project, type Pick } from '@/lib/roster/model'
import { SALARIES, TEAMS } from '@/lib/salary/data'
import { TAX_BRACKET, PAYROLLS } from '@/lib/team-payroll'

const stat = new Map(LEAGUE_ROWS.map((r) => [r.id, r]))
export const POOL: Pick[] = SALARIES.map((r) => { const s = stat.get(r.bref); return { id: r.bref, nba: r.id, name: r.name, team: r.team, pos: r.pos, age: r.age, salary: r.salary, bpm: s?.bpm ?? null, mpg: s?.mp ?? 0, games: s?.g ?? 0, line: r.line, injury: r.injury } })
const byId = new Map(POOL.map((p) => [p.id, p]))
const table = new Map((standingsJson.rows as unknown as { team: string; w: number; l: number; pf: number; pa: number }[]).map((r) => [r.team, r]))
export type RealTeam = { team: string; payroll: number; repeater: boolean; ids: string[]; wins: number; net: number; w: number; l: number; diff: number }
export const REAL: RealTeam[] = TEAMS.map((t) => {
  const p = PAYROLLS.find((x) => x.team === t.team)!, s = table.get(t.team)
  // A player paid by two teams sits on the roster of the team he plays for.
  const ids = [...p.sure, ...p.shared].map((r) => r.id).filter((id) => byId.get(id)?.team === t.team)
  const j = project(ids.map((id) => byId.get(id)!))
  return { team: t.team, payroll: t.payroll, repeater: t.repeater, ids, wins: j.wins, net: j.net, w: s?.w ?? 0, l: s?.l ?? 0, diff: s ? (s.pf - s.pa) / (s.w + s.l) : 0 }
})
export const LINES = { cap: NOW.cap, tax: NOW.tax!, apron1: NOW.apron1!, apron2: NOW.apron2!, floor: NOW.floor! }
export { TAX_BRACKET }
