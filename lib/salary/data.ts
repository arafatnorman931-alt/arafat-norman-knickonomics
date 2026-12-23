// Server-only: joins salaries, contracts, statistics and standings for the salary pages.
import standingsJson from '@/data/feeds/standings.json'
import { championSeasons } from '@/lib/champions'
import { CAREER_EARNINGS, EXTENSIONS, FIRST_ROUND_2026, NOW, ROOKIE_SCALE_2025, seasonEndLabel } from '@/lib/contracts'
import { LEAGUE, LEAGUE_ROWS, LEAGUE_SEASON } from '@/lib/league/store'
import { franchiseAbbr, nbaPersonId } from '@/lib/media'
import { summarize } from '@/lib/payroll'
import { fold } from '@/lib/players/search.mjs'
import { capShare, toCurrentCapDollars } from '@/lib/salary-cap'
import { CURRENT_END, seasonForEndYear } from '@/lib/cpi'
import { ALL, careerNow, careerPay } from '@/lib/salary/history'
import { playerWorth, teamWorth, type Worth } from '@/lib/salary/model'
import { TWO_WAY, TWO_WAY_PAY } from '@/lib/salary/two-way'
import { SEASON_RESULTS } from '@/lib/season-results'
import { PAYROLLS, finalAmount } from '@/lib/team-payroll'
import { DEFAULT_CURRENT } from '@/lib/value/data'

const rank = (values: number[]) => { const s = [...values].sort((a, b) => b - a); return values.map((v) => s.indexOf(v) + 1) }
export type Contract = { type: string; total: number | null; years: number | null; ends: string | null; note: string; source: string }
export type SalaryRow = {
  id: string; bref: string; name: string; team: string; pos: string; age: number | null; salary: number; rank: number; cap: number; contract: Contract | null; next: string | null; career: number | null; careerNow: number | null
  line: string; games: number | null; injury: string | null; worth: Worth | null; paidRank: number | null; madeRank: number | null; valueRank: number | null
}

/** Career pay is shown only when every season is on file, or a tracker publishes the total. */
const careerOf = (id: string, published?: number) => { const c = id ? careerPay(id) : null, whole = c?.whole ? c : null; return { career: published ?? whole?.total ?? null, careerNow: published ? careerNow(id, published) : whole?.now ?? null } }
const earned = new Map(CAREER_EARNINGS.map(([n, v]) => [fold(n) as string, v]))
const picks26 = new Set(FIRST_ROUND_2026.map((n) => fold(n) as string))
const scale25 = new Map(ROOKIE_SCALE_2025.map((r) => [fold(r[0]) as string, r[5]]))
function contractOf(name: string): { now: Contract | null; next: string | null } {
  const k = fold(name) as string
  const mine = EXTENSIONS.filter((e) => fold(e.name) === k)
  const later = mine.find((e) => e.start > NOW.end)
  const next = later ? `Extension of ${later.years} ${later.years === 1 ? 'year' : 'years'} starts in ${seasonEndLabel(later.start)}` : null
  const e = mine.find((x) => x.start <= NOW.end && x.start + x.years > NOW.end)
  if (e) return { now: { type: e.share ? 'Maximum extension' : e.kind, total: e.total, years: e.years, ends: seasonEndLabel(e.start + e.years - 1), note: e.note, source: e.source.url }, next }
  if (scale25.has(k)) return { now: { type: 'Rookie contract', total: scale25.get(k)!, years: 4, ends: '2028–29', note: 'Team options on the last two years', source: '/contracts#rookie' }, next }
  if (picks26.has(k)) return { now: { type: 'Rookie contract', total: null, years: 4, ends: '2029–30', note: 'Team options on the last two years', source: '/contracts#rookie' }, next }
  return { now: null, next }
}

const stat = new Map(LEAGUE_ROWS.map((r) => [r.id, r]))
const listed = [...new Map((LEAGUE.salaries.rows as unknown as { id: string; name: string; team: string; amount: number }[]).map((r) => [r.id, r])).values()].map((r) => ({ ...r, amount: finalAmount(r.amount) }))
const perf = new Map(DEFAULT_CURRENT.map((r) => [r.id, r]))
const rated = listed.flatMap((r) => { const s = stat.get(r.id), p = perf.get(String(nbaPersonId(r.id))); return s && p ? [{ id: r.id, salary: r.amount, bpm: s.bpm!, minutes: s.g * s.mp, score: p.score }] : [] })
export const SALARY_FLOOR = Math.min(...rated.map((r) => r.salary))
const worth = playerWorth(rated, SALARY_FLOOR)
const paidRank = rank(rated.map((r) => r.salary)), madeRank = rank(worth.map((w) => w.value)), valueRank = rank(worth.map((w) => w.index))
const slot = new Map(rated.map((r, i) => [r.id, i]))
const place = rank(listed.map((r) => r.amount))

export const SALARIES: SalaryRow[] = listed.map((r, i) => {
  const s = stat.get(r.id), k = slot.get(r.id), c = contractOf(r.name)
  return {
    id: String(nbaPersonId(r.id) ?? ''), bref: r.id, name: r.name, team: franchiseAbbr(s?.team ?? r.team) ?? r.team, pos: s?.pos ?? '', age: s?.age ?? null, salary: r.amount, rank: place[i], cap: r.amount / NOW.cap,
    contract: c.now, next: c.next, ...careerOf(String(nbaPersonId(r.id) ?? ''), earned.get(fold(r.name) as string)),
    line: s ? `${s.pts.toFixed(1)} PTS, ${s.trb.toFixed(1)} REB, ${s.ast.toFixed(1)} AST, ${s.stl.toFixed(1)} STL, ${s.blk.toFixed(1)} BLK` : '', games: s?.g ?? null,
    injury: s?.injury ? `${{ O: 'Out', D: 'Day to day', S: 'Out for the season' }[s.injury.status]}${s.injury.part ? `, ${s.injury.part.toLowerCase()}` : ''}` : null,
    worth: k === undefined ? null : worth[k], paidRank: k === undefined ? null : paidRank[k], madeRank: k === undefined ? null : madeRank[k], valueRank: k === undefined ? null : valueRank[k],
  }
}).sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name))
export const RATED = rated.length
/** Listed apart from SALARIES: this pay does not count against the cap and is outside the value model. */
export const TWO_WAYS: SalaryRow[] = TWO_WAY.map((t) => ({
  id: t.nba, bref: t.bref ?? '', name: t.name, team: t.team, pos: t.pos, age: t.age, salary: TWO_WAY_PAY.amount, rank: 1 + listed.filter((r) => r.amount > TWO_WAY_PAY.amount).length, cap: TWO_WAY_PAY.amount / NOW.cap,
  contract: { type: 'Two-way contract', total: null, years: null, ends: null, note: 'Full-season amount. Not counted against the salary cap', source: TWO_WAY_PAY.source.url }, next: null, career: null, careerNow: null,
  line: t.row ? `${t.row.pts.toFixed(1)} PTS, ${t.row.trb.toFixed(1)} REB, ${t.row.ast.toFixed(1)} AST, ${t.row.stl.toFixed(1)} STL, ${t.row.blk.toFixed(1)} BLK` : '', games: t.row?.g ?? null, injury: null, worth: null, paidRank: null, madeRank: null, valueRank: null,
})).sort((a, b) => a.name.localeCompare(b.name))

/** Past seasons with player salaries on file, newest first. The lists themselves load from /api/salaries. */
export const PAST_SEASONS = [...new Set(ALL.map((r) => r.year))].filter((y) => y < CURRENT_END).sort((a, b) => b - a).map((y) => ({ year: y, season: seasonForEndYear(y), players: ALL.filter((r) => r.year === y).length }))

// ——— Teams ———
type Standing = { team: string; w: number; l: number; pct: number; pf: number; pa: number; rank: number; conference: string }
const table = new Map((standingsJson.rows as unknown as Standing[]).map((r) => [r.team, r]))
export const STANDINGS_AT = standingsJson.updatedAt as string | null
export type Group = { key: 'starters' | 'bench' | 'out' | 'idle' | 'shared'; label: string; amount: number; players: { id: string; name: string; salary: number }[] }
export type TeamRow = {
  team: string; payroll: number; basis: string; low: number; high: number; tax: number; repeater: boolean; rank: number; capUsed: number; room: { cap: number; tax: number; apron1: number; apron2: number }
  status: string; w: number; l: number; pct: number; ppg: number; opp: number; worth: Worth | null; winRank: number | null; valueRank: number | null; perWin: number | null; groups: Group[]; top1: number; top3: number; top: { id: string; name: string; salary: number }[]
}
const pays = PAYROLLS.map((p) => p.published ?? (p.low + p.high) / 2)
const live = PAYROLLS.every((p) => table.has(p.team))
const tw = live ? teamWorth(PAYROLLS.map((p, i) => { const s = table.get(p.team)!; return { team: p.team, payroll: pays[i], winPct: s.pct, pf: s.pf, pa: s.pa } })) : null
const payRank = rank(pays), winRank = live ? rank(PAYROLLS.map((p) => table.get(p.team)!.pct)) : null, tv = tw ? rank(tw.map((w) => w.index)) : null
const LABELS: Record<Group['key'], string> = { starters: 'Starters', bench: 'Bench', out: 'Injured and out', idle: 'No games this season', shared: 'Paid by two teams' }
export const TEAMS: TeamRow[] = PAYROLLS.map((p, i) => {
  const s = table.get(p.team), pay = pays[i]
  const card = (r: { id: string; name: string; amount: number }) => ({ id: String(nbaPersonId(r.id) ?? ''), name: r.name, salary: r.amount })
  // Every salary lands in exactly one group, so the groups add up to the listed total.
  const kind = (id: string): Group['key'] => { const x = stat.get(id); return !x || !x.g ? 'idle' : x.injury && x.injury.status !== 'D' ? 'out' : (x.startShare ?? 0) >= 0.5 ? 'starters' : 'bench' }
  const groups = (Object.keys(LABELS) as Group['key'][]).map((key) => { const l = key === 'shared' ? p.shared : p.sure.filter((r) => kind(r.id) === key); return { key, label: LABELS[key], amount: l.reduce((t, r) => t + r.amount, 0), players: l.map(card) } }).filter((g) => g.players.length)
  const g = s ? s.w + s.l : 0
  return {
    team: p.team, payroll: pay, basis: p.published ? 'Payroll counted for tax' : p.high > p.low ? 'Middle of a range' : 'Listed salaries', low: p.low, high: p.high, tax: p.bill, repeater: p.repeater, rank: payRank[i], capUsed: pay / NOW.cap,
    room: { cap: NOW.cap - pay, tax: NOW.tax! - pay, apron1: NOW.apron1! - pay, apron2: NOW.apron2! - pay },
    status: pay > NOW.apron2! ? 'Over the second apron' : pay > NOW.apron1! ? 'Over the first apron' : pay > NOW.tax! ? 'Over the tax line' : pay > NOW.cap ? 'Over the cap' : 'Under the cap',
    w: s?.w ?? 0, l: s?.l ?? 0, pct: s?.pct ?? 0, ppg: g ? s!.pf / g : 0, opp: g ? s!.pa / g : 0, worth: tw?.[i] ?? null, winRank: winRank?.[i] ?? null, valueRank: tv?.[i] ?? null,
    perWin: s && s.w ? (pay * (g / 82)) / s.w : null, groups, top1: (p.sure[0]?.amount ?? 0) / p.high, top3: p.sure.slice(0, 3).reduce((t, r) => t + r.amount, 0) / p.high, top: p.sure.slice(0, 3).map(card),
  }
}).sort((a, b) => a.rank - b.rank)

export type TitleRow = { season: string; team: string; abbr: string; payroll: number; full: boolean; missing: number; now: number; cap: number; capDollars: number; w: number; l: number; pw: number; pl: number; finals: string; perWin: number; perPlayoffWin: number; top: { name: string; salary: number } | null; note: string }
export const TITLES: TitleRow[] = championSeasons.map((c) => {
  const p = summarize(c), r = SEASON_RESULTS[c.season], top = [...c.players].filter((x) => x.salary !== null).sort((a, b) => b.salary! - a.salary!)[0]
  const capDollars = toCurrentCapDollars(p.payroll, c.season)!
  return { season: c.season, team: c.team, abbr: c.abbr, payroll: p.payroll, full: p.isFullTotal, missing: p.missingCount, now: p.payrollNow, cap: capShare(p.payroll, c.season)!, capDollars, w: r.wins, l: r.losses, pw: r.playoffWins, pl: r.playoffLosses, finals: `${r.finalsScore} over the ${r.finalsOpponent}`, perWin: capDollars / r.wins, perPlayoffWin: capDollars / r.playoffWins, top: top ? { name: top.name, salary: top.salary! } : null, note: r.note ?? '' }
})
export const META = { season: LEAGUE_SEASON, payAsOf: LEAGUE.salaries.asOf, paySource: LEAGUE.salaries.source, statsAsOf: LEAGUE.advanced.asOf, cap: NOW.cap }
