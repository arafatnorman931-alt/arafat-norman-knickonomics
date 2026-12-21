#!/usr/bin/env node
// Rebuilds data/league/rank-history.json from the daily snapshots already in git history.
// Days before the newest one stored shooting totals only, so only those rankings are created.
// Run with: node --import ./scripts/lib/register.mjs scripts/backfill-history.mjs
// Needs full history: git fetch --unshallow (or a deep enough fetch) first.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { addDay, formatHistory, rankingDay } from '../lib/league/history.mjs'
import { mergeLeague } from '../lib/league/merge.mjs'
const root = fileURLToPath(new URL('..', import.meta.url))
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 })
const league = JSON.parse(readFileSync(root + 'data/league/current.json', 'utf8'))
let history = null
for (const c of git('log', '--reverse', '--format=%h', '--', 'data/current-season.json').trim().split('\n')) {
  const d = JSON.parse(git('show', `${c}:data/current-season.json`))
  if (d.season !== league.season || d.coverage !== 'full') continue
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(d.updatedAt))
  const merged = mergeLeague(league, d)
  const same = date === league.box.asOf && merged.length === league.box.rows.length
  const rows = same ? merged : d.players.map((t) => ({ id: t.playerId, name: t.name, g: t.g, pts: t.pts / t.g, tp: t.tp / t.g, fgT: t.fg, fgaT: t.fga, tpT: t.tp, tpaT: t.tpa, ftT: t.ft, ftaT: t.fta, ptsT: t.pts }))
  history = addDay(history, d.season, rankingDay(date, d.season, rows, same))
}
writeFileSync(root + 'data/league/rank-history.json', formatHistory(history))
console.log(history.days.map((d) => `${d.date}: ${Object.keys(d.cats).length} rankings`).join('\n'))
