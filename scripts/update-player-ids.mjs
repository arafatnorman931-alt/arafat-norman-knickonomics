#!/usr/bin/env node
// Builds data/nba-player-ids.json (Basketball-Reference id → NBA person id) so the site can show
// official NBA.com headshots. Source: the NBA's own player index (all players, all seasons).
//
//   node --import ./scripts/lib/register.mjs scripts/update-player-ids.mjs [--dry-run]
//
// Matching is by normalised name; when several NBA players share a name, the one whose career
// years cover the seasons we hold is chosen, and anything still ambiguous is skipped (the site
// then shows initials — never a possibly-wrong photo). Existing IDs are never overwritten.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { NBA_HEADERS, seasonEndYear } from './lib/sources.mjs'
import { championSeasons } from '../lib/champions.ts'
import { PLAYERS } from '../lib/shooting/history.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = resolve(ROOT, 'data/nba-player-ids.json')
const dryRun = process.argv.includes('--dry-run')

export const normalize = (s) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\b(jr|sr|ii|iii|iv)\b\.?/g, '').replace(/[^a-z]/g, '')

/** Every Basketball-Reference player we show, with the season end-years we hold for him. */
export function wantedPlayers() {
  const want = new Map()
  const add = (id, name, year) => {
    const w = want.get(id) ?? { id, name, years: new Set() }
    w.years.add(year)
    want.set(id, w)
  }
  for (const s of championSeasons) for (const p of s.players) add(p.id, p.name, s.endYear)
  for (const p of PLAYERS) for (const r of p.rows) add(p.id, p.name, Number(r[0].slice(0, 4)) + 1)
  const cur = JSON.parse(readFileSync(resolve(ROOT, 'data/current-season.json'), 'utf8'))
  for (const r of cur.players) if (!r.playerId.startsWith('nba-')) add(r.playerId, r.name, Number(cur.season.slice(0, 4)) + 1)
  return [...want.values()]
}

/** index rows: { personId, name, from, to } with from/to = first/last season START year (NBA convention). */
export function matchIds(wanted, index, existing = {}) {
  const byName = new Map()
  for (const p of index) {
    const k = normalize(p.name)
    byName.set(k, [...(byName.get(k) ?? []), p])
  }
  const ids = { ...existing }
  const report = { matched: 0, kept: 0, ambiguous: [], missing: [] }
  for (const w of wanted) {
    if (ids[w.id]) { report.kept++; continue }
    const candidates = byName.get(normalize(w.name)) ?? []
    const fits = candidates.filter((c) => [...w.years].every((y) => y - 1 >= c.from && y - 1 <= c.to))
    if (fits.length === 1) { ids[w.id] = fits[0].personId; report.matched++ }
    else if (fits.length > 1 || (candidates.length > 1 && fits.length === 0)) report.ambiguous.push(w.name)
    else report.missing.push(w.name)
  }
  return { ids, report }
}

async function fetchIndex() {
  const end = seasonEndYear()
  const season = `${end - 1}-${String(end).slice(-2)}`
  const url = `https://stats.nba.com/stats/playerindex?College=&Country=&DraftPick=&DraftRound=&DraftYear=&Height=&Historical=1&LeagueID=00&Season=${season}&SeasonType=Regular%20Season&TeamID=0&Weight=`
  const res = await fetch(url, { headers: NBA_HEADERS, signal: AbortSignal.timeout(45_000) })
  if (!res.ok) throw new Error(`NBA player index responded ${res.status}`)
  const json = await res.json()
  const set = json.resultSets[0]
  const h = Object.fromEntries(set.headers.map((n, i) => [n, i]))
  return set.rowSet.map((r) => ({
    personId: Number(r[h.PERSON_ID]),
    name: `${r[h.PLAYER_FIRST_NAME]} ${r[h.PLAYER_LAST_NAME]}`.trim(),
    from: Number(r[h.FROM_YEAR]),
    to: Number(r[h.TO_YEAR]),
  }))
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const existing = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { ids: {} }
  let index
  try {
    index = await fetchIndex()
  } catch (err) {
    console.error(`Could not load the NBA player index: ${err.message}. Keeping ${Object.keys(existing.ids).length} existing IDs.`)
    process.exit(1)
  }
  if (index.length < 4000) {
    console.error(`NBA player index looks incomplete (${index.length} players). Not updating.`)
    process.exit(1)
  }
  const { ids, report } = matchIds(wantedPlayers(), index, existing.ids)
  console.log(`Matched ${report.matched} new, kept ${report.kept}; ambiguous ${report.ambiguous.length}, not found ${report.missing.length}`)
  if (report.ambiguous.length) console.log('Ambiguous (left as initials):', report.ambiguous.join(', '))
  if (dryRun) process.exit(0)
  const sorted = Object.fromEntries(Object.entries(ids).sort(([a], [b]) => a.localeCompare(b)))
  if (JSON.stringify(sorted) === JSON.stringify(existing.ids)) {
    console.log('No new IDs.')
    process.exit(0)
  }
  writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), source: 'NBA.com player index (stats.nba.com/stats/playerindex), matched by name and career years', ids: sorted }, null, 1) + '\n')
  console.log(`Wrote ${Object.keys(sorted).length} IDs`)
}
