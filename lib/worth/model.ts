// Pure rules for "What Is This Player Worth?". Runs in the browser and in tests.
export type Comp = { id: string; nba: string; name: string; team: string; age: number; salary: number; line: string }
export type Valued = {
  id: string; nba: string; name: string; team: string; pos: string; age: number; salary: number; line: string; games: number; possible: number; injury: string | null; contract: string | null; next: string | null
  /** Pay for his production so far, and if he played every game. */ impact: number; healthy: number
  /** Pay at his place in the performance order. */ place: number
  /** Middle salary of the most similar players. */ comp: number; comps: Comp[]
  ranks: { label: string; rank: number }[]
}
/** Average change in per-game value from this age to the next. Measured on regulars, 1996–97 to 2009–10, then smoothed. */
export const AGING: Record<number, number> = { 19: 1.25, 20: 1.2, 21: 1.15, 22: 1.1, 23: 1.05, 24: 1.02, 25: 0.99, 26: 0.97, 27: 0.94, 28: 0.92, 29: 0.89, 30: 0.87, 31: 0.85, 32: 0.84, 33: 0.83, 34: 0.82, 35: 0.81 }
export const agingAt = (age: number) => AGING[Math.min(35, Math.max(19, age))]
export const SERVICE = [{ id: 'a', label: '0 to 6 years', share: 0.25 }, { id: 'b', label: '7 to 9 years', share: 0.3 }, { id: 'c', label: '10 or more years', share: 0.35 }] as const
export type ServiceId = (typeof SERVICE)[number]['id']
/** A guess from age alone, since years in the league are not on file. */
export const guessService = (age: number): ServiceId => (age < 27 ? 'a' : age < 30 ? 'b' : 'c')

export type Fair = { value: number; low: number; high: number; readings: [string, number][] }
export function fair(p: Pick<Valued, 'impact' | 'healthy' | 'place' | 'comp'>, everyGame: boolean): Fair {
  const readings: [string, number][] = [['His production', everyGame ? p.healthy : p.impact], ['His place in the league', p.place], ['Similar players', p.comp]]
  const v = readings.map((r) => r[1])
  return { value: v.reduce((a, b) => a + b, 0) / v.length, low: Math.min(...v), high: Math.max(...v), readings }
}
export type Offer = { yearly: number[]; total: number; average: number; ceiling: number; capped: boolean; atFloor: boolean }
/** Fair pay for a deal starting now: each later year follows the usual change with age, within the league's highest and lowest first-year pay. */
export function offer(value: number, age: number, years: number, cap: number, share: number, minimum: number): Offer {
  const ceiling = cap * share
  let v = value
  const raw = Array.from({ length: years }, (_, i) => { if (i) v *= agingAt(age + i - 1); return v })
  const yearly = raw.map((n) => Math.min(ceiling, Math.max(minimum, n))), total = yearly.reduce((a, b) => a + b, 0)
  return { yearly, total, average: total / years, ceiling, capped: raw.some((n) => n > ceiling), atFloor: raw.some((n) => n < minimum) }
}
