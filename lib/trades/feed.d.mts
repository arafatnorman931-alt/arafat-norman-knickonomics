export type FeedItem = { id: string; title: string; url: string; source: string; at: string }
export const FEEDS: { id: string; name: string; url: string; host: RegExp }[]
export function parse(xml: string, feed: { name: string; host: RegExp }): FeedItem[]
export function tagOf(title: string): string | null
export function match(items: FeedItem[], names: [string, string][]): (FeedItem & { players: string[]; tag: string | null })[]
export function fold(s: string): string
