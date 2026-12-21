#!/usr/bin/env node
// Imports box scores season by season from BALLDONTLIE (ALL-STAR plan or higher) and stores one row
// per player, team and phase in data/careers/seasons/<end year>.json. Resumable: finished seasons are
// skipped. Starts with the last 30 seasons, then goes further back while an eligible player was active.
//   node --import ./scripts/lib/register.mjs scripts/import-careers.mjs [--minutes 300]
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { allows, countsForSeason, feedConfig, pagedClient, parseGame, parseStat } from '../lib/feeds/balldontlie.mjs'
import { eligible, needsEarlier, seasonRows, windowSeasons } from '../lib/careers/careers.mjs'
import { seasonEndYear } from './lib/sources.mjs'

/** One season: every finished game must be present, and points must add up in at least 98% of them. */
export async function importSeason(api, end) {
  const games = new Map()
  for (const season_type of ['regular', 'ist', 'playin', 'playoffs']) {
    for (const raw of await api.all('games', { 'seasons[]': end - 1, season_type })) {
      const g = parseGame(raw)
      // Play-in games are official but belong to neither the regular season nor the playoffs.
      if (g.state === 'final' && season_type !== 'playin' && (g.postseason || season_type === 'playoffs' || countsForSeason(g))) games.set(g.id, { ...g, phase: g.postseason || season_type === 'playoffs' ? 'playoffs' : 'regular' })
    }
  }
  if (!games.size) throw new Error('no games returned')
  const lines = []
  const points = new Map()
  for (const raw of await api.all('stats', { 'seasons[]': end - 1 }, 1000)) {
    const s = parseStat(raw)
    const g = games.get(s.game)
    if (!g || s.playerId === null) continue
    lines.push({ ...s, phase: g.phase })
    points.set(`${s.game}|${s.team}`, (points.get(`${s.game}|${s.team}`) ?? 0) + (s.pts ?? 0))
  }
  const off = [...games.values()].filter((g) => points.get(`${g.id}|${g.home.tricode}`) !== g.home.score || points.get(`${g.id}|${g.away.tricode}`) !== g.away.score)
  if (off.length > games.size * 0.02) throw new Error(`${off.length} of ${games.size} games have box scores that do not match the final score`)
  const rows = seasonRows(lines, end)
  return { rows, report: { games: games.size, mismatched: off.map((g) => g.id), players: new Set(rows.map((r) => r.playerId)).size } }
}

async function main() {
  const cfg = feedConfig()
  if (!cfg.configured || !allows(cfg.tier, 'all-star')) { console.log('Career import needs BALLDONTLIE_API_KEY and the ALL-STAR plan. Nothing requested.'); return }
  const path = (p) => fileURLToPath(new URL('../data/careers/' + p, import.meta.url))
  const budget = Number(process.argv[process.argv.indexOf('--minutes') + 1]) || 300
  const stop = Date.now() + budget * 60_000
  const manifest = JSON.parse(readFileSync(path('manifest.json'), 'utf8'))
  const api = pagedClient(cfg)
  const current = seasonEndYear()
  const file = (end) => path(`seasons/${end}.json`)
  const load = (end) => JSON.parse(readFileSync(file(end), 'utf8'))
  const run = async (end) => {
    // The current season comes from the live job, so it is refreshed on every import instead of skipped.
    if (end !== current && manifest.seasons[end] && existsSync(file(end))) return true
    if (Date.now() > stop) return false
    const { rows, report } = await importSeason(api, end)
    writeFileSync(file(end), '[\n' + rows.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n')
    manifest.seasons[end] = { ...report, importedAt: new Date().toISOString() }
    writeFileSync(path('manifest.json'), JSON.stringify(manifest, null, 1) + '\n')
    console.log(`✓ ${end}: ${report.players} players, ${report.games} games, ${report.mismatched.length} mismatched`)
    return true
  }
  manifest.complete = false
  let done = true
  for (const end of windowSeasons(current)) if (!(await run(end))) { done = false; break }
  if (done) {
    const ids = eligible(windowSeasons(current).flatMap(load), current)
    for (let end = current - 30; end >= 1947; end--) {
      if (!(await run(end))) { done = false; break }
      if (!needsEarlier(load(end), ids, end)) break
    }
  }
  manifest.complete = done
  writeFileSync(path('manifest.json'), JSON.stringify(manifest, null, 1) + '\n')
  console.log(done ? 'Career import complete.' : 'Time budget reached; run again to continue.')
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
