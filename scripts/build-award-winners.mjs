#!/usr/bin/env node
// Turns data/awards/nba-history.txt into data/awards/winners.json and checks every name.
//   node --import ./scripts/lib/register.mjs scripts/build-award-winners.mjs [--check]
// Each winner must match exactly one player who was active that season (from the archive through
// 2009–10, from the player list after that). An unmatched or ambiguous name stops the build.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('..', import.meta.url))
const h = await import('../lib/history/store.ts')
const { fold } = await import('../lib/players/search.mjs')

const BASE = 'https://www.nba.com/news/'
export const PAGES = {
  mvp: 'history-mvp-award-winners', dpoy: 'history-defensive-player-of-the-year-winners', roy: 'history-rookie-of-the-year-winners',
  smoy: 'history-sixth-man-of-the-year-winners', mip: 'history-most-improved-award-winners', clutch: 'clutch-player-of-the-year-award-winners',
  coy: 'history-coach-of-the-year-winners', fmvp: 'history-finals-mvp-winners', eoy: 'history-executive-of-the-year-winners', 'cup-mvp': 'https://en.wikipedia.org/wiki/NBA_Cup', 'all-nba': 'history-all-nba-teams',
  'all-defensive': 'history-all-defensive-team', 'all-rookie': 'history-all-rookie-teams',
}
// Names the source prints differently from the player list, or that two players share. Checked by hand.
const IDS = {
  'Bones McKinney': 77546, 'Chick Halbert': 76918, 'John Logan': 77403, 'Fred Scolari': 78094, 'Frankie Brian': 76250, 'Tiny Archibald': 76054,
  'World B. Free': 76753, 'Fat Lever': 77376, 'Jimmy Butler': 202710, 'Tom Sanders': 78060, 'Robert Williams': 1629057, 'Luke Jackson': 77103,
  'Dick Garrett': 76788, 'Freddie Boyd': 76222, 'Dave Greenwood': 76881, 'George Johnson': 77149,
}
// NBA.com prints "Richie Griffin" on the 1959–60 All-NBA Second Team. No such player exists in the
// archive; Richie Guerin of the Knicks played that season and is the player honored.
const FIXES = { 'Richie Griffin': 'Richie Guerin' }

// Verified in the archive's own files (code DAVISDW01, Cleveland 1972–73) but without a player page here.
const NO_PAGE = new Set(['Dwight Davis'])

const key = (s) => fold(s).replace(/[^a-z]/g, '')
const by = new Map()
for (const p of h.INDEX) for (const n of new Set([p.name, h.bioOf(p.id)?.aka].filter(Boolean).map(key))) by.set(n, [...(by.get(n) ?? []), p])
const errors = []
function find(raw, end, award) {
  const name = FIXES[raw] ?? raw
  if (NO_PAGE.has(name)) return { id: '', name }
  const pool = IDS[name] ? [h.playerOf(String(IDS[name]))] : by.get(key(name)) ?? []
  const hit = end <= h.LAST ? pool.filter((p) => h.rowsOf(p.id, 0).some((r) => r.end === end)) : pool
  if (hit.length !== 1) { errors.push(`${award} ${end}: ${name} matched ${hit.length} players`); return null }
  if (end > h.LAST && !hit[0].active) errors.push(`${award} ${end}: ${name} had already retired`)
  return hit[0]
}
const out = {}
let award = '', end = 0
for (const line of readFileSync(root + 'data/awards/nba-history.txt', 'utf8').split('\n')) {
  if (!line || line[0] === '#') continue
  if (line[0] === '=') { const p = line.split(' '); award = p[1]; end = Number(p[2]); out[award] = []; continue }
  const team = line.match(/^(\d{4}) (\d) (.+)$/)
  if (team) {
    for (const n of team[3].split(', ')) { const p = find(n.replace('*', ''), Number(team[1]), award); if (p) out[award].push([Number(team[1]), p.id, p.name, '', Number(team[2]), n.endsWith('*') ? 1 : 0]) }
    continue
  }
  for (const season of line.split(';')) {
    const winners = season.split('+')
    for (const w of winners) {
      const [name, code] = w.split('|')
      const p = award === 'coy' || award === 'eoy' ? { id: '', name } : find(name, end, award)
      if (p) out[award].push([end, p.id, p.name, code, 0, winners.length > 1 ? 1 : 0])
    }
    end++
  }
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1) }
const json = JSON.stringify({
  retrieved: '23 Dec 2026', fields: ['seasonEnd', 'playerId', 'name', 'team', 'teamTier', 'tie'],
  sources: Object.fromEntries(Object.entries(PAGES).map(([k, v]) => [k, v.startsWith('http') ? v : BASE + v])), awards: out,
}).replace(/\],\[/g, '],\n[') + '\n'
const file = root + 'data/awards/winners.json'
if (process.argv.includes('--check')) { if (readFileSync(file, 'utf8') !== json) { console.error('winners.json is out of date'); process.exit(1) } } else writeFileSync(file, json)
console.log(Object.entries(out).map(([k, v]) => `${k} ${v.length}`).join(', '))
