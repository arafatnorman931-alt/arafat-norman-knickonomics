// Trade rules, before-and-after projections and the ABO trade score. Pure: runs in the browser, on the server and in tests.
import { BACKUP, impact, matchesOneByOne, minutes, project, type Lines, type Pick } from '@/lib/roster/model'

export type Asset = Pick & { /** Salary after this season, or null when it is not on file. */ later: number[] | null; o: number | null; ast: number; reb: number; stocks: number; tp: number; tpa: number; pts: number; usg: number | null; /** Share of team games played over three seasons. */ avail: number; blocked: string | null; alone: string | null }
export type Club = { team: string; payroll: number; repeater: boolean; ids: string[]; w: number; l: number; left: number; diff: number; ortg: number; drtg: number; bill: number; hardCap: 'apron1' | 'apron2' | null }
export type Leg = { team: string; out: string[]; in: string[] }
export type Check = { team: string; ok: boolean; sent: number; back: number; before: number; after: number; status: string; rule: string; notes: string[]; problems: string[] }
const M = (n: number) => `$${(Math.abs(n) / 1e6).toFixed(1)}M`
/** The veteran-minimum cap charge. A player on it can be taken on without matching salary. */
export const MIN_CHARGE = 2_449_421
/** $7.5 million in 2023–24, raised each year with the cap. */
export const STEP = 9_096_000
export const statusOf = (p: number, L: Lines) => (p > L.apron2 ? 'Over the second apron' : p > L.apron1 ? 'Over the first apron' : p > L.tax ? 'Over the tax line' : p > L.cap ? 'Over the cap' : 'Under the cap')
export const mostBack = (out: number) => Math.max(Math.min(2 * out + 250_000, out + STEP), 1.25 * out + 250_000)

export function checkLeg(leg: Leg, club: Club, get: (id: string) => Asset, L: Lines, today: string, deadline: string): Check {
  const out = leg.out.map(get), inn = leg.in.map(get), sum = (l: Asset[]) => l.reduce((t, p) => t + p.salary, 0), free = inn.filter((p) => p.salary <= MIN_CHARGE)
  const sent = sum(out), back = sum(inn), match = back - sum(free), after = club.payroll - sent + back, notes: string[] = [], problems: string[] = [], size = club.ids.length - out.length + inn.length
  let rule = ''
  if (today > deadline) problems.push('The trade deadline has passed.')
  for (const p of out) if (p.blocked) problems.push(`${p.name} cannot be traded now. ${p.blocked}`)
  const underCap = after <= L.cap, single = matchesOneByOne(out.map((p) => p.salary), inn.filter((p) => p.salary > MIN_CHARGE).map((p) => p.salary))
  const combined = !underCap && out.length > 1 && !single
  if (!out.length && !inn.length) return { team: club.team, ok: true, sent, back, before: club.payroll, after, status: statusOf(after, L), rule: 'Not involved yet.', notes, problems }
  if (underCap) rule = `Stays under the cap at ${M(after)}, so salaries do not have to match.`
  else if (!match) rule = inn.length ? 'The player coming in is on a minimum deal, which any team can take on.' : 'Sends salary out and takes nothing back that has to match.'
  else if (after > L.apron1) {
    rule = `Ends over the first apron, so it can take back no more than it sends (${M(sent)}).`
    if (match > sent) problems.push(`It would take back ${M(match - sent)} too much. Over the first apron, incoming salary cannot be higher than outgoing.`)
    if (after > L.apron2 && combined) problems.push('Over the second apron a team cannot combine salaries. Each player coming in has to fit inside one player going out.')
  } else {
    const max = mostBack(sent); rule = `Can take back up to ${M(max)} for ${M(sent)}.`
    if (match > max) problems.push(`It would take back ${M(match)}, which is ${M(match - max)} over the limit of ${M(max)}.`)
    else if (match > sent) notes.push(`Taking back more than it sends caps this team at the first apron, ${M(L.apron1)}, for the rest of the season.`)
  }
  if (combined) { notes.push(`Combining salaries caps this team at the second apron, ${M(L.apron2)}, for the rest of the season.`); for (const p of out) if (p.alone) problems.push(`${p.name} was traded this month and cannot be combined with other salaries until ${p.alone}.`) }
  if (club.hardCap && after > L[club.hardCap]) problems.push(`This team is reported to be hard-capped at ${M(L[club.hardCap])}. The trade would put it at ${M(after)}.`)
  if (size > Math.max(15, club.ids.length)) problems.push(`It would have ${size} players on standard contracts. The limit is 15, so ${size - 15} more must leave.`)
  if (size < 14) notes.push(`It would have ${size} players and must sign ${14 - size} more within two weeks.`)
  for (const l of [L.apron1, L.apron2]) if (Math.abs(after - l) < 1_500_000) notes.push(`It would end within ${M(1_500_000)} of the ${l === L.apron1 ? 'first' : 'second'} apron. Bonuses and other small charges could change the answer.`)
  return { team: club.team, ok: !problems.length, sent, back, before: club.payroll, after, status: statusOf(after, L), rule, notes, problems }
}

// ——— Before and after ———
export type Side = { net: number; ortg: number; drtg: number; wins: number; low: number; high: number; payroll: number; owed: number; starters: string[]; bench: number; threes: number; tpp: number; ast: number; reb: number; stocks: number; top3: number; age: number; size: number }
const SLOPE = 1.378 // same fit as the roster builder
const clamp = (n: number, a = 0, b = 100) => Math.min(b, Math.max(a, n))
const offense = (p: Asset) => { const m = p.games * p.mpg; return p.o === null || !m ? BACKUP / 2 : (p.o * m + (BACKUP / 2) * 300) / (m + 300) }
export function side(club: Club, ids: string[], payroll: number, get: (id: string) => Asset, base?: { ids: string[] }): Side {
  const l = ids.map(get), mins = minutes(l, []), fill = Math.max(0, 240 - mins.reduce((a, b) => a + b, 0)), was = (base?.ids ?? ids).map(get), wasMins = minutes(was, []), wasFill = Math.max(0, 240 - wasMins.reduce((a, b) => a + b, 0))
  const sum = (ps: Asset[], ms: number[], f: (p: Asset) => number, gap: number) => ps.reduce((t, p, i) => t + (f(p) * ms[i]) / 48, 0) + (gap * (ms === mins ? fill : wasFill)) / 48
  const dNet = project(l).net - project(was).net, dO = SLOPE * (sum(l, mins, offense, BACKUP / 2) - sum(was, wasMins, offense, BACKUP / 2)), games = club.w + club.l
  // What the team has really done counts for as much as what the model expects of the roster.
  const now = (club.diff + project(was).net) / 2, net = now + dNet, rest = (n: number) => club.w + club.left * clamp(0.5 + (2.7 * n) / 82, 0.05, 0.95)
  const per = (f: (p: Asset) => number) => l.reduce((t, p, i) => t + (p.mpg ? (f(p) / p.mpg) * mins[i] : 0), 0), order = l.map((p, i) => [p, mins[i]] as const).sort((a, b) => b[1] - a[1]), pts = l.map((p, i) => (p.mpg ? (p.pts / p.mpg) * mins[i] : 0)).sort((a, b) => b - a), tpa = per((p) => p.tpa), tp = per((p) => p.tp)
  return { net, ortg: club.ortg + dO, drtg: club.drtg - (dNet - dO), wins: rest(net), low: rest(net - 3), high: rest(net + 3), payroll, owed: l.reduce((t, p) => t + (p.later ?? []).reduce((a, b) => a + b, 0), 0), starters: order.slice(0, 5).map(([p]) => p.id), bench: order.slice(5, 10).reduce((t, [p]) => t + impact(p), 0) / Math.max(1, Math.min(5, order.length - 5)), threes: tpa, tpp: tpa ? tp / tpa : 0, ast: per((p) => p.ast), reb: per((p) => p.reb), stocks: per((p) => p.stocks), top3: pts.slice(0, 3).reduce((a, b) => a + b, 0) / Math.max(1, pts.reduce((a, b) => a + b, 0)), age: l.reduce((t, p, i) => t + (p.age ?? 26) * mins[i], 0) / Math.max(1, mins.reduce((a, b) => a + b, 0)), size: games }
}

// ——— The ABO trade score ———
export const WEIGHTS = { money: 12, fit: 10, roster: 18, offense: 8, defense: 8, chemistry: 10, future: 12, title: 8, feasible: 7, risk: 7 } as const
export type Key = keyof typeof WEIGHTS
export const NAMES: Record<Key, string> = { money: 'Financial impact', fit: 'Player compatibility', roster: 'Roster improvement', offense: 'Offensive improvement', defense: 'Defensive improvement', chemistry: 'On-court fit', future: 'Long-term sustainability', title: 'Championship potential', feasible: 'Feasibility', risk: 'Risk management' }
export type Part = { key: Key; score: number; why: string }
export type Score = { total: number; parts: Part[] }
export const grade = (n: number) => (n >= 70 ? 'Strong' : n >= 58 ? 'Good' : n >= 46 ? 'Mixed' : n >= 35 ? 'Weak' : 'Poor')
const say = (n: number, unit = '') => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(1)}${unit}`
const spot = (pos: string) => (/^(PG|SG|G)/.test(pos) ? 'guard' : /^(C)/.test(pos) ? 'center' : 'forward')
const TARGET = { guard: 96, forward: 96, center: 48 }
const move = (n: number) => (Math.abs(n) < 5e4 ? 'stays the same' : `${n > 0 ? 'rises' : 'falls'} ${M(n)}`)
export function total(parts: Part[]): number { const w = parts.reduce((t, p) => t + WEIGHTS[p.key], 0); return Math.round(parts.reduce((t, p) => t + p.score * WEIGHTS[p.key], 0) / w) }

export function scoreTeam(club: Club, leg: Leg, before: Side, after: Side, check: Check, get: (id: string) => Asset, L: Lines, rank: (net: number) => number, legs: number): Score {
  const inn = leg.in.map(get), out = leg.out.map(get), ids = [...club.ids.filter((id) => !leg.out.includes(id)), ...leg.in], roster = ids.map(get), mins = minutes(roster, [])
  const dPay = after.payroll - before.payroll, dOwed = after.owed - before.owed, cross = (l: number) => (before.payroll > l && after.payroll <= l ? 1 : before.payroll <= l && after.payroll > l ? -1 : 0), lines = cross(L.tax) + cross(L.apron1) + cross(L.apron2)
  // Season-long value of the change, so a trade in February is not scored lower than the same trade in December.
  const dNet = after.net - before.net, dO = after.ortg - before.ortg, dD = before.drtg - after.drtg, worst = inn.length ? inn : out
  const load = { guard: 0, forward: 0, center: 0 }; roster.forEach((p, i) => { load[spot(p.pos)] += mins[i] })
  const crowd = inn.map((p) => load[spot(p.pos)] - TARGET[spot(p.pos)]), over = crowd.length ? Math.max(...crowd) : 0, big = inn.filter((p) => p.mpg >= 15)
  const lead = [...roster].filter((p) => p.mpg >= 20 && p.usg !== null).sort((a, b) => b.usg! - a.usg!).slice(0, 3).reduce((t, p) => t + p.usg!, 0), dThree = after.threes - before.threes
  const ageIn = inn.length ? inn.reduce((t, p) => t + (p.age ?? 26), 0) / inn.length : before.age, ageOut = out.length ? out.reduce((t, p) => t + (p.age ?? 26), 0) / out.length : before.age, contender = rank(before.net) <= 10
  const miss = inn.length ? inn.reduce((t, p) => t + (1 - p.avail) * p.salary, 0) / inn.reduce((t, p) => t + p.salary, 0) : 0, longOld = inn.filter((p) => (p.age ?? 0) >= 32 && (p.later?.length ?? 0) > 0), unknown = worst.filter((p) => p.later === null && p.salary > 5e6)
  const r = rank(after.net), was = rank(before.net)
  const parts: Part[] = [
    { key: 'money', score: clamp(50 - (dPay / 1e6) * 1.6 + lines * 12 - (dOwed / 1e6) * 0.12), why: `Payroll ${move(dPay)} this season. Money owed after it ${move(dOwed)}.${lines ? ` Moves ${lines > 0 ? 'under' : 'over'} ${Math.abs(lines) === 1 ? 'a payroll line' : `${Math.abs(lines)} payroll lines`}.` : ''}` },
    { key: 'fit', score: inn.length ? clamp(78 - Math.max(0, over) * 1.6) : 50, why: !inn.length ? 'No player comes in.' : over > 8 ? `Crowds the ${inn.length === 1 ? spot(inn[0].pos) : 'same'} minutes: about ${Math.round(over)} more a game than there are.` : 'There are minutes at the positions coming in.' },
    { key: 'roster', score: clamp(50 + dNet * 9), why: `ABO’s model moves the team ${say(dNet)} points per 100 possessions.` },
    { key: 'offense', score: clamp(50 + dO * 10), why: `Offense ${say(dO)} points per 100 possessions.` },
    { key: 'defense', score: clamp(50 + dD * 10), why: `Defense ${dD >= 0 ? `${dD.toFixed(1)} points better` : `${Math.abs(dD).toFixed(1)} points worse`} per 100 possessions.` },
    { key: 'chemistry', score: clamp(64 - Math.max(0, lead - 78) * 1.5 + dThree * 2.2 - Math.max(0, big.length - 2) * 8), why: `The three biggest shot creators would use ${Math.round(lead)}% of plays if nobody adjusted. The team would take ${Math.abs(dThree).toFixed(1)} ${dThree >= 0 ? 'more' : 'fewer'} threes a game. Private relationships are not measured.` },
    { key: 'future', score: clamp(52 + (ageOut - ageIn) * (contender ? 1.6 : 3.4)), why: `Average age in ${ageIn.toFixed(0)}, out ${ageOut.toFixed(0)}. ${contender ? 'Counts less for a team trying to win now.' : 'Counts more for a team that is not contending.'}` },
    { key: 'title', score: clamp(100 - (r - 1) * 4.2 + (was - r) * 2), why: `Would rank ${ordinal(r)} of 30 by expected point difference, from ${ordinal(was)}.` },
    { key: 'feasible', score: check.ok ? clamp(92 - (leg.in.length + leg.out.length) * 5 - (legs - 2) * 12 - check.notes.length * 6) : 0, why: check.ok ? `Passes the salary rules ABO can check.${check.notes.length ? ` ${check.notes.length} ${check.notes.length === 1 ? 'warning' : 'warnings'}.` : ''}` : 'Breaks at least one rule.' },
    { key: 'risk', score: clamp(86 - miss * 110 - longOld.length * 12 - unknown.length * 4), why: !leg.in.length ? 'Nobody comes in, so nobody can get hurt.' : `Players coming in have missed ${Math.round(miss * 100)}% of games over three seasons, weighted by pay.${longOld.length ? ` ${longOld.map((p) => p.name).join(' and ')} would be paid past age 32.` : ''}` },
  ]
  return { total: total(parts), parts }
}
export const ordinal = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')

/** The same trade from the player's chair: minutes, role, winning and pay. */
export function scorePlayer(p: Asset, from: Side, to: Side, club: Club, get: (id: string) => Asset, rank: (net: number) => number): { total: number; parts: { name: string; score: number; why: string }[] } {
  const l = [...club.ids.filter((x) => x !== p.id).map(get), p], m = minutes(l, []), mine = m[l.length - 1], same = l.filter((x) => x.id !== p.id && spot(x.pos) === spot(p.pos) && x.mpg >= 24).length, lead = l.filter((x) => x.id !== p.id && (x.usg ?? 0) >= 26 && x.mpg >= 24).length
  const r = rank(to.net), was = rank(from.net), parts = [
    { name: 'Playing time', score: clamp(40 + (mine - 14) * 2.2 - Math.max(0, same - 2) * 8), why: `The model gives him ${Math.round(mine)} minutes a game. ${same} regular ${same === 1 ? 'player shares' : 'players share'} his position.` },
    { name: 'Role with the ball', score: clamp(86 - lead * 17), why: `${lead} ${lead === 1 ? 'teammate uses' : 'teammates use'} more than a quarter of the plays.` },
    { name: 'Chance to win', score: clamp(100 - (r - 1) * 4), why: `The team would rank ${ordinal(r)} of 30. His current team ranks ${ordinal(was)}.` },
    { name: 'Pay', score: 50, why: 'A trade does not change his contract.' },
  ]
  return { total: Math.round(parts[0].score * 0.35 + parts[1].score * 0.25 + parts[2].score * 0.3 + parts[3].score * 0.1), parts }
}

// ——— A whole trade ———
export type Result = { ok: boolean; teams: { leg: Leg; check: Check; before: Side; after: Side; score: Score }[] }
export function evaluate(legs: Leg[], clubs: Map<string, Club>, get: (id: string) => Asset, L: Lines, today: string, deadline: string, rank: (net: number) => number): Result {
  const teams = legs.map((leg) => {
    const club = clubs.get(leg.team)!, check = checkLeg(leg, club, get, L, today, deadline), ids = [...club.ids.filter((id) => !leg.out.includes(id)), ...leg.in]
    const before = side(club, club.ids, club.payroll, get), after = side(club, ids, check.after, get, club)
    return { leg, check, before, after, score: scoreTeam(club, leg, before, after, check, get, L, rank, legs.length) }
  })
  return { ok: teams.every((t) => t.check.ok) && teams.filter((t) => t.leg.in.length || t.leg.out.length).length > 1, teams }
}
export type { Lines, Pick }
