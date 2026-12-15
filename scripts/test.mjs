#!/usr/bin/env node
// Data and calculation tests. No dependencies:
//   node --import ./scripts/lib/register.mjs scripts/test.mjs      (or: pnpm test)

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
let passed = 0
const failed = []
function test(name, fn) {
  try {
    fn()
    passed++
  } catch (err) {
    failed.push(`${name}: ${err.message}`)
  }
}
function eq(actual, expected, msg = '') {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${msg} expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
}
function ok(cond, msg) {
  if (!cond) throw new Error(msg)
}

const core = await import('@/lib/shooting/core')
const history = await import('@/lib/shooting/history')
const ranking = await import('@/lib/shooting/ranking')
const data = await import('@/lib/shooting/data')
const media = await import('@/lib/media')
const cap = await import('@/lib/salary-cap')
const { championSeasons } = await import('@/lib/champions')
const { seasonResult } = await import('@/lib/season-results')
const { FRANCHISES } = await import('@/lib/franchises')
const sources = await import('./lib/sources.mjs')
const ids = await import('./update-player-ids.mjs')

// ——— Shooting data integrity ———
const rows = history.historySeasons()
test('every history row reconciles: PTS = 2×FG + 3P + FT', () => {
  const bad = rows.filter((r) => r.pts !== 2 * r.fg + r.tp + r.ft).map((r) => `${r.name} ${r.season}`)
  eq(bad, [], 'rows that do not reconcile:')
})
test('every history row: makes ≤ attempts, threes ≤ field goals', () => {
  const bad = rows.filter((r) => r.fg > r.fga || r.tp > r.tpa || r.ft > r.fta || r.tp > r.fg || r.tpa > r.fga).map((r) => `${r.name} ${r.season}`)
  eq(bad, [])
})
test('no duplicate player-seasons', () => {
  const keys = rows.map((r) => `${r.playerId}|${r.season}`)
  eq(keys.length, new Set(keys).size)
})

// ——— 50–40–90 membership ———
test('all 14 official seasons meet 50/40/90 on published figures', () => {
  eq(history.OFFICIAL_MEMBER_SEASONS.length, 14)
  for (const m of history.OFFICIAL_MEMBER_SEASONS) {
    const r = rows.find((x) => x.playerId === m.id && x.season === m.season)
    ok(r, `missing row ${m.id} ${m.season}`)
    ok(core.meetsAll(r), `${m.id} ${m.season} does not meet all three`)
  }
})
test('no other season meets 50/40/90 while meeting today’s minimums', () => {
  const ds = data.buildDataset()
  const extra = ds.history.filter((r) => r.member && r.qualified && !data.isOfficialMember(r)).map((r) => `${r.name} ${r.season}`)
  eq(extra, [])
})
test('nine distinct members; Bird, Nash, Durant are the only repeat members', () => {
  const ds = data.buildDataset()
  const counts = {}
  for (const r of ds.members) counts[r.name] = (counts[r.name] ?? 0) + 1
  eq(Object.keys(counts).length, 9)
  eq(Object.entries(counts).filter(([, n]) => n > 1).map(([n]) => n).sort(), ['Kevin Durant', 'Larry Bird', 'Steve Nash'])
})
test('Nash 2006–07 was exactly one free throw short (.899)', () => {
  const r = rows.find((x) => x.playerId === 'nashst01' && x.season === '2006–07')
  eq(core.fmtPct(core.pctOf(r, 'ft')), '.899')
  eq(core.makesShort(r, 'ft'), 1)
  eq(core.meets(r, 'fg') && core.meets(r, 'tp'), true)
})
test('three-decimal rounding: .4996 counts as .500, .4994 does not', () => {
  const base = { g: 1, tp: 40, tpa: 100, ft: 90, fta: 100, pts: 0 }
  ok(core.meets({ ...base, fg: 4996, fga: 10000 }, 'fg'), '.4996 should count')
  ok(!core.meets({ ...base, fg: 4994, fga: 10000 }, 'fg'), '.4994 should not count')
  eq(core.makesShort({ ...base, fg: 4994, fga: 10000 }, 'fg'), 1) // .4995 publishes as .500
})
test('makesShort is minimal for every near-miss row', () => {
  for (const r of rows) {
    for (const k of core.KINDS) {
      const n = core.makesShort(r, k)
      if (n === null || n === 0) continue
      const [m, a] = core.makesAttempts(r, k)
      ok(core.round3((m + n) / a) >= core.THRESHOLDS[k], `${r.name} ${r.season} ${k}: ${n} not enough`)
      ok(core.round3((m + n - 1) / a) < core.THRESHOLDS[k], `${r.name} ${r.season} ${k}: ${n} not minimal`)
    }
  }
})
test('qualification minimums prorate for short seasons', () => {
  eq(core.minimumsFor('2011–12').fg, 242)
  eq(core.minimumsFor('1998–99').tp, 50)
  eq(core.minimumsFor('2015–16').ft, 125)
})
test('Calderón 2007–08 hit the percentages but missed today’s 3P and FT minimums', () => {
  const ds = data.buildDataset()
  const r = ds.unqualifiedPercentages.find((x) => x.playerId === 'caldejo01' && x.season === '2007–08')
  ok(r, 'not listed')
  eq(core.qualification(r).filter((q) => !q.qualified).map((q) => q.kind), ['tp', 'ft'])
})

// ——— Temporary ranking formula ———
test('formula is flagged temporary and not from the reference video', () => {
  eq(ranking.RANKING_FORMULA.isTemporary, true)
  eq(ranking.RANKING_FORMULA.fromReferenceVideo, false)
})
test('proximity: members 100; Nash 2006–07 99', () => {
  const ds = data.buildDataset()
  ok(ds.members.every((r) => r.proximity === 100), 'member below 100')
  eq(ds.nearMisses[0].name + ' ' + ds.nearMisses[0].season, 'Steve Nash 2006–07')
  eq(ds.nearMisses[0].proximity, 99)
})
test('composite: Curry 2015–16 = 14.12', () => {
  const r = rows.find((x) => x.playerId === 'curryst01' && x.season === '2015–16')
  eq(ranking.composite(r), 14.12)
})
test('near misses are sorted closest first and exclude members', () => {
  const ds = data.buildDataset()
  for (let i = 1; i < ds.nearMisses.length; i++) ok(ds.nearMisses[i - 1].proximity >= ds.nearMisses[i].proximity, 'not sorted')
  ok(ds.nearMisses.every((r) => !r.member && r.qualified), 'member or unqualified row in near misses')
})
test('active members: Curry, Durant and Irving (Brogdon retired 2025)', () => {
  const ds = data.buildDataset()
  eq([...new Set(ds.activeMembers.map((r) => r.name))].sort(), ['Kevin Durant', 'Kyrie Irving', 'Stephen Curry'])
})

// ——— Current-season file ———
const current = JSON.parse(readFileSync(resolve(ROOT, 'data/current-season.json'), 'utf8'))
test('current-season file is well formed', () => {
  ok(/^\d{4}–\d{2}$/.test(current.season), `bad season ${current.season}`)
  ok(!Number.isNaN(Date.parse(current.updatedAt)), 'bad updatedAt')
  ok(['seed', 'full'].includes(current.coverage), 'bad coverage')
  ok(current.source?.url?.startsWith('https://'), 'missing source')
  for (const r of current.players) {
    for (const k of ['g', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta']) ok(Number.isInteger(r[k]) && r[k] >= 0, `${r.name} ${k}`)
    ok(r.fg <= r.fga && r.tp <= r.tpa && r.ft <= r.fta && r.tp <= r.fg, `${r.name} makes exceed attempts`)
    if (r.pts !== null) eq(r.pts, 2 * r.fg + r.tp + r.ft, `${r.name} points`)
  }
  if (current.coverage === 'full') sources.validateRows(current.players)
})
test('in-season qualification prorates by games played so far', () => {
  const ds = data.buildDataset()
  const kawhi = ds.current.find((r) => r.playerId === 'leonaka01')
  if (kawhi && kawhi.g <= 3 && kawhi.seasonGamesSoFar >= 15) ok(!kawhi.qualified, 'a 2-game player should not be on pace')
})

// ——— Media ———
test('team codes map to NBA franchises', () => {
  eq(media.franchiseAbbr('BRK/PHO'), 'PHX')
  eq(media.franchiseAbbr('SEA'), 'OKC')
  eq(media.franchiseAbbr('2TM'), null)
  eq(Object.keys(media.NBA_TEAM_IDS).length, 30)
  eq(new Set(Object.values(media.NBA_TEAM_IDS)).size, 30)
  ok(media.teamLogoUrl('NYK').endsWith('/1610612752/primary/L/logo.svg'), 'Knicks logo URL')
})
test('every champion abbreviation has a logo', () => {
  const missing = championSeasons.filter((s) => !media.teamLogoUrl(s.abbr)).map((s) => s.abbr)
  eq(missing, [])
})
test('player ID map holds integers only', () => {
  const file = JSON.parse(readFileSync(resolve(ROOT, 'data/nba-player-ids.json'), 'utf8'))
  ok(Object.values(file.ids).every((v) => Number.isInteger(v) && v > 0), 'non-integer id')
})
test('initials fallback', () => {
  eq(media.initials('Shai Gilgeous-Alexander'), 'SG')
  eq(media.initials('Gary Payton II'), 'GP')
})

// ——— Salary cap ———
test('salary cap known for every championship season', () => {
  eq(championSeasons.filter((s) => cap.capFor(s.season) === null).map((s) => s.season), [])
})
test('cap maths', () => {
  eq(cap.capShare(24_363_000, '1996–97'), 1)
  eq(cap.toCurrentCapDollars(24_363_000, '1996–97'), cap.CURRENT_CAP)
  eq(cap.capShare(null, '1996–97'), null)
  eq(cap.seasonForEndYear(2016), '2015–16')
})

// ——— Existing championship data (regression) ———
test('30 championship seasons, each with results', () => {
  eq(championSeasons.length, 30)
  eq(championSeasons.filter((s) => !seasonResult(s.season)).map((s) => s.season), [])
})
test('30 franchises', () => eq(FRANCHISES.length, 30))
test('no zero, negative or non-integer salaries (missing = null, never 0)', () => {
  const bad = championSeasons.flatMap((s) => s.players.filter((p) => p.salary !== null && (!Number.isInteger(p.salary) || p.salary <= 0)).map((p) => `${s.season} ${p.name}`))
  eq(bad, [])
})

// ——— Update-script parsers ———
const fixture = (stat) => `<html><body><!--<table id="totals_stats"><tbody>
<tr><th data-stat="ranker">1</th><td data-stat="${stat.name}" data-append-csv="curryst01"><a href="/players/c/curryst01.html">Stephen Curry</a></td><td data-stat="${stat.team}">GSW</td><td data-stat="${stat.g}">13</td><td data-stat="fg">110</td><td data-stat="fga">212</td><td data-stat="fg3">61</td><td data-stat="fg3a">127</td><td data-stat="ft">91</td><td data-stat="fta">93</td><td data-stat="pts">372</td></tr>
<tr class="thead"><th data-stat="ranker">Rk</th></tr>
<tr><th data-stat="ranker">2</th><td data-stat="${stat.name}" data-append-csv="doejo01"><a>Jo&#39;el Doe*</a></td><td data-stat="${stat.team}">2TM</td><td data-stat="${stat.g}">20</td><td data-stat="fg">50</td><td data-stat="fga">100</td><td data-stat="fg3">10</td><td data-stat="fg3a">30</td><td data-stat="ft">20</td><td data-stat="fta">25</td><td data-stat="pts">130</td></tr>
<tr><th data-stat="ranker">2</th><td data-stat="${stat.name}" data-append-csv="doejo01"><a>Jo&#39;el Doe*</a></td><td data-stat="${stat.team}">NYK</td><td data-stat="${stat.g}">10</td><td data-stat="fg">25</td><td data-stat="fga">50</td><td data-stat="fg3">5</td><td data-stat="fg3a">15</td><td data-stat="ft">10</td><td data-stat="fta">12</td><td data-stat="pts">65</td></tr>
<tr><th data-stat="ranker"></th><td data-stat="${stat.name}">League Average</td><td data-stat="${stat.g}"></td></tr>
</tbody></table>--></body></html>`
test('Basketball-Reference parser: 2025+ layout, comments, multi-team rows, entities', () => {
  const out = sources.parseBrefTotals(fixture({ name: 'name_display', team: 'team_name_abbr', g: 'games' }))
  eq(out.length, 2)
  eq(out[0], { playerId: 'curryst01', name: 'Stephen Curry', team: 'GSW', g: 13, fg: 110, fga: 212, tp: 61, tpa: 127, ft: 91, fta: 93, pts: 372 })
  eq([out[1].name, out[1].team, out[1].g], ["Jo'el Doe", '2TM', 20])
})
test('Basketball-Reference parser: older layout', () => {
  const out = sources.parseBrefTotals(fixture({ name: 'player', team: 'team_id', g: 'g' }))
  eq(out.map((r) => r.playerId), ['curryst01', 'doejo01'])
})
test('NBA stats parser maps IDs and keeps unknown players', () => {
  const json = { resultSets: [{ headers: ['PLAYER_ID', 'PLAYER_NAME', 'TEAM_ABBREVIATION', 'GP', 'FGM', 'FGA', 'FG3M', 'FG3A', 'FTM', 'FTA', 'PTS'], rowSet: [[201939, 'Stephen Curry', 'GSW', 13, 110, 212, 61, 127, 91, 93, 372], [99, 'New Guy', 'NYK', 1, 0, 1, 0, 0, 0, 0, 0]] }] }
  const out = sources.parseNbaStats(json, { 201939: 'curryst01' })
  eq(out.map((r) => r.playerId), ['curryst01', 'nba-99'])
})
test('validation rejects bad data', () => {
  const good = Array.from({ length: 200 }, (_, i) => ({ playerId: `p${i}`, name: `P${i}`, g: 10, fg: 50, fga: 100, tp: 10, tpa: 30, ft: 20, fta: 25, pts: 130 }))
  ok(sources.validateRows(good), 'good rows rejected')
  let threw = false
  try { sources.validateRows([...good.slice(1), { ...good[0], fg: 120 }]) } catch { threw = true }
  ok(threw, 'makes > attempts accepted')
  threw = false
  try { sources.validateRows(good.slice(0, 100)) } catch { threw = true }
  ok(threw, 'short table accepted')
  threw = false
  try { sources.validateRows(good.slice(0, 160), { previousCount: 400 }) } catch { threw = true }
  ok(threw, 'collapsed table accepted')
})
test('season labels roll over in August', () => {
  eq(sources.seasonEndYear(new Date('2026-12-14T00:00:00Z')), 2027)
  eq(sources.seasonEndYear(new Date('2027-06-01T00:00:00Z')), 2027)
  eq(sources.seasonEndYear(new Date('2027-08-15T00:00:00Z')), 2028)
  eq(sources.seasonLabel(2027), '2026–27')
})
test('player-ID matcher skips ambiguous names and never overwrites', () => {
  const wanted = [
    { id: 'curryst01', name: 'Stephen Curry', years: new Set([2016]) },
    { id: 'hendege02', name: 'Gerald Henderson', years: new Set([2012]) },
    { id: 'kept01', name: 'Kept Guy', years: new Set([2000]) },
  ]
  const index = [
    { personId: 201939, name: 'Stephen Curry', from: 2009, to: 2026 },
    { personId: 1, name: 'Gerald Henderson', from: 1979, to: 1991 },
    { personId: 2, name: 'Gerald Henderson', from: 2009, to: 2016 },
    { personId: 3, name: 'Kept Guy', from: 1999, to: 2001 },
  ]
  const { ids: out, report } = ids.matchIds(wanted, index, { kept01: 777 })
  eq(out, { kept01: 777, curryst01: 201939, hendege02: 2 })
  eq(report.kept, 1)
})

console.log(`${passed} passed, ${failed.length} failed`)
if (failed.length) {
  for (const f of failed) console.log(`✗ ${f}`)
  process.exit(1)
}
