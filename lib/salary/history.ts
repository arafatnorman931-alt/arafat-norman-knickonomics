// Server-only: every salary and payroll on file, by player and by team, with Salary Now beside each.
import payrollsJson from '@/data/salaries/payrolls.json'
import playersJson from '@/data/salaries/players.json'
import { championSeasons } from '@/lib/champions'
import { CURRENT_END, sumNow, toNow } from '@/lib/cpi'
import { LIVE_ROWS, nameOf, rowsOf } from '@/lib/history/store'
import { franchiseAbbr, nbaPersonId } from '@/lib/media'
import { PAYROLL_2025_26, PAYROLL_2025_26_SOURCE } from '@/lib/payroll-2025-26'
import { summarize } from '@/lib/payroll'
import { fold } from '@/lib/players/search.mjs'
import { seasonForEndYear } from '@/lib/salary-cap'
import { records, type SalaryRecord } from '@/lib/salary-records'
import { FULL_NAME, teamThen } from '@/lib/salary/team-names'

export const PLAYER_SOURCES = [
  { label: 'Basketball-Reference salaries, collected by Jere Xu (MIT license)', url: 'https://github.com/jerrytigerxu/NBA-Salary-Prediction' },
  { label: 'ESPN salaries, collected by Edwin Jeon (public domain, CC0)', url: 'https://www.kaggle.com/datasets/ratin21/nba-player-salaries-2000-2025' },
  { label: 'ESPN salaries, collected by Nam Trung Tran (MIT license)', url: 'https://github.com/TNT57/NBA-fair-value' },
  { label: 'HoopsHype salaries, collected by Marc Bengoechea (MIT license)', url: 'https://github.com/MarcBengoechea/nba-roster-optimization-2025-26' },
  { label: 'ESPN salaries, collected by Omar Nava (MIT license)', url: 'https://github.com/avan-ramo/nba-player-salary-analysis' },
]
export const PAYROLL_SOURCES = [
  { label: 'HoopsHype payrolls, collected by Logan Lauton (public domain, CC0)', url: 'https://www.kaggle.com/datasets/loganlauton/nba-players-and-team-data' },
  { label: 'SalarySwish final payrolls', url: 'https://www.salaryswish.com/past-team-payrolls' },
]

type Raw = [number, number, string, number, number]
const idOf = (r: SalaryRecord) => (r.bref ? String(nbaPersonId(r.bref) ?? '') : '')
const curated = new Map<string, SalaryRecord>()
for (const r of records) if (r.salary && r.verified) curated.set(`${idOf(r) || fold(r.name)}|${r.year}`, r)

/** The site's checked records first. The open files fill every other season. */
const filled: SalaryRecord[] = []
for (const [id, year, team, salary, src] of (playersJson.rows as unknown) as Raw[]) {
  const k = `${id}|${year}`, own = curated.get(k) ?? curated.get(`${fold(nameOf(String(id)))}|${year}`)
  // A title roster lists what that team paid. When two teams paid him, the larger, whole-season figure is used.
  const whole = own && src === 0 && salary > own.salary! * 1.05
  if (own && !whole) continue
  const rec: SalaryRecord = { name: nameOf(String(id)), nba: String(id), year, season: seasonForEndYear(year), team: team ? teamThen(team, year) : '', abbr: team, salary, source: PLAYER_SOURCES[src].url, verified: true, note: whole ? 'Includes pay from more than one team.' : undefined }
  if (whole) { rec.bref = own.bref; for (const [q, v] of curated) if (v === own) curated.delete(q) }
  filled.push(rec)
}
const roster = new Set(championSeasons.flatMap((c) => c.players.map((p) => `${p.name}|${c.endYear}`))), open = new Set(((playersJson.rows as unknown) as Raw[]).map(([id, y]) => `${id}|${y}`))
/** A title roster shows what that team paid. With no second source, another team may have paid him too. */
const share = (r: SalaryRecord) => (r.note ? undefined : roster.has(`${r.name}|${r.year}`) && !open.has(`${idOf(r)}|${r.year}`) ? 'What this title team paid. Another team may have paid him too.' : undefined)
export const ALL: SalaryRecord[] = [...[...curated.values()].map((r) => ({ ...r, note: r.note ?? share(r), nba: idOf(r) || undefined, abbr: franchiseAbbr(r.team) ?? abbrOf(r.team) })), ...filled]

function abbrOf(team: string) {
  const last = team.split(' / ').at(-1)!
  return championSeasons.find((c) => c.team === last)?.abbr ?? FULL_NAME[last] ?? ''
}

const mine = new Map<string, SalaryRecord[]>()
for (const r of ALL) if (r.nba) { const l = mine.get(r.nba); if (l) l.push(r); else mine.set(r.nba, [r]) }
for (const l of mine.values()) l.sort((a, b) => a.year - b.year)

export type PayRow = { year: number; season: string; team: string; salary: number; now: number | null; source: string; note?: string }
export type Career = { rows: PayRow[]; total: number; now: number | null; played: number; /** Seasons he played with no salary on file. */ missing: string[]; /** Years in between with no games and no salary: retired, abroad, or hurt and paid. */ gaps: string[]; whole: boolean; first: number; last: number }
const live = new Map(LIVE_ROWS.map((r) => [r.id, [r]]))
/** One player's pay, season by season. Each season is adjusted on its own before anything is added. */
export function careerPay(id: string): Career | null {
  const l = mine.get(id)
  if (!l?.length) return null
  const rows = l.map((r) => ({ year: r.year, season: r.season, team: r.team, salary: r.salary!, now: toNow(r.salary!, r.year), source: r.source, note: r.note }))
  const seasons = [...new Set([...rowsOf(id, 0), ...(live.get(id) ?? [])].map((r) => r.end))], have = new Set(rows.map((r) => r.year))
  const missing = seasons.filter((y) => !have.has(y)).sort((a, b) => a - b), all = [...have, ...seasons], gaps: number[] = []
  for (let y = Math.min(...all); y <= Math.max(...all); y++) if (!have.has(y) && !seasons.includes(y)) gaps.push(y)
  return { rows, total: rows.reduce((t, r) => t + r.salary, 0), now: sumNow(rows.map((r) => ({ amount: r.salary, year: r.year }))), played: seasons.length, missing: missing.map(seasonForEndYear), gaps: gaps.map(seasonForEndYear), whole: !missing.length && !gaps.length, first: rows[0].year, last: rows.at(-1)!.year }
}
/** Career pay in today's dollars, only when the seasons on file agree with a published total to within 2%. */
export function careerNow(id: string, published: number) { const c = id ? careerPay(id) : null; return c?.whole && c.now !== null && Math.abs(c.total / published - 1) < 0.02 ? c.now : null }
export const PAID_IDS = [...mine.keys()]

// ——— Teams ———
export type PayrollRow = { year: number; season: string; abbr: string; team: string; payroll: number; now: number | null; source: { label: string; url: string }; low: boolean; title: boolean }
const champs = new Map(championSeasons.map((c) => [`${franchiseAbbr(c.abbr)}|${c.endYear}`, c]))
type Paid = [number, string, number, { label: string; url: string }, boolean]
const past: Paid[] = [
  ...((payrollsJson.rows as unknown) as [number, string, number, number, number][]).map(([y, t, n, s, low]): Paid => [y, t, n, PAYROLL_SOURCES[s], low === 1]),
  ...Object.entries(PAYROLL_2025_26).map(([t, n]): Paid => [2026, t, n, PAYROLL_2025_26_SOURCE, false]),
]
/** Every finished season on file. A title team with a complete total keeps the figure from its Champions page. */
export const PAYROLL_HISTORY: PayrollRow[] = past.map(([year, abbr, n, source, low]) => {
  const c = champs.get(`${abbr}|${year}`), s = c && summarize(c), full = s?.isFullTotal
  const payroll = full ? s!.payroll : n
  return { year, season: seasonForEndYear(year), abbr, team: teamThen(abbr, year), payroll, now: toNow(payroll, year), source: full ? c!.salarySource : source, low: !full && low, title: !!c }
})
export const PAYROLL_SEASONS = [...new Set(PAYROLL_HISTORY.map((r) => r.year))].sort((a, b) => b - a)
export const FIRST_PAY = Math.min(...PAYROLL_SEASONS)
export { CURRENT_END }
