// Server-only: every regular season with the averages the one-of-a-kind rules read. A figure the league did not keep is NaN, so no rule can pass on it.
import { LIVE_ROWS as LIVE, ROWS as PAST, bioOf, nameOf, playerOf, seasonGames } from '@/lib/history/store'
import type { SeasonRow } from '@/lib/history/engine'
export { bioOf, nameOf, playerOf }
export type SeasonRowX = SeasonRow & { ppg: number; rpg: number; apg: number; spg: number; bpg: number; mpg: number; fgp: number; tpp: number; ftp: number; tpm: number; tpaG: number; age: number; h: number; live: boolean; games70: boolean }
const per = (v: number | null | undefined, g: number) => (v === null || v === undefined ? NaN : v / g)
/** Most games anyone has played this season. */
export const NOW_G = Math.max(0, ...LIVE.map((r) => r.g))
const add = (live: boolean) => (r: SeasonRow): SeasonRowX => { const b = bioOf(r.id), g = r.g; return { ...r, live, games70: g >= 0.7 * (live ? NOW_G : seasonGames(r.end)), ppg: r.pts / g, rpg: per(r.trb, g), apg: per(r.ast, g), spg: per(r.stl, g), bpg: per(r.blk, g), mpg: per(r.min, g), fgp: per(r.fg, r.fga), tpp: per(r.tp, r.tpa ?? 0), ftp: per(r.ft, r.fta), tpm: per(r.tp, g), tpaG: per(r.tpa, g), age: b?.born ? (Date.parse(`${r.end}-02-01`) - Date.parse(b.born)) / 31_557_600_000 : NaN, h: b?.h ?? NaN } }
// Twenty games keeps out seasons of a few good nights. This season needs half of what the busiest player has.
export const ROWS = PAST.filter((r) => r.phase === 0 && r.g >= 20).map(add(false))
export const LIVE_ROWS = LIVE.filter((r) => r.g >= 10 && r.g >= NOW_G / 2).map(add(true))
