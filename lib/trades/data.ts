// Server-only: every team and player the trade tools use, and ABO's own search for destinations and packages.
import contractsJson from '@/data/trades/contracts.json'
import limitsJson from '@/data/trades/limits.json'
import { rowsOf } from '@/lib/history/store'
import { LEAGUE_ROWS } from '@/lib/league/store'
import { TEAM_ROWS, NOW_END, teamRates } from '@/lib/ratings/store'
import { gamesLeft } from '@/lib/records/races'
import { LINES, POOL, REAL } from '@/lib/roster/data'
import { impact } from '@/lib/roster/model'
import { PAYROLLS } from '@/lib/team-payroll'
import { checkLeg, evaluate, scorePlayer, type Asset, type Club, type Leg, type Result } from '@/lib/trades/engine'

export { LINES }
export const LIMITS = limitsJson, DEADLINE = limitsJson.deadline
export const CONTRACT_SOURCE = contractsJson.source
const later = contractsJson.years as Record<string, number[]>, stats = new Map(LEAGUE_ROWS.map((r) => [r.id, r])), blocked = limitsJson.blocked as Record<string, { until: string; why: string }>, alone = limitsJson.alone.until as Record<string, string>
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
const day = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })
export const TODAY = today()
const avail = (id: string, g: number, left: number) => { const past = [NOW_END - 1, NOW_END - 2].map((y) => rowsOf(id, 0).find((r) => r.end === y)?.g).filter((x): x is number => x !== undefined); return Math.min(1, (Math.min(g, 82 - left) + past.reduce((a, b) => a + b, 0)) / Math.max(1, 82 - left + 82 * past.length)) }
export const ASSETS: Asset[] = POOL.map((p) => {
  const s = stats.get(p.id)
  return { ...p, later: later[p.id] ?? null, o: s?.obpm ?? null, ast: s?.ast ?? 0, reb: s?.trb ?? 0, stocks: (s?.stl ?? 0) + (s?.blk ?? 0), tp: s?.tp ?? 0, tpa: s && s.g ? (s.tpaT ?? 0) / s.g : 0, pts: s?.pts ?? 0, usg: s?.usg ?? null, avail: avail(p.nba, p.games, gamesLeft(p.team)), blocked: blocked[p.id] && blocked[p.id].until > TODAY ? blocked[p.id].why : null, alone: alone[p.id] && alone[p.id] > TODAY ? day(alone[p.id]) : null }
})
const byId = new Map(ASSETS.map((a) => [a.id, a]))
export const get = (id: string) => byId.get(id)!
export const byNba = (id: string) => ASSETS.find((a) => a.nba === id) ?? null
const rates = new Map(TEAM_ROWS.filter((t) => t.end === NOW_END && t.phase === 0).map((t) => [t.team, teamRates(t)])), hard = limitsJson.hardCap as Record<string, { line: 'apron1' | 'apron2' }>
export const CLUBS: Club[] = REAL.map((t) => ({ team: t.team, payroll: t.payroll, repeater: t.repeater, ids: t.ids, w: t.w, l: t.l, left: gamesLeft(t.team), diff: t.diff, ortg: rates.get(t.team)?.o ?? 0, drtg: rates.get(t.team)?.d ?? 0, bill: PAYROLLS.find((p) => p.team === t.team)?.bill ?? 0, hardCap: hard[t.team]?.line ?? null }))
export const clubs = new Map(CLUBS.map((c) => [c.team, c]))
/** Every team's expected point difference now: half results, half roster model. */
export const NETS = CLUBS.map((c) => (c.diff + REAL.find((r) => r.team === c.team)!.net) / 2).sort((a, b) => b - a)
export const rankOfNet = (net: number) => Math.min(NETS.length, 1 + NETS.filter((n) => n > net + 1e-9).length)
export const run = (legs: Leg[]): Result => evaluate(legs, clubs, get, LINES, TODAY, DEADLINE, rankOfNet)

// ——— ABO's own search ———
/** Rough trade value: how much a player adds, more for the young, less for the old. Used only to keep both sides of an idea fair. */
export const value = (p: Asset) => { const a = p.age ?? 26, age = a <= 21 ? 1.9 : a <= 24 ? 1.55 : a <= 27 ? 1.25 : a <= 31 ? 1 : a <= 33 ? 0.8 : 0.55; return Math.max(0.15, ((impact(p) + 2.2) * Math.max(p.mpg, 8)) / 48) * age }
export type Idea = { team: string; legs: Leg[]; result: Result; /** The buyer's side falls short, so the seller would want draft picks too. */ picks: boolean; score: number }
const combos = (l: Asset[], k: number): Asset[][] => (k === 0 ? [[]] : l.flatMap((x, i) => combos(l.slice(i + 1), k - 1).map((r) => [x, ...r])))
/** The fairest legal package of up to four players that `team` could send for these players. Its two most valuable players stay. */
export function packageFor(targets: string[], from: string, team: string): Idea | null {
  const T = targets.map(get), want = T.reduce((t, p) => t + p.salary, 0), worth = T.reduce((t, p) => t + value(p), 0), A = clubs.get(from)!, B = clubs.get(team)!; if (!A || !B || from === team) return null
  const roster = B.ids.map(get).filter((p) => !p.blocked), core = new Set([...roster].sort((a, b) => value(b) - value(a)).slice(0, 2).map((p) => p.id)), pool = roster.filter((p) => !core.has(p.id) && (p.salary > 1.5e6 || want < 5e6))
  const legal: { ids: string[]; gap: number; v: number }[] = [], small = want <= 5e6
  if (small && B.ids.length < 15) legal.push({ ids: [], gap: 0, v: 0 })
  for (let k = 1; k <= (small ? 1 : 4); k++) for (const c of combos(pool, k)) {
    const s = c.reduce((t, p) => t + p.salary, 0); if (s < want * 0.6 || s > want * 1.3) { if (!small) continue }
    const ids = c.map((p) => p.id), a = checkLeg({ team: from, out: targets, in: ids }, A, get, LINES, TODAY, DEADLINE); if (!a.ok) continue
    if (!checkLeg({ team, out: ids, in: targets }, B, get, LINES, TODAY, DEADLINE).ok) continue
    const v = c.reduce((t, p) => t + value(p), 0); legal.push({ ids, v, gap: Math.abs(v - worth) + (v > worth ? 0.35 : 0) * Math.abs(v - worth) + k * 0.12 + (small ? s / 2e6 : 0) })
  }
  const best = legal.sort((x, y) => x.gap - y.gap)[0]; if (!best) return null
  const legs: Leg[] = [{ team: from, out: targets, in: best.ids }, { team, out: best.ids, in: targets }], result = run(legs)
  return { team, legs, result, picks: !small && best.v < worth * 0.8, score: Math.round(result.teams[0].score.total * 0.45 + result.teams[1].score.total * 0.55) }
}
export type Destination = { team: string; idea: Idea | null; chase: 'Should look at it' | 'Only at the right price' | 'Should pass' | 'No clear path'; fit: number; player: ReturnType<typeof scorePlayer>; pros: string[]; cons: string[]; reported: string | null; rank: number; room: string }
export function destinations(target: string, reported: Record<string, string> = {}, signing = false): Destination[] {
  const full = get(target), now = evaluate([{ team: full.team, out: [], in: [] }], clubs, get, LINES, TODAY, DEADLINE, rankOfNet).teams[0].before
  // A veteran signed in midseason comes off the bench, so he is judged in a smaller role than he had.
  const cut = signing ? 0.7 : 1, p: Asset = { ...full, mpg: full.mpg * cut, pts: full.pts * cut, ast: full.ast * cut, reb: full.reb * cut, stocks: full.stocks * cut, tp: full.tp * cut, tpa: full.tpa * cut }, look = (id: string) => (id === target ? p : get(id))
  return CLUBS.filter((c) => c.team !== p.team).map((c) => {
    const idea = packageFor([target], p.team, c.team), join = evaluate([{ team: c.team, out: idea?.legs[1].out ?? [], in: [target] }], clubs, look, LINES, TODAY, DEADLINE, rankOfNet).teams[0], before = join.before, after = join.after
    const player = scorePlayer(p, now, after, { ...c, ids: c.ids.filter((x) => !(idea?.legs[1].out ?? []).includes(x)) }, look, rankOfNet), pros: string[] = [], cons: string[] = [], d = after.net - before.net, r = rankOfNet(before.net)
    if (d > 0.4) pros.push(`ABO’s model makes them ${d.toFixed(1)} points per 100 possessions better.`); else if (d < -0.4) cons.push(`ABO’s model makes them ${Math.abs(d).toFixed(1)} points per 100 possessions worse.`); else cons.push('ABO’s model sees almost no change in how good they are.')
    if (r <= 10) pros.push(`They are contending now, ${ordinalOf(r)} of 30 by expected point difference.`); else if (r > 20) cons.push(`They rank ${ordinalOf(r)} of 30, so winning now is not the priority.`)
    const o = after.ortg - before.ortg, df = before.drtg - after.drtg; if (o > 0.5) pros.push(`Helps the offense (${o.toFixed(1)} per 100).`); if (df > 0.5) pros.push(`Helps the defense (${df.toFixed(1)} per 100).`); if (df < -0.5) cons.push(`Costs them on defense (${Math.abs(df).toFixed(1)} per 100).`); if (o < -0.5) cons.push(`Costs them on offense (${Math.abs(o).toFixed(1)} per 100).`)
    const fitPart = join.score.parts.find((x) => x.key === 'fit')!; if (fitPart.score < 55) cons.push(fitPart.why); if (p.age && before.age < 25.5 && p.age >= 31) cons.push(`Their minutes go to players averaging ${before.age.toFixed(0)} years old; he is ${p.age}.`)
    const open = c.ids.length < 15; if (signing) (open ? pros : cons).push(open ? 'They have an open roster spot.' : 'Their roster is full, so someone would have to go.')
    if (!idea) cons.push('ABO found no legal package of four players or fewer that is close to fair.')
    const fit = Math.round((signing ? join.score.total : idea?.score ?? join.score.total * 0.5) * 0.6 + player.total * 0.4 + Math.max(-10, Math.min(8, d * 4)) - (r > 20 && (p.age ?? 0) >= 30 ? 10 : 0) - (signing && !open ? 3 : 0))
    const chase: Destination['chase'] = !idea ? 'No clear path' : fit >= 64 && d > 0.4 ? 'Should look at it' : fit >= 54 ? 'Only at the right price' : 'Should pass'
    return { team: c.team, idea, chase, fit: Math.max(0, Math.min(100, fit)), player, pros, cons, reported: reported[c.team] ?? null, rank: r, room: join.check.status }
  }).sort((a, b) => b.fit - a.fit)
}
const ordinalOf = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
