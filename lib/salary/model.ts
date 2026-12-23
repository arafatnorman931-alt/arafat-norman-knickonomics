// ABO's estimate of what basketball production is worth in salary. Pure functions, shared by pages and tests.
// It measures modeled basketball value against pay. It is not profit, revenue or what a team would offer.
import { percentiles, quantile } from '@/lib/value/model'

export type Rated = { id: string; salary: number; /** Points above a replacement player, per 100 possessions. */ bpm: number; minutes: number; /** Performance score from the Value Index. */ score: number }
export type Worth = { value: number; low: number; high: number; surplus: number; roi: number; index: number; tier: string }
export const REPLACEMENT = -2 // BPM of a freely available player, the level VORP is measured from
export const TIERS: [string, number][] = [['Exceptional value', 90], ['High value', 75], ['Moderate value', 50], ['Low value', 25], ['Poor value', 0]]
export const tierOf = (n: number) => TIERS.find(([, min]) => n >= min)![0]
export const roi = (value: number, pay: number) => ((value - pay) / pay) * 100

/** Splits `pool` so everyone gets `floor` and the rest follows each weight's share. */
export function split(pool: number, floor: number, weights: number[]): number[] {
  const total = weights.reduce((a, b) => a + b, 0)
  const rest = pool - floor * weights.length
  return weights.map((w) => floor + (total > 0 ? (rest * w) / total : rest / weights.length))
}
/** 0 to 100: half from dollars of surplus, half from value per salary dollar, each as a rank among those rated. */
export const efficiency = (values: number[], pay: number[]) => {
  const s = percentiles(values.map((v, i) => v - pay[i])), r = percentiles(values.map((v, i) => v / pay[i]))
  return s.map((x, i) => (x + r[i]) / 2)
}
/**
 * Two readings of a player's worth. Impact: the rated players' total pay, shared out by production above a
 * replacement player. Market: what the player at the same place in the performance order would earn if pay
 * followed performance. The estimate is their average; the two readings are its range.
 */
export function playerWorth(players: Rated[], floor: number): Worth[] {
  const pay = players.map((p) => p.salary)
  const impact = split(pay.reduce((a, b) => a + b, 0), floor, players.map((p) => Math.max(0, p.bpm - REPLACEMENT) * p.minutes))
  const sorted = [...pay].sort((a, b) => a - b)
  const market = percentiles(players.map((p) => p.score)).map((x) => quantile(sorted, x / 100))
  const value = impact.map((v, i) => (v + market[i]) / 2)
  const index = efficiency(value, pay)
  return value.map((v, i) => ({ value: v, low: Math.min(impact[i], market[i]), high: Math.max(impact[i], market[i]), surplus: v - pay[i], roi: roi(v, pay[i]), index: index[i], tier: tierOf(index[i]) }))
}

export type RatedTeam = { team: string; payroll: number; winPct: number; pf: number; pa: number }
export const TEAM_FLOOR = 0.12 // about 10 wins in 82: a team of replacement players
const POWER = 13.91 // Daryl Morey's exponent for turning points into expected wins
export const expectedWinPct = (pf: number, pa: number) => pf ** POWER / (pf ** POWER + pa ** POWER)
/** Team worth: league payroll shared by winning above a replacement-level team, by actual record and by points. */
export function teamWorth(teams: RatedTeam[]): Worth[] {
  const pay = teams.map((t) => t.payroll), pool = pay.reduce((a, b) => a + b, 0)
  const above = (x: number) => Math.max(0, x - TEAM_FLOOR)
  const byWins = split(pool, 0, teams.map((t) => above(t.winPct))), byPoints = split(pool, 0, teams.map((t) => above(expectedWinPct(t.pf, t.pa))))
  const value = byWins.map((v, i) => (v + byPoints[i]) / 2)
  const index = efficiency(value, pay)
  return value.map((v, i) => ({ value: v, low: Math.min(byWins[i], byPoints[i]), high: Math.max(byWins[i], byPoints[i]), surplus: v - pay[i], roi: roi(v, pay[i]), index: index[i], tier: tierOf(index[i]) }))
}
