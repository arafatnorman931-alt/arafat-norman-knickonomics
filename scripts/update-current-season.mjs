#!/usr/bin/env node
// Daily current-season update for the 50–40–90 race.
//
//   node scripts/update-current-season.mjs            fetch, validate, write data/current-season.json
//   node scripts/update-current-season.mjs --dry-run  fetch and validate only
//   node scripts/update-current-season.mjs --fixture page.html   parse a saved Basketball-Reference page
//
// Sources are tried in order (STATS_SOURCES env, default "bref,nba"). The first one that passes
// validation is written. If every source fails, the existing file — the last verified
// snapshot — is left untouched and the script exits 1, so the workflow commits nothing.
// When a new season starts, the finished season's last snapshot is archived in data/seasons/.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fetchBref, fetchNba, parseBrefTotals, seasonEndYear, seasonLabel, validateRows } from './lib/sources.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const FILE = resolve(ROOT, 'data/current-season.json')
const IDS = resolve(ROOT, 'data/nba-player-ids.json')
const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const fixture = args.includes('--fixture') ? args[args.indexOf('--fixture') + 1] : null

const endYear = Number(process.env.SEASON_END_YEAR) || seasonEndYear()
const season = seasonLabel(endYear)
const previous = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : null
const previousCount = previous?.season === season && previous.coverage === 'full' ? previous.players.length : 0

const idFile = existsSync(IDS) ? JSON.parse(readFileSync(IDS, 'utf8')) : { ids: {} }
const nbaToBref = Object.fromEntries(Object.entries(idFile.ids).map(([bref, nba]) => [nba, bref]))

async function attempt(name) {
  if (name === 'bref') return fetchBref(endYear)
  if (name === 'nba') return fetchNba(endYear, nbaToBref)
  throw new Error(`Unknown source ${name}`)
}

let result = null
const failures = []
if (fixture) {
  const rows = parseBrefTotals(readFileSync(fixture, 'utf8'))
  result = { rows, source: { label: `Fixture ${fixture}`, url: 'file://' + fixture } }
  validateRows(rows, { previousCount })
} else {
  for (const name of (process.env.STATS_SOURCES || 'bref,nba').split(',').map((s) => s.trim()).filter(Boolean)) {
    try {
      const r = await attempt(name)
      validateRows(r.rows, { previousCount })
      result = r
      console.log(`✓ ${name}: ${r.rows.length} players validated`)
      break
    } catch (err) {
      failures.push(`${name}: ${err.message}`)
      console.warn(`✗ ${name}: ${err.message}`)
    }
  }
}

if (!result) {
  console.error(`No source passed validation. Keeping the last verified snapshot (${previous?.season ?? 'none'}, updated ${previous?.updatedAt ?? 'never'}).`)
  process.exit(1)
}

const players = result.rows
  .map((r) => ({ playerId: r.playerId, name: r.name, team: r.team, g: r.g, fg: r.fg, fga: r.fga, tp: r.tp, tpa: r.tpa, ft: r.ft, fta: r.fta, pts: r.pts, ...Object.fromEntries(['min','gs','ast','trb','stl','blk','tov'].filter(k => r[k] !== undefined).map(k => [k, r[k]])), ...(r.nbaId ? { nbaId: r.nbaId } : {}) }))
  .sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name))

const next = {
  season,
  updatedAt: new Date().toISOString(),
  coverage: 'full',
  coverageNote: `Every player with a ${season} regular-season game, from ${result.source.label}. Updated automatically each morning.`,
  source: result.source,
  players,
}

const sameData = previous && previous.season === season && JSON.stringify(previous.players) === JSON.stringify(players)
if (sameData) {
  console.log('No stat changes since the last snapshot; nothing to write.')
  process.exit(0)
}
if (dryRun) {
  console.log(`Dry run: would write ${players.length} players for ${season}. Top scorer: ${players[0]?.name} (${players[0]?.pts}).`)
  process.exit(0)
}

// Season rollover: keep the finished season's final snapshot.
if (previous && previous.season !== season && previous.coverage === 'full') {
  const dir = resolve(ROOT, 'data/seasons')
  mkdirSync(dir, { recursive: true })
  const archive = resolve(dir, `${previous.season.replace('–', '-')}-final.json`)
  writeFileSync(archive, JSON.stringify(previous, null, 1) + '\n')
  console.log(`Archived ${previous.season} to ${archive}`)
}

writeFileSync(FILE, JSON.stringify(next, null, 1) + '\n')
console.log(`Wrote ${players.length} players to data/current-season.json`)
