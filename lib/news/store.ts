import accountsJson from '@/data/news/accounts.json'
import postsJson from '@/data/news/posts.json'
import { mergePosts } from '@/lib/news/news.mjs'

export type Label = 'Official' | 'Reported' | 'Rumor'
export type Post = { id: string; source: string; url: string; published: string; label: Label; title: string }
export type Story = { event: string; kind: 'trade' | 'injury' | 'league' | 'milestone' | 'signing'; label: Label; title: string; summary: string; published: string; players: { id: string; name: string }[]; teams: string[]; posts: Post[] }
export const STORIES = mergePosts(postsJson) as unknown as Story[]
export const ACCOUNTS = accountsJson as { name: string; kind: string; links: { label: string; url: string }[]; covers: string; verified: string }[]
export const NEWS_UPDATED = '2026-12-25'
