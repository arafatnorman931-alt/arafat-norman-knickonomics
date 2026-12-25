#!/usr/bin/env node
// Collects headlines about trades and disputes from public feeds. Free, no key. Keeps title, link, source and time only.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { FEEDS, match, parse } from '../lib/trades/feed.mjs'
const file = fileURLToPath(new URL('../data/trades/feed.json', import.meta.url)), old = JSON.parse(readFileSync(file, 'utf8')), by = new Map(old.items.map((i) => [i.id, i])), before = by.size
const { LEAGUE_ROWS } = await import('../lib/league/store.ts')
const names = LEAGUE_ROWS.filter((r) => r.nbaId).map((r) => [String(r.nbaId), r.name]); let ok = 0
for (const f of FEEDS) try {
  const r = await fetch(f.url, { headers: { 'user-agent': 'ABO news reader (github.com/arafatnorman931-alt)', accept: 'application/rss+xml, application/xml, text/xml' }, signal: AbortSignal.timeout(20_000) })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  const items = parse(await r.text(), f), keep = match(items, names); if (!items.length) throw new Error('no readable items'); ok++
  for (const i of keep) if (!by.has(i.id)) by.set(i.id, i)
  console.log(`${f.name}: ${items.length} read, ${keep.length} kept`)
} catch (e) { console.log(`::warning::${f.name}: ${e.message}`) }
const items = [...by.values()].filter((i) => Date.now() - Date.parse(i.at) < 45 * 864e5 && Date.parse(i.at) < Date.now() + 36e5).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 250)
if (!ok) { console.log('No feed answered. The stored list stays.'); process.exit(0) }
if (by.size !== before || items.length !== old.items.length) { writeFileSync(file, `{"checked":"${new Date().toISOString()}","items":[\n${items.map((i) => JSON.stringify(i)).join(',\n')}\n]}\n`); console.log(`${by.size - before} new, ${items.length} kept`) } else console.log('Nothing new.')
