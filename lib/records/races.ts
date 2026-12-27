// Server-only: will he get there by the end of the season? Every question, number and answer is worked out from the files.
import ladderJson from '@/data/awards/mvp-ladder.json'
import oddsJson from '@/data/records/race-odds.json'
import { AWARD_VOTES } from '@/lib/awards/history'
import { AWARD_WINNERS } from '@/lib/awards/winners'
import type { AwardId } from '@/lib/awards/types'
import { LIVE_ROWS, bioOf, nameOf, playerOf, rowsOf } from '@/lib/history/store'
import { sayChance as sayAward } from '@/lib/awards/live'
import { LEAGUE_ROWS, race as awardRace, type LeagueRow } from '@/lib/league/store'
import { finishedGames, STORED } from '@/lib/live/feed'
import { countsForSeason } from '@/lib/feeds/balldontlie.mjs'
import { franchiseAbbr } from '@/lib/media'
import { NOW, and, careerList, n0, ord } from '@/lib/records/store'
import { listHref } from '@/lib/records/links'
import { CAT, longDay } from '@/lib/records/words'
import { TEAM_NOW } from '@/lib/salary/team-names'

const STATS = ['pts', 'ast', 'trb', 'tp', 'stl', 'blk'] as const
type StatKey = (typeof STATS)[number]
const SEASON = 82
const ROUND: Record<StatKey, number[]> = { pts: [10000, 15000, 20000, 25000, 30000, 35000, 40000, 45000], ast: [5000, 7500, 10000, 12500], trb: [7500, 10000, 12500], tp: [1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000], stl: [1500, 2000, 2500], blk: [1500, 2000, 2500] }
const MARKS = [1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50]

// ——— Chances ———
type Table = Record<string, Record<string, number[][]>>
const LEFT = Object.keys((oddsJson.table as Table).pts).map(Number).sort((a, b) => a - b)
/** Games left on each team's schedule. */
const played = new Map<string, number>()
for (const g of STORED.games) if (g.state === 'final' && countsForSeason(g)) for (const t of [g.home.tricode, g.away.tricode]) played.set(t, (played.get(t) ?? 0) + 1)
export const gamesLeft = (team: string) => Math.max(0, SEASON - (played.get(team) ?? 0))
/** Share of his team's games a player has been in, this season and the two before it. */
export function availability(id: string, g: number, left: number) {
  const past = [NOW.season - 1, NOW.season - 2].map((y) => rowsOf(id, 0).find((r) => r.end === y)?.g).filter((x): x is number => x !== undefined)
  return Math.min(1, (Math.min(g, SEASON - left) + past.reduce((a, b) => a + Math.min(82, b), 0)) / (SEASON - left + 82 * past.length))
}
/** The spread of what like players kept of their pace: 51 steps from the worst case to the best. */
function spread(stat: StatKey, left: number, share: number): number[] {
  const g = share >= oddsJson.groups[1] ? 2 : share >= oddsJson.groups[0] ? 1 : 0, t = (oddsJson.table as Table)[stat]
  const hi = LEFT.find((l) => l >= left) ?? LEFT.at(-1)!, lo = [...LEFT].reverse().find((l) => l <= left) ?? LEFT[0], w = hi === lo ? 0 : (left - lo) / (hi - lo)
  return t[lo][g].map((x, i) => x * (1 - w) + t[hi][g][i] * w)
}
/** Chance that a kept share reaches `need`, reading between the steps. */
function above(s: number[], need: number): number {
  if (need <= s[0]) return 1
  if (need > s.at(-1)!) return 0
  const i = s.findIndex((x) => x >= need), a = s[i - 1], b = s[i]
  return 1 - (i - 1 + (b > a ? (need - a) / (b - a) : 1)) / (s.length - 1)
}
type Pace = { rate: number; left: number; s: number[] }
const live = new Map(LIVE_ROWS.map((r) => [r.id, r])), out = new Map(LEAGUE_ROWS.filter((r) => r.nbaId).map((r) => [String(r.nbaId), r.injury]))
/** The past cases are players who were in the lineup, so they say nothing about someone who has been gone for weeks. */
const away = new Set(LEAGUE_ROWS.filter((r) => r.nbaId && r.last && Date.parse(NOW.through) - Date.parse(r.last) > 21 * 864e5).map((r) => String(r.nbaId)))
function paceOf(id: string, c: StatKey): Pace | null {
  const r = live.get(id), team = playerOf(id)?.team; if (!r || !team || r.g < 5 || r.min! / r.g < 15) return null
  const left = gamesLeft(franchiseAbbr(team) ?? team); if (!left) return null
  return { rate: r[c]! / r.g, left, s: out.get(id)?.status === 'S' ? Array(51).fill(0) : spread(c, left, availability(id, r.g, left)) }
}
/** Chance to finish past a mark. A rival who is still playing keeps adding too. */
function chance(me: Pace, have: number, mark: number, rival: Pace | null): number {
  const full = me.rate * me.left; if (have >= mark && !rival) return 1; if (!full) return 0
  if (!rival) return above(me.s, (mark - have) / full)
  return rival.s.reduce((t, k) => t + above(me.s, (mark + k * rival.rate * rival.left - have) / full), 0) / rival.s.length
}

/** Rounded, because the method is good to about five points and no better. */
export const sayChance = (p: number) => (p < 0.03 ? 'Under 3%' : p > 0.97 ? 'Over 97%' : `About ${Math.max(5, Math.min(95, Math.round(p * 20) * 5))}%`)
export const verdict = (p: number) => (p >= 0.8 ? 'Very likely' : p >= 0.6 ? 'More likely than not' : p >= 0.4 ? 'Could go either way' : p >= 0.2 ? 'Possible, but against the odds' : p >= 0.05 ? 'A long shot' : 'Almost out of reach')

// ——— Career list races ———
export type Rung = { id: string; name: string; rank: number; value: string; need: string; games: number | null; chance: number; active: boolean }
export type RecordRace = { key: string; id: string; name: string; team: string; stat: string; question: string; answer: string; chance: number; have: number; mark: number; need: number; rank: number; rate: string; left: number; low: number; likely: number; high: number; every: number; needRate: string; everyText: string; ladder: Rung[]; status: string; score: number; /** The list he is climbing, opened at him. */ href: string }

const HYPE: Record<StatKey, number> = { pts: 1, ast: 0.9, trb: 0.85, tp: 0.95, stl: 0.75, blk: 0.75 }
const rankHype = (k: number) => ({ 1: 110, 2: 88, 3: 86, 5: 84, 10: 145, 15: 52, 20: 56, 25: 44, 30: 26, 40: 18, 50: 24 })[k] ?? 10
const roundHype = (c: StatKey, v: number) => ({ pts: { 45000: 100, 40000: 100, 35000: 95, 30000: 92, 25000: 72, 20000: 62, 15000: 34, 10000: 22 }, ast: { 12500: 85, 10000: 84, 7500: 48, 5000: 28 }, trb: { 12500: 75, 10000: 66, 7500: 30 }, tp: { 5000: 100, 4500: 96, 4000: 88, 3500: 76, 3000: 72, 2500: 50, 2000: 34, 1500: 20 }, stl: { 2500: 74, 2000: 64, 1500: 34 }, blk: { 2500: 74, 2000: 64, 1500: 34 } } as Record<StatKey, Record<number, number>>)[c][v] ?? 0

const hurt = (i: LeagueRow['injury']) => (i ? `${{ O: 'Out', D: 'Day to day', S: 'Out for the season' }[i.status]}${i.part ? ` (${i.part.toLowerCase()})` : ''} as of ${longDay(i.updated, { month: 'long', day: 'numeric' })}` : '')
function build(id: string, c: StatKey): RecordRace[] {
  const me = paceOf(id, c), l = careerList(c), at = l.findIndex((x) => x.id === id); if (!me || at < 0 || me.rate <= 0 || out.get(id)?.status === 'S' || away.has(id)) return []
  const have = l[at].value, rank = l[at].rank, reach = have + me.rate * me.left * 1.2, name = nameOf(id), team = franchiseAbbr(playerOf(id)!.team) ?? '', r = live.get(id)!
  const goals: { kind: 'rank' | 'round'; k: number; mark: number; rival: string | null; hype: number }[] = []
  for (const k of MARKS) if (k < rank) { const x = l[k - 1]; if (x && x.value < reach) goals.push({ kind: 'rank', k, mark: x.value + 1, rival: x.id, hype: rankHype(k) }) }
  for (const v of ROUND[c]) if (v > have && v < reach) goals.push({ kind: 'round', k: v, mark: v, rival: null, hype: roundHype(c, v) })
  return goals.map((g) => {
    const p = chance(me, have, g.mark, g.rival ? paceOf(g.rival, c) : null), need = g.mark - have, last = nameOf(id).split(' ').slice(1).join(' ') || name
    const goal = g.kind === 'rank' ? (g.k === 1 ? `first all-time in ${CAT[c]}` : `the top ${g.k} all-time in ${CAT[c]}`) : `${n0(g.k)} career ${CAT[c]}`
    const ahead = l.slice(0, at).filter((x) => x.value > have && x.value <= g.mark).reverse()
    const ladder: Rung[] = (g.kind === 'rank' ? ahead : ahead.slice(0, 4)).map((x) => { const pace = paceOf(x.id, c), n = x.value + 1 - have; return { id: x.id, name: nameOf(x.id), rank: x.rank, value: n0(x.value), need: n0(n), games: pace ? null : Math.ceil(n / me.rate), chance: chance(me, have, x.value + 1, pace), active: !!playerOf(x.id)?.active } })
    const full = me.rate * me.left, every = Math.round(have + full), per = need / me.left, d = (n: number) => n.toFixed(1)
    const rival = g.rival ? paceOf(g.rival, c) : null
    const everyText = rival ? `${nameOf(g.rival!)} is still playing and adds ${d(rival.rate)} a game himself. ${last} is at ${d(me.rate)}.` : every >= g.mark ? `At his average he gets there in ${n0(Math.ceil(need / me.rate))} games. The ${franchise(team)} have ${me.left} left.` : `Even with no missed games, his average leaves him ${n0(g.mark - every)} short. He would need ${d(per)} a game in all ${me.left} games left; he is at ${d(me.rate)}.`
    const by = ladder.length > 1 && g.kind === 'rank' ? ` ${ladder.length} players are in the way.` : ''
    return { key: `${id}-${c}-${g.kind}${g.k}`, id, name, team, stat: CAT[c], question: g.kind === 'rank' ? `Will ${name} finish the season ${g.k === 1 ? '' : 'in '}${goal}?` : `Will ${name} reach ${goal} this season?`, answer: `${verdict(p)}. ${last} is ${ord(rank)} with ${n0(have)} and needs ${n0(need)} more.${by}`, chance: p, have, mark: g.mark, need, rank, rate: d(me.rate), left: me.left, low: Math.round(have + full * me.s[5]), likely: Math.round(have + full * me.s[25]), high: Math.round(have + full * me.s[45]), every, needRate: d(per), everyText, ladder, status: hurt(out.get(id) ?? null), href: listHref({ board: c, focus: id }), score: g.hype * HYPE[c] * (p > 0.97 ? 0.25 : p < 0.01 ? 0.3 : 0.55 + 0.45 * (1 - Math.abs(p - 0.5) * 2)) * (r.g < 10 ? 0.6 : 1) }
  })
}
const franchise = (t: string) => TEAM_NOW[t] ?? t

let made: RecordRace[] | null = null
/** The best question for each player and statistic, biggest first. No player has more than two. */
export function recordRaces(): RecordRace[] {
  if (made) return made
  const all = finishedGames < 100 ? [] : LIVE_ROWS.flatMap((r) => STATS.flatMap((c) => build(r.id, c).sort((a, b) => b.score - a.score).slice(0, 1))).sort((a, b) => b.score - a.score)
  const n = new Map<string, number>(); made = all.filter((x) => { const k = (n.get(x.id) ?? 0) + 1; if (k > 2 || x.score < 24 || (x.chance < 0.03 && x.score < 60)) return false; n.set(x.id, k); return true }).slice(0, 24)
  return made
}

// ——— Award races ———
export type Contender = { id: string; name: string; team: string; line: [string, string][]; ladder: number | null; model: string; case: string[]; games: string }
export type AwardRace = { id: string; name: string; question: string; contenders: Contender[]; note: string }
const RACES: [AwardId, string][] = [['mvp', 'MVP'], ['dpoy', 'Defensive Player of the Year'], ['roy', 'Rookie of the Year'], ['smoy', 'Sixth Man of the Year']]
export const LADDER = (() => { const days = (Date.parse(NOW.through) - Date.parse(ladderJson.date)) / 864e5; return days <= 21 ? ladderJson : null })()
const endOf = NOW.season, seasonsEnd = (y: number) => Date.parse(`${y}-04-15`), ageAt = (id: string, y: number) => { const b = bioOf(id)?.born; return b ? (seasonsEnd(y) - Date.parse(b)) / 31_557_600_000 : null }

function contender(a: AwardId, r: LeagueRow, said: string): Contender & { hook: string } {
  const id = String(r.nbaId), name = r.name, wins = (AWARD_WINNERS[a] ?? []).filter((w) => w.id === id), label = RACES.find((x) => x[0] === a)![1], facts: string[] = []
  const votes = AWARD_VOTES.filter((v) => v.award === a).flatMap((v) => { const c = v.candidates.find((x) => x.id === r.id); return c ? [{ season: v.season, rank: Number.parseInt(String(c.rank).replace(/\D/g, '')) }] : [] }).filter((v) => Number.isFinite(v.rank)).sort((x, y) => (x.season < y.season ? -1 : 1))
  let hook = `win ${label}`
  if (a === 'roy') hook = `win ${label}`
  else if (!wins.length && votes.length) { const best = Math.min(...votes.map((v) => v.rank)), when = votes.filter((v) => v.rank === best).map((v) => v.season); facts.push(`Has never won it. He has had votes in ${votes.length} ${votes.length === 1 ? 'season' : 'seasons'}, and his best finish is ${ord(best)}, in ${and(when)}.`); hook = votes.length >= 4 ? `finally win his first ${label}` : `win his first ${label}` }
  else if (!wins.length) { facts.push('Has never won it.'); hook = `win his first ${label}` }
  else { facts.push(`Has won it ${wins.length === 1 ? 'once' : wins.length === 2 ? 'twice' : `${wins.length} times`}, most recently in ${endOf === wins.at(-1)!.end ? 'this season' : `${wins.at(-1)!.end - 1}–${String(wins.at(-1)!.end).slice(-2)}`}.`); hook = `win his ${ord(wins.length + 1)} ${label}` }
  const age = ageAt(id, endOf), first = new Map<string, number>()
  for (const w of AWARD_WINNERS[a] ?? []) { const y = ageAt(w.id, w.end); if (y && !first.has(w.id)) first.set(w.id, y); else if (y && y < first.get(w.id)!) first.set(w.id, y) }
  if (a !== 'roy' && !wins.length && age) {
    const younger = [...first].filter(([, y]) => y < age + 0.1).sort((x, y) => x[1] - y[1]), oldest = [...first].filter(([, y]) => y > age - 0.1).length
    if (younger.length < 5) { facts.push(`He would be ${Math.floor(age)} when the season ends, one of the five youngest winners ever.${younger.length ? ` The youngest is ${nameOf(younger[0][0])}, at ${Math.floor(younger[0][1])}.` : ''}`); hook = `become one of the youngest ${label}s ever` }
    else if (oldest < 5) facts.push(`He would be ${Math.floor(age)} when the season ends, one of the five oldest first-time winners.`)
  }
  const left = gamesLeft(franchiseAbbr(r.team) ?? r.team), spare = left - (65 - r.g), f = (n: number) => n.toFixed(1)
  const games = a === 'roy' || a === 'smoy' ? `${r.g} games so far. This award has no 65-game minimum.` : r.g >= 65 ? 'Has reached 65 games.' : spare < 0 ? `Cannot reach 65 games any more (${r.g} played, ${left} left).` : `${r.g} games so far. He can miss ${spare} more and still reach 65.`
  const line: [string, string][] = [[f(r.pts), 'points'], [f(r.trb), 'rebounds'], ...(a === 'dpoy' ? [] : [[f(r.ast), 'assists'] as [string, string]])]
  if (a === 'dpoy' || r.blk >= 2) line.push([f(r.blk), 'blocks']); if (a === 'dpoy' || r.stl >= 2) line.push([f(r.stl), 'steals'])
  const at = a === 'mvp' && LADDER ? LADDER.order.indexOf(name) : -1
  return { id, name, team: franchiseAbbr(r.team) ?? r.team, line, ladder: at < 0 ? null : at + 1, model: said, case: facts, games: r.injury ? `${games} ${hurt(r.injury)}.` : games, hook }
}
let awards: AwardRace[] | null = null
export function awardRaces(): AwardRace[] {
  if (awards) return awards
  const rows = new Map(LEAGUE_ROWS.map((r) => [r.id, r]))
  awards = RACES.flatMap(([a, name]) => {
    const c = awardRace(a, 40).filter((x) => x.player.nbaId); if (!c.length || finishedGames < 100) return []
    const told = new Map(c.map((x) => [x.id, x.chance === null ? `No. ${x.rank}` : sayAward(x).toLowerCase()]))
    const said = a === 'mvp' && LADDER ? LADDER.order.slice(0, 4).flatMap((n) => { const r = LEAGUE_ROWS.find((x) => x.name === n && x.nbaId); return r ? [r.id] : [] }) : []
    const ids = [...said, ...c.map((x) => x.id).filter((i) => !said.includes(i))].slice(0, a === 'mvp' ? 5 : 4)
    const l = ids.map((i) => contender(a, rows.get(i)!, told.get(i) ?? 'under 1%')); if (l.length < 2) return []
    // The one who would make a story first, then the favourite.
    const [x, y] = l[1].hook.startsWith('finally') ? [l[1], l[0]] : [l[0], l[1]]
    const question = x.hook === y.hook ? `Who will ${x.hook}: ${x.name} or ${y.name}?` : `Will ${x.name} ${x.hook}, or will ${y.name} ${x.hook.endsWith(name) && y.hook.startsWith('win') ? y.hook.replace(` ${name}`, '') : y.hook}?`
    return [{ id: a, name, question, contenders: l.map(({ hook: _, ...rest }) => rest), note: a === 'mvp' && LADDER ? 'Order: NBA.com’s MVP ladder, then ABO’s model.' : 'Order: ABO’s model.' }]
  })
  return awards
}
export const ODDS = { from: oddsJson.seasons[0], to: oddsJson.seasons[1], cases: Math.round(Object.values(oddsJson.cases).reduce((a, b) => a + b, 0) / Object.keys(oddsJson.cases).length) }
