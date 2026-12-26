// Server-only: the full award cases. Every sentence is built from a number in data/awards/races.json.
import modelJson from '@/data/awards/model.json'
import racesJson from '@/data/awards/races.json'
import finalistsJson from '@/data/awards/finalists.json'
import { FORMULAS, PARTS, POOLS } from '@/lib/awards/model.mjs'
import { RACES, type RaceId } from '@/lib/awards/live'
import { LEAGUE_BY_ID } from '@/lib/league/store'
import { TEAM_NOW } from '@/lib/salary/team-names'

type Form = { min: number; pts: number; trb: number; ast: number; stl: number; blk: number; ts: number | null; w: number } | null
export type Cand = {
  key: string; name: string; team: string; ref: string | null; rank: number; prev: number | null; score: number; chance: number | null; over: boolean
  parts: Record<string, number>; trail: [string, number][]; stats: Record<string, number | null>; spots?: Record<string, number>; last5?: Form; last10?: Form
  rule?: { have: number; most: number; spare: number; status: 'out' | 'met' | 'risk' | 'track' }; prior?: { last: number; best: number; second: boolean; pts: number; trb: number; ast: number }; clutch?: number[]
}
export type Race = { pool: number; weights: Record<string, number>; chances: boolean; stage: number | null; days: string[]; defense?: string[]; out: { key: string; name: string; team: string; most: number }[]; list: Cand[]; next: [string, string, string][] }
type Data = { season: string; through: string; updated: string; games: number; of: number; ladder: { date: string; source: { label: string; url: string }; order: string[]; last: number[] } | null; races: Record<RaceId, Race> }
export const AWARD_DATA = racesJson as unknown as Data
export const raceOf = (id: string): Race | null => (RACES.some((r) => r.id === id) ? AWARD_DATA.races[id as RaceId] ?? null : null)
export const isPlayer = (id: string) => id !== 'coy'

type Tally = { seasons: number; first: number; three: number; five: number; hits: number | null; of: number | null }
export type Result = { end: number; rank: number | null; hits: number | null; votes: number | null; top: [string, string][] }
type Model = { weights: Record<string, number>; start: Record<string, number>; changed: boolean; before: { train: Tally; test: Tally }; after: { train: Tally; test: Tally }; chance?: Record<string, { ok: boolean; n: number; bins: [number, number, number, number | null, number | null][]; favorite?: number; won?: number }>; results?: Result[]; finalists: [number, number, number][] | null; past?: { end: number; top: [string, string, string, number][]; mvp?: string }[] }
export const MODEL = modelJson as unknown as { built: string; train: [number, number]; test: [number, number]; awards: Record<RaceId, Model> }
export const FINALISTS = finalistsJson
export const partOf = (k: string) => (PARTS as Record<string, { label: string; about: string }>)[k]
export const formula = (id: string) => (FORMULAS as Record<string, { name: string; pool: string; rule65?: boolean; picks?: number }>)[id]
export const poolText = (id: string) => (POOLS as Record<string, { text: string }>)[formula(id).pool]?.text ?? 'all 30 teams'

const nick = (t: string) => { const n = TEAM_NOW[t] ?? t; return n.endsWith('Trail Blazers') ? 'Trail Blazers' : n.split(' ').at(-1)! }
const f1 = (v: number | null | undefined) => (v === null || v === undefined ? '—' : v.toFixed(1)), pc = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${(v * 100).toFixed(1)}%`), sg = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}`)
const nth = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`
const place = (n?: number, of?: number) => (n && of && n <= 25 ? (n === 1 ? `, first among the ${of} candidates` : `, ${nth(n)} among the ${of} candidates`) : '')
export const fmt = { f1, pc, sg, nth }

/** One plain sentence for each part of the formula, with the numbers behind it. */
function sentence(k: string, c: Cand, r: Race, id: string): string {
  const s = c.stats, at = (x: string) => place(c.spots?.[x], r.pool), t = nick(c.team)
  switch (k) {
    case 'production': return `${f1(s.pts)} points, ${f1(s.trb)} rebounds and ${f1(s.ast)} assists a game.`
    case 'scoring': return `Scores ${f1(s.pts)} points a game${at('pts')}.`
    case 'impact': return `Box plus-minus of ${sg(s.bpm)}${at('bpm')}.${s.swing !== null && s.swing !== undefined ? ` The ${t} are ${f1(Math.abs(s.swing))} points per 100 possessions ${s.swing >= 0 ? 'better' : 'worse'} with him on the court.` : ''}`
    case 'efficiency': return `${pc(s.ts)} true shooting on ${f1(s.usg)}% usage${at('ts')}.`
    case 'twoway': return `Offensive box plus-minus ${sg(s.obpm)}, defensive ${sg(s.dbpm)}.`
    case 'team': return `The ${t} win ${pc(s.pct)} of their games, with a net rating of ${sg(s.net)}.`
    case 'available': return `Has played ${s.g} of his team’s ${Math.max(s.g ?? 0, (c.rule?.most ?? 0) ? 82 - (c.rule!.most - c.rule!.have) : 0)} games.`
    case 'sentiment': { const i = AWARD_DATA.ladder?.order.findIndex((n) => same(n, c.name)) ?? -1; return i >= 0 ? `No. ${i + 1} on NBA.com’s MVP ladder.` : 'Not among the 15 names in NBA.com’s latest MVP ladder.' }
    case 'defense': return `Defensive box plus-minus of ${sg(s.dbpm)}${at('dbpm')}, and ${f1(s.dws)} defensive win shares.`
    case 'stops': return `${f1(s.blk)} blocks and ${f1(s.stl)} steals a game.`
    case 'glass': return `${f1(s.trb)} rebounds a game.`
    case 'teamDefense': return `The ${t} allow ${f1(s.drtg)} points per 100 possessions${r.defense ? `, ${nth(r.defense.indexOf(c.team) + 1)} in the league` : ''}.`
    case 'leap': return c.prior ? `Points, rebounds and assists went from ${f1(c.prior.pts)}, ${f1(c.prior.trb)} and ${f1(c.prior.ast)} last season to ${f1(s.pts)}, ${f1(s.trb)} and ${f1(s.ast)}.` : ''
    case 'best': return c.prior ? `ABO’s production index is ${f1(s.made)}. His best earlier season was ${f1(c.prior.best)}.` : ''
    case 'level': return `Playing at a high level now: ${f1(s.pts)} points a game and a box plus-minus of ${sg(s.bpm)}.`
    case 'sophomore': return (c.parts.sophomore ?? 0) < 0 ? 'It is his second season, and voters expect second-year players to improve.' : 'Not a second-year player, so the leap was not expected.'
    case 'arrival': return (c.parts.arrival ?? 0) < -0.3 ? 'He was already among the league’s most productive players, and voters usually pass over those.' : 'He was not among the league’s stars before this season.'
    case 'over': return `The ${t} are ${s.w}–${s.l}. Last season’s ${pc(s.last)} pointed to about ${pc(s.expected)}, and they are at ${pc(s.pct)}.`
    case 'record': return `Winning ${pc(s.pct)} of games.`
    case 'margin': return `Net rating of ${sg(s.net)}.`
    case 'clutch': return `${c.clutch?.[0]} points in ${c.clutch?.[7]} close games, in the last five minutes with the score within five.`
    case 'cool': return `${c.clutch?.[1]} of ${c.clutch?.[2]} shots and ${c.clutch?.[3]} of ${c.clutch?.[4]} free throws in the clutch.`
    case 'dishes': return `${c.clutch?.[5]} clutch assists against ${c.clutch?.[6]} turnovers.`
  }
  return id
}
export const same = (a: string, b: string) => { const p = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/[^a-z ]/g, '').replace(/\s+(jr|sr|ii|iii|iv|v)$/, ''); return p(a) === p(b) }

export type Point = { key: string; label: string; text: string }
export type Case = { why: string[]; strengths: Point[]; weaknesses: Point[] }
/** Strengths and weaknesses compare him with the other nine leading candidates, not with the whole league. */
export function caseOf(id: string, c: Cand): Case {
  const r = raceOf(id)!, w = r.weights, ten = r.list.slice(0, Math.max(10, r.list.length)).filter((x) => x.key !== c.key), mean = (k: string) => ten.reduce((a, x) => a + (x.parts[k] ?? 0), 0) / Math.max(1, ten.length)
  const l = Object.keys(w).map((k) => ({ k, v: c.parts[k] ?? 0, gap: (c.parts[k] ?? 0) - mean(k), pull: w[k] * (c.parts[k] ?? 0) })), point = (k: string): Point => ({ key: k, label: partOf(k).label, text: sentence(k, c, r, id) })
  const strengths = l.filter((x) => x.gap > 0.15 && x.v > 0).sort((a, b) => w[b.k] * b.gap - w[a.k] * a.gap).slice(0, 3).map((x) => point(x.k))
  const weaknesses = l.filter((x) => x.gap < -0.15).sort((a, b) => w[a.k] * a.gap - w[b.k] * b.gap).slice(0, 3).map((x) => point(x.k))
  const why = [...l].sort((a, b) => b.pull - a.pull).slice(0, 3).filter((x) => x.pull > 0).map((x) => sentence(x.k, c, r, id))
  const extra: Point[] = [], s = c.stats, hurt = c.ref ? LEAGUE_BY_ID.get(c.ref)?.injury : null
  if (formula(id).rule65 && c.rule?.status === 'risk') extra.push({ key: 'rule', label: '65-game rule', text: `He can miss only ${c.rule.spare} more ${c.rule.spare === 1 ? 'game' : 'games'} and stay eligible.` })
  if (hurt) extra.push({ key: 'injury', label: 'Injury report', text: `${{ O: 'Out', D: 'Day to day', S: 'Out for the season' }[hurt.status]}${hurt.part ? `, ${hurt.part.toLowerCase()}` : ''}.` })
  if (isPlayer(id) && (s.tov ?? 0) >= 4 && id !== 'dpoy' && id !== 'all-defensive') extra.push({ key: 'tov', label: 'Turnovers', text: `${f1(s.tov)} turnovers a game.` })
  if (c.last10 && s.pts && c.last10.pts <= s.pts - 4 && ['apoy', 'mvp', 'roy', 'smoy', 'all-nba', 'all-rookie'].includes(id)) extra.push({ key: 'form', label: 'Recent form', text: `Down to ${f1(c.last10.pts)} points a game over his last 10.` })
  return { why: [...new Set(why)].filter(Boolean), strengths, weaknesses: [...extra, ...weaknesses].slice(0, 4) }
}
export function eligibility(id: string, c: Cand): { text: string; tone: 'good' | 'warn' | 'plain' } {
  if (!isPlayer(id)) return { text: 'Head coaches have no games minimum.', tone: 'plain' }
  if (id === 'apoy') return { text: 'An ABO award: 60% of team games and 24 minutes a game.', tone: 'plain' }
  if (id === 'smoy') return { text: `Eligible: ${c.stats.gs} starts in ${c.stats.g} games. More games off the bench than started, and no 65-game rule.`, tone: 'good' }
  if (!formula(id).rule65) return { text: 'No 65-game rule for this award.', tone: 'plain' }
  const r = c.rule!
  if (r.status === 'met') return { text: 'Has reached 65 qualifying games.', tone: 'good' }
  return r.status === 'risk' ? { text: `At risk: ${r.have} qualifying games, and he can miss ${r.spare} more.`, tone: 'warn' } : { text: `On track: ${r.have} qualifying games, and he can miss ${r.spare} more.`, tone: 'good' }
}
/** Where ABO and the NBA.com ladder are three or more places apart, and the parts of the formula behind it. */
export function gaps(): { c: Cand; ladder: number; text: string }[] {
  const l = AWARD_DATA.ladder, r = AWARD_DATA.races.mvp; if (!l) return []
  return r.list.flatMap((c) => {
    const i = l.order.findIndex((n) => same(n, c.name)) + 1, k = caseOf('mvp', c); if (i && Math.abs(i - c.rank) < 3) return []
    const higher = !i || i > c.rank, p = (higher ? k.strengths : k.weaknesses).find((x) => x.key !== 'sentiment')
    return [{ c, ladder: i, text: `ABO has him ${higher ? 'higher' : 'lower'}. ${p ? `The biggest reason is ${p.label.toLowerCase()}. ${p.text}` : ''}` }]
  })
}
