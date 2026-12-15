// ⚠️ TEMPORARY RANKING FORMULA — placeholder until the reference video's methodology is supplied.
//
// This formula was written by Champonomics as a stand-in. It is NOT taken from the reference
// video (https://youtu.be/bp5jSCNBMJw), which could not be accessed when this was built.
// To replace it, edit RANKING_FORMULA and the two functions below; every leaderboard on the
// 50–40–90 page reads from here, and the page shows RANKING_FORMULA.name and .summary.
//
// Two numbers are produced for each season:
//
// 1. Proximity (closeness to the club), 0–100
//      shortfall = Σ max(0, threshold − published %) in percentage points, over FG/3P/FT
//      proximity = max(0, 100 − 10 × shortfall)
//    A 50–40–90 season scores 100. Each percentage point short anywhere costs 10.
//    Used to sort the near-miss leaderboards (ties: fewer total makes short, then higher composite).
//
// 2. Composite (overall shooting season), unbounded
//      composite = Σ signed margin over each threshold (percentage points)
//                  + volumeWeight × points per game
//    Used to order club members and the current-season race.

import { KINDS, isQualified, marginPoints, meetsAll, pastShotsNeeded, ppg, shortfallPoints, type PlayerSeason, type ShootingLine } from '@/lib/shooting/core'

export const RANKING_FORMULA = {
  id: 'champonomics-temp-v0',
  name: 'Temporary Champonomics formula (v0)',
  isTemporary: true,
  fromReferenceVideo: false,
  referenceVideo: 'https://youtu.be/bp5jSCNBMJw',
  weights: {
    /** Proximity points lost per percentage point of shortfall. */
    shortfallPenalty: 10,
    /** Composite points per point-per-game. */
    volume: 0.25,
  },
  summary:
    'Placeholder written by Champonomics, not taken from the reference video. Proximity = 100 − 10 × (total percentage points short of 50/40/90). Composite = sum of margins over 50/40/90 (percentage points) + 0.25 × points per game.',
} as const

export function totalShortfall(line: ShootingLine): number | null {
  let sum = 0
  for (const k of KINDS) {
    const s = shortfallPoints(line, k)
    if (s === null) return null
    sum += s
  }
  return Math.round(sum * 1000) / 1000
}

export function proximity(line: ShootingLine): number | null {
  const s = totalShortfall(line)
  if (s === null) return null
  return Math.max(0, Math.round((100 - RANKING_FORMULA.weights.shortfallPenalty * s) * 10) / 10)
}

export function composite(line: ShootingLine): number | null {
  let m = 0
  for (const k of KINDS) {
    const v = marginPoints(line, k)
    if (v === null) return null
    m += v
  }
  const p = ppg(line)
  if (p === null) return null
  return Math.round((m + RANKING_FORMULA.weights.volume * p) * 100) / 100
}

/** Past misses that would have had to be makes, counting each three once (it lifts FG% and 3P%). */
export function totalMakesShort(line: ShootingLine): number | null {
  return pastShotsNeeded(line)?.total ?? null
}

export type Ranked = PlayerSeason & {
  proximity: number | null
  composite: number | null
  shortfall: number | null
  makesShortTotal: number | null
  qualified: boolean
  member: boolean
}

export function rank(row: PlayerSeason): Ranked {
  return {
    ...row,
    proximity: proximity(row),
    composite: composite(row),
    shortfall: totalShortfall(row),
    makesShortTotal: totalMakesShort(row),
    qualified: isQualified(row),
    member: meetsAll(row),
  }
}

const nullsLast = (a: number | null, b: number | null, dir: 1 | -1) => {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  return (a - b) * dir
}

/** Closest first: highest proximity, then fewest makes short, then highest composite. */
export function byProximity(a: Ranked, b: Ranked): number {
  return nullsLast(a.proximity, b.proximity, -1) || nullsLast(a.makesShortTotal, b.makesShortTotal, 1) || nullsLast(a.composite, b.composite, -1)
}

export function byComposite(a: Ranked, b: Ranked): number {
  return nullsLast(a.composite, b.composite, -1) || nullsLast(a.proximity, b.proximity, -1)
}
