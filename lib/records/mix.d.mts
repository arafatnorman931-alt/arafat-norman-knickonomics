export const LEVELS: Record<string, number[]>
export function complete(f: Record<string, number>): boolean
export function mixId(f: Record<string, number>): string
export function feats(l: Record<string, number>): Record<string, number>[]
export function newMix(): Map<string, any>
export function mix(mem: Map<string, any>, lines: any[], o: { end: number; born: (id: string) => string | null; quiet?: boolean }): any[]
