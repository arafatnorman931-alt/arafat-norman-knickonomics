#!/usr/bin/env node
// Collects public videos and headlines about NBA history for the home page stories. No key, no cost.
// Only titles, links and times are kept, never the media itself. Items older than 60 days are dropped.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { FEEDS, parseFeed, useful } from '../lib/media-feeds.mjs'
const file = fileURLToPath(new URL('../data/media/feed.json', import.meta.url)), old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).items : []
const { LIVE_ROWS, nameOf } = await import('../lib/history/store.ts')
const names = LIVE_ROWS.map((r) => nameOf(r.id)), by = new Map(old.map((i) => [i.v ?? i.url, i])), before = by.size; let ok = 0
for (const f of FEEDS) try {
  // YouTube answers 503 now and then. Wait and ask again a few times, slowly.
  let r; for (let n = 0; n < 4; n++) { if (n) await new Promise((go) => setTimeout(go, n * 15_000)); r = await fetch(f.url, { signal: AbortSignal.timeout(20_000) }); if (r.status !== 503) break }
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  const body = await r.text(); const items = parseFeed(body, f), keep = items.filter((i) => useful(i, names)); ok++
  for (const i of keep) { const k = i.v ?? i.url; if (!by.has(k)) by.set(k, i) }
  console.log(`${f.id}: ${items.length} read, ${keep.length} about games or history`)
} catch (e) { console.log(`::warning::${f.id}: ${e.message}`) }
if (!ok) throw new Error('no feed answered; the stored list stays')
const items = [...by.values()].filter((i) => Date.now() - Date.parse(i.at) < 60 * 86_400_000).sort((a, b) => (a.at < b.at ? 1 : -1))
if (by.size === before && items.length === old.length) console.log('Nothing new.')
else { writeFileSync(file, `{"items":[\n${items.map((i) => JSON.stringify(i)).join(',\n')}\n]}\n`); console.log(`${by.size - before} new, ${items.length} kept`) }
