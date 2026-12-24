#!/usr/bin/env node
// Collects public videos about NBA history for the home page stories. Costs nothing.
// Only titles, IDs and times are kept, never the media itself. Items older than 60 days are dropped.
// YOUTUBE_API_KEY (optional, free from Google) makes this dependable. Without it the public feeds are used, which often answer 503.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { FEEDS, parseApi, parseFeed, useful } from '../lib/media-feeds.mjs'
const file = fileURLToPath(new URL('../data/media/feed.json', import.meta.url)), old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).items : []
const { LIVE_ROWS, nameOf } = await import('../lib/history/store.ts')
const KEY = process.env.YOUTUBE_API_KEY, names = LIVE_ROWS.map((r) => nameOf(r.id)), by = new Map(old.map((i) => [i.v, i])), before = by.size; let ok = 0
async function read(f) {
  if (KEY) { const r = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${f.playlist}`, { headers: { 'x-goog-api-key': KEY }, signal: AbortSignal.timeout(20_000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return parseApi(await r.json(), f) }
  let r; for (let n = 0; n < 6; n++) { if (n) await new Promise((go) => setTimeout(go, 25_000)); r = await fetch(f.url, { signal: AbortSignal.timeout(20_000) }); if (r.status !== 503) break }
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return parseFeed(await r.text(), f)
}
await Promise.all(FEEDS.map(async (f) => { try {
  const items = await read(f), keep = items.filter((i) => useful(i, names)); ok++
  for (const i of keep) if (!by.has(i.v)) by.set(i.v, i)
  console.log(`${f.id}: ${items.length} read, ${keep.length} about games or history`)
} catch (e) { console.log(`::warning::${f.id}: ${e.message}`) } }))
const items = [...by.values()].filter((i) => Date.now() - Date.parse(i.at) < 60 * 86_400_000).sort((a, b) => (a.at < b.at ? 1 : -1))
if (!ok) console.log('No feed answered. The stored list stays, and the next run tries again.')
else if (by.size === before && items.length === old.length) console.log('Nothing new.')
else { writeFileSync(file, `{"items":[\n${items.map((i) => JSON.stringify(i)).join(',\n')}\n]}\n`); console.log(`${by.size - before} new, ${items.length} kept`) }
