export type Totals = Record<string, number>
export const CATS: [string, number][]
export const KEYS: string[]
export const PLAYOFF_KEYS: string[]
export const FRANCHISE_KEYS: string[]
export const COUNT_KEYS: string[]
export const STREAKS: Record<string, [string, number, number]>
export const TD_FLOOR: number
export function tens(l: Record<string, unknown>): number
export function isListed(l: Record<string, unknown>): boolean
export function gameScore(l: Record<string, unknown>): number
export function isNotable(l: Record<string, unknown>): boolean
export function floors(l: Record<string, unknown>): Totals
export function rankScore(r: number): number
export function milestoneScore(n: number): number
export function newMemory(): any
export function replay(mem: any, lines: any[], opts: any): { events: any[]; season: Map<string, Totals> }
export function upcoming(mem: any, opts: any): any[]
export function tdBoard(mem: any, list: [string, number][]): [string, number][]
