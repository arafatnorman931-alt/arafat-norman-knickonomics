export type MediaItem = { v: string; title: string; at: string; source: string }
type Feed = { id: string; name: string; check: string; playlist: string; url: string }
export const FEEDS: Feed[]
export function parseFeed(xml: string, feed: Feed): MediaItem[]
export function parseApi(json: unknown, feed: Feed): MediaItem[]
export function useful(item: MediaItem, names: string[]): boolean
export function gameOf(title: string): { away: string; home: string; date: string } | null
export function videoFor(items: MediaItem[], story: { name: string; date: string; teams: string[] }): MediaItem | null
export type GameReel = { v: string; title: string; at: string; ext: boolean; away: string; home: string; date: string }
export function reels(items: { v: string; title: string; at: string; source: string }[]): GameReel[]
export function reelFor(list: GameReel[], game: { date: string; away: string; home: string }, ext?: boolean): GameReel | null
