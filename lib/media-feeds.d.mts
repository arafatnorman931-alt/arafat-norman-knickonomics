export type MediaItem = { v?: string; url?: string; title: string; at: string; source: string }
export const FEEDS: { id: string; name: string; kind: string; url: string; check: string; host?: string }[]
export function parseFeed(xml: string, feed: { id: string; name: string; kind: string; check: string; host?: string }): MediaItem[]
export function useful(item: MediaItem, names: string[]): boolean
export function gameOf(title: string): { away: string; home: string; date: string } | null
export function mediaFor(items: MediaItem[], story: { name: string; date: string; teams: string[] }): { video: MediaItem | null; articles: MediaItem[] }
