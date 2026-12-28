#!/usr/bin/env node
// Data and calculation tests. No dependencies:
//   node --import ./scripts/lib/register.mjs scripts/test.mjs      (or: pnpm test)

import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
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

test('shots needed: a converted three counts once for FG% and 3P% (no double counting)', () => {
  // FG 495/1000 needs 5 conversions; 3P 38/100 needs 2. Two missed threes → makes also add 2 FG.
  const line = { g: 1, fg: 495, fga: 1000, tp: 38, tpa: 100, ft: 90, fta: 100, pts: null }
  eq(core.pastShotsNeeded(line), { threes: 2, twos: 3, freeThrows: 0, total: 5 })
  eq(core.pastShotsNeeded({ ...line, fg: 499, fga: 1000 }), { threes: 2, twos: 0, freeThrows: 0, total: 2 })
})
test('future consecutive makes: threes also raise FG%', () => {
  const line = { g: 1, fg: 45, fga: 100, tp: 30, tpa: 80, ft: 9, fta: 10, pts: null }
  const f = core.futureShotsNeeded(line, 'exact')
  // 3P: (30+n)/(80+n) ≥ .4 → n ≥ 3.33 → 4. FG after 4 threes: 49/104 → need (49+k)/(104+k) ≥ .5 → k = 6.
  eq(f, { threes: 4, twos: 6, freeThrows: 0, total: 10 })
})
test('exact mode is stricter than the published rule', () => {
  const line = { g: 1, fg: 4996, fga: 10000, tp: 40, tpa: 100, ft: 90, fta: 100, pts: null }
  ok(core.meetsAll(line), 'published should pass')
  ok(!core.meetsAllExact(line), 'exact should fail')
  eq(core.pastShotsNeeded(line, 'exact').total, 4)
})
test('Nash 2006–07: one past free throw, or two straight future free throws', () => {
  const r = rows.find((x) => x.playerId === 'nashst01' && x.season === '2006–07')
  eq(core.pastShotsNeeded(r).total, 1)
  eq(core.futureShotsNeeded(r).freeThrows, 2)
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

// ——— Award voting ———
const awardsP = await import('@/lib/awards/percentages')
const awardsA = await import('@/lib/awards/analysis')
test('largest remainder: always sums to exactly 100.00% (10,000 hundredths)', () => {
  for (const v of [[1, 1, 1], [939, 634, 569, 250, 117, 89, 1, 1], [2, 2, 2, 1], [5], [1, 0, 0], [333, 333, 334]]) {
    const h = awardsP.largestRemainder(v)
    eq(h.reduce((a, b) => a + b, 0), 10000, `values ${v}`)
  }
  eq(awardsP.largestRemainder([1, 1, 1]), [3334, 3333, 3333])
})
test('every award vote adds up to the exact point, except four whose published tables are short', () => {
  const short = ['mvp 2012–13', 'roy 2012–13', 'mvp 2011–12', 'roy 2011–12']
  eq(awardsA.allScored().filter((v) => !v.completeness.complete).map((v) => `${v.award} ${v.season}`).sort(), [...short].sort())
  eq(awardsA.allScored().filter((v) => ['mvp', 'roy'].includes(v.award)).length, 60)
  for (const v of awardsA.allScored()) {
    if (short.includes(`${v.award} ${v.season}`)) { ok(v.candidates.every((c) => c.shareHundredths === null), v.season); continue }
    ok(v.completeness.complete, `${v.award} ${v.season}: ${v.completeness.reason}`)
    eq(v.candidates.reduce((s, c) => s + c.shareHundredths, 0), 10000, `${v.award} ${v.season}`)
  }
})
test('incomplete records are never normalised', () => {
  const v = awardsA.scoreVote({ award: 'mvp', season: 'test', pointsMax: 1000, source: { label: '', url: '' }, candidates: [
    { rank: '1', name: 'A', id: 'a', age: 1, team: 'X', first: 60, points: 900, g: 1, pts: 1, trb: 1, ast: 1 },
    { rank: '2', name: 'B', id: 'b', age: 1, team: 'X', first: 40, points: 800, g: 1, pts: 1, trb: 1, ast: 1 },
  ] })
  eq(v.completeness.complete, false)
  ok(v.candidates.every((c) => c.shareHundredths === null), 'incomplete record got percentages')
})
test('2015–16 MVP: Curry unanimous (131 of 131 first-place votes)', () => {
  const v = awardsA.allScored().find((x) => x.award === 'mvp' && x.season === '2015–16')
  eq([v.completeness.voters, v.candidates[0].first, v.candidates[0].shareOfMax], [131, 131, 1])
})
test('community poll shares sum to 100.00% and are null with no votes', () => {
  eq(awardsP.pollShares([0, 0]), [null, null])
  eq(awardsP.pollShares([2, 1]).reduce((a, b) => a + b, 0), 10000)
})

// ——— Live data normalisers ———
const live = await import('@/lib/live/nba')
const bdl = await import('@/lib/feeds/balldontlie.mjs')
const seasonFeed = await import('@/lib/feeds/season.mjs')
const liveJob = await import('./update-live-data.mjs')
const feedGame = (o = {}) => ({ id: 1, date: '2026-12-14', season: 2026, status: 'Final', status_state: 'final', period: 4, time: '', postseason: false, postponed: false, home_team_score: 110, visitor_team_score: 104, datetime: '2026-12-15T00:30:00.000Z', home_q1: 30, home_team: { id: 20, abbreviation: 'NYK', full_name: 'New York Knicks', conference: 'East' }, visitor_team: { id: 2, abbreviation: 'BOS', full_name: 'Boston Celtics', conference: 'East' }, ...o })
test('feed: no key means not configured; unknown tier falls back to free; tiers gate endpoints', () => {
  eq(bdl.feedConfig({}).configured, false)
  eq(bdl.feedConfig({ BALLDONTLIE_API_KEY: 'x', BALLDONTLIE_TIER: 'huge' }).tier, 'free')
  eq([bdl.allows('free', 'all-star'), bdl.allows('all-star', 'all-star'), bdl.allows('goat', 'all-star')], [false, true, true])
})
test('feed: game states, clock, periods and bad records', () => {
  const g = bdl.parseGame(feedGame({ status: '3rd Qtr', status_state: 'in_progress', period: 3, time: '5:32' }))
  eq([g.state, g.clock, g.home.tricode, g.home.periods], ['live', '5:32', 'NYK', [30]])
  eq(bdl.parseGame(feedGame({ status: '7:30 pm ET', status_state: 'scheduled', home_team_score: null })).home.score, null)
  eq(bdl.parseGame(feedGame({ postponed: true, status_state: 'postponed' })).state, 'postponed')
  let threw = false
  try { bdl.parseGame({}) } catch { threw = true }
  ok(threw, 'bad format accepted')
})
test('feed: only the NBA Cup final is excluded from the season', () => {
  const stage = (ist_stage) => bdl.countsForSeason(bdl.parseGame(feedGame({ ist_stage })))
  eq([stage(null), stage('Group Play'), stage('Semifinals'), stage('Quarterfinals'), stage('Championship'), stage('Final')], [true, true, true, true, false, false])
})
test('feed: minutes parse and missing stats stay null', () => {
  eq([bdl.parseMinutes('21:30'), bdl.parseMinutes('30'), bdl.parseMinutes(''), bdl.parseMinutes(null)], [21.5, 30, null, null])
  eq(bdl.parseStat({ player: { id: 1 }, team: {}, game: { id: 2 }, pts: 0 }).pts, 0)
  eq(bdl.parseStat({ player: { id: 1 }, team: {}, game: { id: 2 } }).reb ?? null, null)
})
{
  const calls = [], waits = []
  const pages = [{ data: [1, 2], meta: { next_cursor: 9 } }, { data: [3], meta: {} }]
  const api = bdl.pagedClient({ key: 'secret', tier: 'free' }, { sleep: async (ms) => { waits.push(ms) }, fetchImpl: async (u, o) => { calls.push([u, o.headers.Authorization]); return { ok: true, json: async () => pages[calls.length - 1] } } })
  const got = await api.all('games', { 'dates[]': ['a', 'b'] })
  test('feed: paged client follows the cursor, sends the key only in a header and spaces requests', () => {
    eq(got, [1, 2, 3])
    ok(calls[0][0].includes('dates%5B%5D=a&dates%5B%5D=b') && calls[1][0].includes('cursor=9'), calls[1][0])
    ok(calls.every(([u, k]) => k === 'secret' && !u.includes('secret')), 'key handling')
    ok(waits.length === 1 && waits[0] > 11_000, 'free plan must wait about 12 seconds, waited ' + waits)
  })
}
test('standings: records, splits, streak, order; Cup final ignored; 30 teams', () => {
  const g = (id, date, hs, vs, extra) => bdl.parseGame(feedGame({ id, date, home_team_score: hs, visitor_team_score: vs, ...extra }))
  const t = seasonFeed.standings([g(1, '2026-12-01', 110, 100), g(2, '2026-12-03', 90, 100), g(3, '2026-12-05', 120, 100), g(4, '2026-12-16', 99, 90, { ist_stage: 'Championship' })])
  const ny = t.find((r) => r.team === 'NYK')
  eq(t.length, 30)
  eq([ny.rank, ny.w, ny.l, ny.homeW, ny.homeL, ny.streak, ny.last10, ny.diff], [1, 2, 1, 2, 1, 'W1', '2-1', 20 / 3])
})
test('feed validation: refuses shrinking seasons, ties and records below known player games', () => {
  const games = [bdl.parseGame(feedGame())]
  const bad = (gs, o) => { try { seasonFeed.validateGames(gs, o); return false } catch { return true } }
  eq([bad(games, {}), bad(games, { previousFinals: 2 }), bad([bdl.parseGame(feedGame({ visitor_team_score: 110 }))], {}), bad(games, { playerGames: { NYK: 5 } }), bad(games, { playerGames: { NYK: 5, LAL: 5, BOS: 5, MIA: 5 } })], [false, true, true, false, true])
})
const line = (game, date, o = {}) => ({ playerId: 7, name: 'Test Player', pos: 'G', team: 'NYK', game, date, min: 30, fg: 8, fga: 16, tp: 2, tpa: 6, ft: 2, fta: 2, drb: 8, trb: 10, ast: 10, stl: 1, blk: 0, tov: 3, pts: 20, pm: 4, ...o })
test('season totals: sums, double- and triple-doubles, last-five window', () => {
  const list = [1, 2, 3, 4, 5, 6].map((n) => line(String(n), `2026-12-0${n}`, n === 1 ? { ast: 2, pts: 26, fg: 11 } : {}))
  const [t] = seasonFeed.playerTotals(list)
  eq([t.g, t.pts, t.dd, t.td, t.last5.pts, t.last10], [6, 126, 6, 5, 100, null])
  ok(seasonFeed.validLine(list[1]) && !seasonFeed.validLine({ ...list[1], pts: 21 }) && !seasonFeed.validLine({ ...list[1], ast: null }), 'line validation')
})
test('feed players match by exact name, then team; unknown names never borrow an ID', () => {
  const m = seasonFeed.idMatcher([{ id: 'doncilu01', name: 'Luka Dončić', team: 'LAL' }, { id: 'a1', name: 'Jalen Williams', team: 'OKC' }, { id: 'a2', name: 'Jalen Williams', team: 'DET' }])
  eq([m({ name: 'Luka Doncic', team: 'LAL', playerId: 1 }), m({ name: 'Jalen Williams', team: 'DET', playerId: 2 }), m({ name: 'Jalen Williams', team: 'NYK', playerId: 3 }), m({ name: 'New Guy', playerId: 4 })], ['doncilu01', 'a2', 'bdl-3', 'bdl-4'])
})

// ——— Shared league store ———
const store = await import('@/lib/league/store')
const cats = await import('@/lib/league/categories.mjs')
const pmodel = await import('@/lib/league/player-model.mjs')
const sync = await import('./sync-model-data.mjs')
const variants = await import('@/lib/shooting/variants')
const registry = await import('@/lib/feeds/registry')
const leagueFile = JSON.parse(readFileSync(resolve(ROOT, 'data/league/current.json'), 'utf8'))
const totalsFile = JSON.parse(readFileSync(resolve(ROOT, 'data/current-season.json'), 'utf8'))
test('one dataset: every player is in both current-season files with the same games and points', () => {
  eq(leagueFile.season, totalsFile.season)
  eq(store.LEAGUE_ROWS.length, totalsFile.players.length)
  for (const r of store.LEAGUE_ROWS) ok(Math.abs(r.pts - r.ptsT / r.g) < 0.051, `${r.name}: ${r.pts} per game vs ${r.ptsT}/${r.g}`)
})
test('NBA Model page data is generated from the shared file', () => {
  eq(readFileSync(resolve(ROOT, 'public/nba-model/data.js'), 'utf8') === sync.modelData(leagueFile), true)
  ok(!readFileSync(resolve(ROOT, 'public/nba-model/index.html'), 'utf8').includes('const BUILTIN='), 'data is embedded in the page again')
})
test('leaderboards: qualified by default, missing stays out, totals only when exact', () => {
  const G = store.LEAGUE_GAMES
  for (const c of cats.CATEGORIES) for (const { row, value } of cats.leaderboard(c, store.LEAGUE_ROWS)) ok(Number.isFinite(value) && cats.isQualified(c, row, G), `${c.key}: ${row.name}`)
  if (totalsFile.players.every((p) => p.trb === undefined)) eq(cats.leaderboard(cats.categoryOf('trb'), store.LEAGUE_ROWS, { mode: 'totals' }).length, 0)
})
const AL = await import('../lib/awards/live.ts'), AC = await import('../lib/awards/cases.ts'), AM = await import('../lib/awards/model.mjs'), AF = await import('../lib/awards/features.mjs')
test('award races: ranked, complete, eligible, and every sentence is finished', () => {
  for (const { id } of AL.RACES) {
    const r = AC.raceOf(id), l = r.list, sum = Object.values(r.weights).reduce((a, b) => a + b, 0)
    ok(l.length >= 10 && l.every((c, i) => c.rank === i + 1 && (!i || l[i - 1].score >= c.score)), id); ok(Math.abs(sum - 1) < 0.01, `${id} weights ${sum}`); eq(new Set(l.map((c) => c.key)).size, l.length)
    for (const c of l) {
      const k = AC.caseOf(id, c), e = AC.eligibility(id, c); if (/undefined|NaN|null|\[object/.test(JSON.stringify([k, e, c.name]))) throw new Error(`${id} ${c.name}: ${JSON.stringify(k)}`)
      ok(c.chance === null || (c.chance >= 0 && c.chance <= 1)); if (AC.formula(id).rule65) ok(c.rule.status !== 'out', `${c.name} cannot reach 65`); if (id === 'smoy') ok(c.stats.gs < c.stats.g / 2, c.name)
      ok(Math.abs(AM.display(AM.scoreOf(c.parts, r.weights)) - c.score) < 0.4, `${id} ${c.name}: the parts do not make the score`)
    }
    if (l[0].chance !== null && !AC.formula(id).picks) ok(l.reduce((a, c) => a + c.chance, 0) <= 1.01, `${id} chances`)
    eq(AL.raceList(id).slice(0, 10).map((x) => x.key), l.slice(0, 10).map((c) => c.key), `${id}: the short list agrees`)
  }
  eq([AC.raceOf('all-nba').list.length, AC.raceOf('all-defensive').list.length, AC.raceOf('all-rookie').list.length], [15, 10, 10]); ok(store.race('roy').every((r) => r.player.rookie)); eq(AC.raceOf('clutch').list[0].chance, null)
})
test('award model: the owner\'s weights, honest seasons, and percentages only where the tests allow them', () => {
  const m = AC.MODEL; eq(m.awards.apoy.weights, { impact: 0.3, production: 0.25, efficiency: 0.2, twoway: 0.15, available: 0.1 }); eq([m.train, m.test], [[2007, 2018], [2019, 2026]]); eq(AM.FORMULAS.mvp.start, { production: 25, impact: 25, team: 20, efficiency: 15, available: 10, sentiment: 5 })
  for (const [id, a] of Object.entries(m.awards)) if (a.chance) { eq(a.results.length, 20, id); ok(Object.values(a.weights).every((w) => w >= 0)); const r = AC.raceOf(id); if (r.chances) ok(a.chance[r.stage].ok, `${id} shows chances that failed their test`) }
  ok(m.awards.mvp.after.train.first + m.awards.mvp.after.test.first >= 13 && m.awards.dpoy.after.test.three >= 5)
})
test('award rules: 65 games, small samples, and doubt', () => {
  const p = (full, near, teamG) => AM.rule65({ full, near, teamG }); eq([p(20, 5, 30).have, p(20, 5, 30).most, p(20, 5, 30).status], [22, 74, 'track']); eq([p(10, 0, 30).status, p(65, 0, 70).status, p(15, 0, 30).status], ['out', 'met', 'risk'])
  const c = AM.chancesOf([3, 1, 0], 2, 0.1); ok(Math.abs(c.reduce((a, b) => a + b, 0) - 1) < 1e-9 && c[0] < 0.95 && c[2] > 0.03); eq(AM.scoreOf({ a: 1 }, { a: 0.5, b: 0.5 }), 1)
  ok(Math.abs(AF.gameScore({ pts: 20, fg: 8, fga: 15, ft: 3, fta: 4, orb: 1, drb: 6, stl: 1, ast: 5, blk: 1, pf: 2, tov: 3 }) - 16.2) < 0.01)
})
const { AWARD_WINNERS, mostWins, seasonOf } = await import('../lib/awards/winners.ts')
test('award winners: every season present, once, and in step with the source file', () => {
  execFileSync(process.execPath, ['--import', './scripts/lib/register.mjs', 'scripts/build-award-winners.mjs', '--check'], { stdio: 'pipe' })
  const first = { mvp: 1956, dpoy: 1983, roy: 1953, smoy: 1983, mip: 1986, clutch: 2023, coy: 1963, fmvp: 1969, 'all-nba': 1947, 'all-defensive': 1969, 'all-rookie': 1963 }
  for (const [a, from] of Object.entries(first)) {
    const ends = [...new Set(AWARD_WINNERS[a].map((w) => w.end))].sort()
    eq(ends, Array.from({ length: 2026 - from + 1 }, (_, i) => from + i), a)
    for (const e of ends) for (const t of [...new Set(AWARD_WINNERS[a].filter((w) => w.end === e).map((w) => w.tier))]) {
      const ws = AWARD_WINNERS[a].filter((w) => w.end === e && w.tier === t)
      eq(new Set(ws.map((w) => w.name)).size, ws.length, `${a} ${e} repeats a name`)
      ok(t ? ws.length >= 5 : ws.length === 1 || ws.every((w) => w.tie), `${a} ${e}: ${ws.length} winners`)
    }
  }
})
test('award winners agree with every loaded ballot and with known career totals', () => {
  for (const v of awardsA.allScored()) eq(AWARD_WINNERS[v.award].filter((w) => seasonOf(w.end) === v.season).map((w) => w.name).sort(), v.candidates.filter((c) => parseInt(c.rank, 10) === 1).map((c) => c.name).sort(), `${v.award} ${v.season}`)
  const lead = (a) => { const t = mostWins(AWARD_WINNERS[a])[0]; return [t.name, t.count] }
  eq([lead('mvp'), lead('fmvp'), lead('all-nba'), lead('all-defensive')], [['Kareem Abdul-Jabbar', 6], ['Michael Jordan', 6], ['LeBron James', 21], ['Tim Duncan', 15]])
})
const { records: payRecords } = await import('../lib/salary-records.ts'), { TWO_WAY } = await import('../lib/salary/two-way.ts'), { ATTENDANCE } = await import('../lib/attendance.ts')
const Rt = await import('../lib/ratings/store.ts'), { VIEWS } = await import('../lib/ratings/views.ts'), HS = await import('../lib/history/store.ts')
test('net rating: published team and player seasons, and offense minus defense everywhere', () => {
  const near = (a, b, d, m) => ok(Math.abs(a - b) <= d, `${m}: ${a} against ${b}`), team = (t, y) => Rt.teamRates(Rt.TEAM_ROWS.find((r) => r.team === t && r.end === y && !r.phase))
  near(team('CHI', 1996).net, 13.4, 0.2, 'Bulls 1996'); near(team('BOS', 2024).net, 11.6, 0.3, 'Celtics 2024'); near(team('GSW', 2016).net, 10.7, 0.5, 'Warriors 2016')
  const one = (id, y) => Rt.rates(Rt.ratingsOf(id).find((r) => r.end === y && !r.phase))
  near(one('201939', 2016).ortg, 124.5, 1, 'Curry offense'); near(one('201939', 2016).drtg, 103.1, 1, 'Curry defense'); near(one('893', 1996).ortg, 124, 1, 'Jordan offense')
  for (const r of Rt.PLAYER_ROWS) { const v = Rt.rates(r); for (const [a, b, c] of [['ortg', 'drtg', 'net'], ['onO', 'onD', 'onNet'], ['offO', 'offD', 'offNet'], ['onNet', 'offNet', 'diff']]) if (v[c] !== null) ok(Number.isFinite(v[c]) && Math.abs(v[a] - v[b] - v[c]) < 1e-9, `${r.id} ${r.end} ${c}`) }
  eq(Rt.rates(Rt.ratingsOf('893').find((r) => r.end === 1996)).diff, null) // no play-by-play then: blank, not zero
})
// A player can debut before the NBA's ID list has him. In the daily job up to five such players may wait for an ID or a
// rating, so that they never hold back everyone else's numbers. A normal test run still names every one of them.
const waiting = (names) => { if (process.env.DAILY && names.length && names.length <= 5) { console.log(`Waiting for an ID or rating: ${names.join(', ')}`); return [] } return names }
test('net rating covers every player and team of the last 30 seasons, one champion a season, and all sections and rankings', () => {
  const rated = new Set(Rt.PLAYER_ROWS.filter((r) => r.end >= Rt.LAST_30).map((r) => r.id)), played = [...new Set([...HS.ROWS, ...HS.LIVE_ROWS].filter((r) => r.end >= Rt.LAST_30 && r.min > 0).map((r) => r.id))]
  eq(waiting(played.filter((id) => !rated.has(id)).map(HS.nameOf)), [])
  for (let y = Rt.LAST_30; y <= Rt.NOW_END; y++) eq(Rt.TEAM_ROWS.filter((t) => t.end === y && !t.phase).length, y < 2005 ? 29 : 30, `teams in ${y}`)
  eq(VIEWS.length, 11); eq(Rt.RANKINGS.length, 20)
  for (const r of Rt.RANKINGS) { const l = Rt.list({ scope: r.scope, phase: r.phase, from: r.phase ? Rt.FIRST_PBP : Rt.LAST_30, to: Rt.NOW_END, team: '', pos: '', min: r.min, find: '', metric: r.metric, asc: r.asc, champions: r.champions }); ok(l.length > 100, r.title); ok(l.every((x, i) => !i || (r.asc ? 1 : -1) * (x.rates[r.metric] - l[i - 1].rates[r.metric]) >= 0), r.title) }
  for (const [y, t] of Rt.CHAMPIONS) ok(Rt.TEAM_ROWS.some((r) => r.end === y && r.team === t && !r.phase), `champion ${t} ${y}`)
})
const Bd = await import('../lib/ratings/board.ts')
test('team net rating board: 30 teams, exact arithmetic, records match the separate standings feed, no invented zeros', () => {
  const teams = Rt.boardTeams(0), all = Bd.board(teams, 'all'), feed = new Map(JSON.parse(readFileSync(resolve(ROOT, 'data/feeds/standings.json'), 'utf8')).rows.map((r) => [r.team, r])); let same = 0
  eq([teams.length, new Set(all.map((r) => r.code)).size, all.map((r) => r.rank)], [30, 30, Array.from({ length: 30 }, (_, i) => i + 1)])
  ok(all.every((r, i) => Math.abs(r.o - r.d - r.net) < 1e-9 && (!i || all[i - 1].net >= r.net)), 'ranked by offense minus defense')
  for (const t of teams) {
    eq([t.home.w + t.away.w, t.home.l + t.away.l, t.home.pts + t.away.pts, t.home.against + t.away.against], [t.all.w, t.all.l, t.all.pts, t.all.against])
    ok(Math.abs(t.home.poss + t.away.poss - t.all.poss) < 0.005 * t.all.poss, `${t.code} possessions`); eq(t.last10.w + t.last10.l, Math.min(10, t.all.w + t.all.l))
    const f = feed.get(t.code); if (!f || f.w !== t.all.w || f.l !== t.all.l) continue // the two feeds update at different hours
    same++; eq([f.homeW, f.homeL, f.roadW, f.roadL, f.last10, f.pf, f.pa], [t.home.w, t.home.l, t.away.w, t.away.l, `${t.last10.w}-${t.last10.l}`, t.all.pts, t.all.against])
  }
  ok(process.env.DAILY || same > 0, 'some records compared')
  for (const k of ['rank', 'team', 'g', 'wl', 'o', 'd', 'net', 'home', 'away', 'last10']) eq(new Set(Bd.sortBoard(all, k, true).map((r) => r.code)).size, 30)
  eq([Bd.sortBoard(all, 'net', true)[0].rank, Bd.sortBoard(all, 'd', true)[0].d], [30, Math.min(...all.map((r) => r.d))])
  const gap = Bd.board([{ ...teams[0], away: null }, teams[1]], 'all'); eq([gap.find((r) => r.code === teams[0].code).away, Bd.signed(null), Bd.sortBoard(gap, 'away', true)[1].away], [null, '—', null]); eq(Bd.board([{ ...teams[0], away: null }], 'away'), [])
  for (const r of all) { const l = Rt.contributions(r.code, 0), sum = l.reduce((t, p) => t + (p.share ?? 0), 0); ok(l.length >= 8 && Math.abs(sum - r.net) < 1.5, `${r.code} contributions ${sum} vs ${r.net}`) }
  ok(!Number.isNaN(Date.parse(Rt.UPDATED)))
})
test('playoff lines belong to someone who was on that team that season', () => {
  const ids = JSON.parse(readFileSync(resolve(ROOT, 'data/careers/archive-ids.json'), 'utf8')); eq(Object.keys(ids.playoffFixes).length > 50, true)
  const jackson = HS.ROWS.find((r) => r.id === '1536' && r.end === 2003 && r.phase === 1); eq([jackson.g, jackson.pts, jackson.team], [24, 307, 'SAS'])
  eq(HS.ROWS.filter((r) => r.id === '78249' && r.end > 1960).length, 0)
})
const { DUMP_ROWS } = await import('../lib/dumps/data.ts')
test('salary dumps: real players on the right teams, sourced, with sensible money', () => {
  eq(new Set(DUMP_ROWS.map((d) => d.slug)).size, DUMP_ROWS.length)
  for (const d of DUMP_ROWS) {
    ok(d.sources.length && d.sources.every((s) => s.url.startsWith('https://')), d.slug); ok(d.share > 0.02 && d.share < 0.45, `${d.slug} ${d.share}`); ok(d.net === null || d.net <= d.salary, d.slug); ok(!d.owed || d.owed >= d.salary, d.slug)
    for (const p of d.players) { eq(HS.nameOf(p.id).normalize('NFD').replace(/[\u0300-\u036f]/g, ''), p.name, d.slug); ok(Rt.PLAYER_ROWS.some((r) => r.id === p.id && r.teams.some((t) => Rt.franchise(t) === Rt.franchise(d.from)) && r.end >= d.end - 1 && r.end <= d.end), `${p.name} was not on ${d.from}`) }
  }
})
test('salary histories: known seasons, one two-way amount, and no invented clubs', () => {
  const at = (n, y) => payRecords.find((r) => r.name === n && r.year === y)
  eq([at('Carmelo Anthony', 2017).salary, at('Vince Carter', 2003).salary, at('Tracy McGrady', 2008).salary, at('Paul George', 2024).salary], [24559380, 10067750, 19014187, 45640084])
  eq([at('Steve Nash', 2005).salary, at('Charles Barkley', 1993).salary], [null, null]) // sources disagree or are silent
  eq([at('Tracy McGrady', 2005).team, at('Vince Carter', 2010).team], ['Houston Rockets', 'Orlando Magic'])
  ok(!payRecords.some((r) => r.team === 'Team not recorded'), 'club')
  ok(TWO_WAY.length > 60 && TWO_WAY.length <= 90, `two-way ${TWO_WAY.length}`)
})
test('attendance: averages match the published 2024–25 table for all 30 teams', () => {
  const att = JSON.parse(readFileSync(resolve(ROOT, 'data/history/attendance.json'), 'utf8')).teams
  for (const [t, r] of Object.entries(ATTENDANCE)) { const [n, total] = att[t]['2025'], avg = total / n; ok(Math.abs(avg - r[4]) / r[4] < 0.03, `${t}: ${avg} against ${r[4]}`) }
})
const con = await import('../lib/contracts.ts')
const pay = await import('../lib/team-payroll.ts')
const att = await import('../lib/attendance.ts')
const { FRANCHISES: clubs } = await import('../lib/franchises.ts')
test('cap history is complete, and each limit sits in order', () => {
  eq(con.CAP_SEASONS.map((s) => s.end), Array.from({ length: 43 }, (_, i) => 2027 - i))
  for (const s of con.CAP_SEASONS) { const line = [s.floor, s.cap, s.tax, s.apron1, s.apron2].filter((x) => x !== null); ok(line.every((x, i) => i === 0 || line[i - 1] < x), s.season) }
})
test('maximum contracts match the published 2026–27 tables', () => {
  const first = con.MAX_TIERS.map((t) => con.maxSalary('2026–27', t.share))
  eq(first, [41240250, 49488300, 57736350])
  eq(first.map((f) => con.sumOf(con.contractYears(f, 5, 0.08))), [239193450, 287032140, 334870830])
  ;[177333075, 212799690, 248266305].forEach((v, i) => ok(Math.abs(con.sumOf(con.contractYears(first[i], 4, 0.05)) - v) <= 2, String(v)))
  eq(con.maxSalary('2016–17', 0.25), null)
})
test('rookie contracts add up; extensions are plausible and sourced', () => {
  eq([con.ROOKIE_SCALE_2025.length, con.FIRST_ROUND_2026.length, new Set(con.FIRST_ROUND_2026).size], [30, 30, 30])
  for (const [n, a, b, c, d, t] of con.ROOKIE_SCALE_2025) eq(a + b + c + d, t, n)
  eq(new Set(con.EXTENSIONS.map((e) => e.name + e.start)).size, con.EXTENSIONS.length)
  for (const e of con.EXTENSIONS) ok(e.years >= 1 && e.years <= 5 && Math.abs(e.total / e.reported - 1) < 0.04 && clubs.some((c) => c.abbr === e.team) && /^https:/.test(e.source.url), e.name)
  // A maximum deal that started when the cap was known must equal the reported total.
  for (const e of con.EXTENSIONS.filter((x) => x.share && x.start === 2026)) ok(Math.abs(e.total - e.reported) <= 3, `${e.name} ${e.total}`)
})
test('maximum deals under way agree with the salary each player is listed at', () => {
  const listed = new Map(store.LEAGUE.salaries.rows.map((r) => [r.name, r.amount]))
  const active = con.EXTENSIONS.filter((e) => e.projected && e.start <= con.NOW.end)
  ok(active.every((e) => e.basis === 'Estimated'), 'a deal under way is still labelled a projection')
  let n = 0
  for (const e of active) { const pay = listed.get(e.name); if (!pay) continue; n++; const due = con.maxSalary(con.seasonEndLabel(e.start), e.share) * (1 + 0.08 * (con.NOW.end - e.start)); ok(Math.abs(pay / due - 1) < 0.01, `${e.name}: listed ${pay}, worked out ${due}`) }
  ok(n >= 12, `only ${n} compared`)
})
test('team payrolls cover 30 teams, count nobody twice, and the tax formula matches every published bill', () => {
  eq(pay.PAYROLLS.map((p) => p.team).sort(), clubs.map((c) => c.abbr).sort())
  for (const p of pay.PAYROLLS) { const ids = [...p.sure, ...p.shared].map((r) => r.id); eq(new Set(ids).size, ids.length, p.team) }
  for (const [t, [over, rep, bill]] of Object.entries(pay.TAX_TRACKER)) ok(Math.abs(pay.taxOn(over, rep) - bill) <= 3, t)
})
test('attendance: 30 teams, and this season’s averages follow from the totals', () => {
  eq(Object.keys(att.ATTENDANCE).sort(), clubs.map((c) => c.abbr).sort())
  for (const [t, [g, total, avg]] of Object.entries(att.ATTENDANCE)) ok(Math.abs(total / g - avg) <= 1, t)
})
const wm = await import('../lib/salary/model.ts')
const sd = await import('../lib/salary/data.ts')
test('ABO ROI follows its stated formula', () => { eq(Math.round(wm.roi(35, 15) * 10) / 10, 133.3); eq(wm.roi(10, 20), -50); eq([90, 89.9, 75, 50, 25, 0].map(wm.tierOf), ['Exceptional value', 'High value', 'High value', 'Moderate value', 'Low value', 'Poor value']) })
test('player values share out exactly the pay of rated players, and every range holds its estimate', () => {
  const r = sd.SALARIES.filter((x) => x.worth), sum = (f) => r.reduce((t, x) => t + f(x), 0)
  eq(r.length, sd.RATED)
  ok(Math.abs(sum((x) => x.worth.value) / sum((x) => x.salary) - 1) < 1e-6, 'values do not add up to pay')
  for (const x of r) ok(x.worth.low <= x.worth.value && x.worth.value <= x.worth.high && x.worth.index >= 0 && x.worth.index <= 100 && Math.abs(x.worth.surplus - (x.worth.value - x.salary)) < 1, x.name)
})
test('no player is listed twice, ranks follow pay, and unrated players get no estimate', () => {
  eq(new Set(sd.SALARIES.map((r) => r.bref)).size, sd.SALARIES.length)
  ok(sd.SALARIES.every((r, i, a) => i === 0 || a[i - 1].salary >= r.salary), 'order')
  ok(sd.SALARIES.some((r) => !r.worth) && sd.SALARIES.every((r) => (r.worth === null) === (r.valueRank === null)), 'unrated')
})
test('a superstar on a maximum contract is not marked down just for being expensive', () => {
  const [a, b] = wm.playerWorth([{ id: 'star', salary: 58, bpm: 10, minutes: 1000, score: 3 }, { id: 'costly', salary: 40, bpm: -2, minutes: 900, score: -1 }, { id: 'mid', salary: 12, bpm: 0, minutes: 900, score: 0.5 }, { id: 'low', salary: 2, bpm: -1.5, minutes: 500, score: -0.5 }], 2)
  ok(a.surplus > 0 && b.surplus < 0 && a.index > b.index, JSON.stringify([a, b]))
})
test('team rows: 30 teams, salary groups never double-count, and values add up to payroll', () => {
  eq(sd.TEAMS.length, 30)
  for (const t of sd.TEAMS) { ok(Math.abs(t.groups.reduce((x, g) => x + g.amount, 0) - t.high) < 1, t.team); const n = t.groups.flatMap((g) => g.players.map((p) => p.name)); eq(new Set(n).size, n.length, t.team) }
  if (sd.TEAMS.every((t) => t.worth)) ok(Math.abs(sd.TEAMS.reduce((x, t) => x + t.worth.value, 0) / sd.TEAMS.reduce((x, t) => x + t.payroll, 0) - 1) < 1e-6, 'team values')
  eq(sd.TITLES.length, 30)
})
const fm = await import('../lib/finessors/model.ts')
const fd = await import('../lib/finessors/data.ts')
const { UNDERPAID } = await import('../lib/finessors/underpaid.ts')
test('Finesse Index weights add to 100, the scale runs 0 to 100, and levels follow their cutoffs', () => {
  eq(Object.values(fm.PARTS).reduce((t, p) => t + p.weight, 0), 100)
  const all = (n) => ({ overpay: n, missed: n, rate: n, decline: n, burden: n })
  eq([fm.finesse(all(0)), fm.finesse(all(1))], [0, 100]); eq([90, 75, 50, 25, 0].map(fm.levelOf), ['Historic', 'Severe', 'Significant', 'Moderate', 'Limited'])
})
test('every researched contract has sources, sane numbers and no division by zero', () => {
  eq(new Set(fd.FINESSORS.map((f) => f.slug)).size, fd.FINESSORS.length)
  for (const f of fd.FINESSORS) {
    ok(f.sources.length && f.events.length && f.why && f.after, f.slug)
    ok(f.cost > 0 && f.cost <= f.total && f.low <= f.value && f.value <= f.high && f.games <= f.possible, f.slug)
    ok(Math.abs(f.rows.reduce((t, r) => t + (r.pay ?? 0), 0) - f.cost) < 1, `${f.slug}: season pay does not add up`)
    ok([f.perGame, f.perMinute, f.perPoint].every((v) => v === null || Number.isFinite(v)), f.slug)
    ok(f.gap > 0, `${f.slug}: returned its full value, so it should not be ranked`)
    ok(f.range[0] <= f.rank && f.rank <= f.range[1], f.slug)
  }
})
test('games for another team after a release never count toward the contract', () => { const n = fd.bySlug('joakim-noah-2016'); eq(n.games, 53); eq(n.zero.seasons, 2) })
test('underpaid seasons really are above pay, one row per player and season', () => { ok(UNDERPAID.length >= 10); ok(UNDERPAID.every((u) => u.value >= 1.5 * u.salary)); eq(new Set(UNDERPAID.map((u) => u.id + u.season)).size, UNDERPAID.length) })
const rm = await import('../lib/roster/model.ts')
const rd = await import('../lib/roster/data.ts')
const RL = { cap: 100e6, tax: 121e6, apron1: 127e6, apron2: 134e6, floor: 90e6 }
const pays = { a: 20e6, b: 10e6, c: 24e6, d: 29e6, e: 26e6, m: 2e6, t: 6e6, f: 14e6 }, payOf = (id) => pays[id]
const gmAt = (payroll, more = {}) => ({ payroll, ids: ['a', 'b'], dead: [], hardCap: null, usedException: false, ...more })
test('trade rules: 125% below the first apron with a hard cap, 100% above it, no combining above the second', () => {
  const v = rm.trade(gmAt(110e6), RL, payOf, ['a'], ['c']); ok(v.ok && v.next.hardCap === RL.apron1 && v.next.payroll === 114e6, JSON.stringify(v))
  ok(!rm.trade(gmAt(110e6), RL, payOf, ['a'], ['d']).ok, 'over 125%')
  ok(rm.trade(gmAt(85e6), RL, payOf, ['b'], ['c']).ok, 'cap room')
  ok(!rm.trade(gmAt(126e6), RL, payOf, ['a'], ['c']).ok, 'first apron')
  ok(!rm.trade(gmAt(140e6), RL, payOf, ['a', 'b'], ['e']).ok, 'second apron'); ok(rm.trade(gmAt(130e6), RL, payOf, ['a', 'b'], ['e']).ok, 'combining below it')
  ok(!rm.trade(gmAt(110e6, { hardCap: 113e6 }), RL, payOf, ['a'], ['c']).ok, 'hard cap')
})
test('signing rules follow cap room, exceptions, aprons and the 15-player limit', () => {
  eq(rm.sign(gmAt(70e6), RL, payOf, 'c').way, 'room'); eq(rm.sign(gmAt(105e6), RL, payOf, 'f').way, 'full'); eq(rm.sign(gmAt(127.5e6), RL, payOf, 't').way, 'taxpayer'); eq(rm.sign(gmAt(140e6), RL, payOf, 'm').way, 'minimum')
  ok(!rm.sign(gmAt(140e6), RL, payOf, 't').ok); ok(!rm.sign(gmAt(105e6), RL, payOf, 'c').ok); ok(!rm.sign(gmAt(105e6, { usedException: true }), RL, payOf, 't').ok)
  ok(!rm.sign(gmAt(70e6, { ids: Array(15).fill('x') }), RL, payOf, 'm').ok)
})
test('waived pay stays on the books and saved moves replay to the same team', () => {
  const g = rm.waive(gmAt(110e6), 'a'); eq([g.payroll, g.ids, g.dead], [110e6, ['b'], ['a']])
  const r = rm.replay(gmAt(110e6), [{ kind: 'trade', out: ['a'], in: ['c'] }, { kind: 'waive', id: 'zzz' }], RL, payOf); eq(r.done.length, 1); eq(r.gm.ids, ['b', 'c'])
})
test('win projections: minutes add to 240, stay under 38, track the 30 real teams', () => {
  eq(rd.REAL.length, 30)
  const byId = new Map(rd.POOL.map((p) => [p.id, p])), errs = []
  for (const t of rd.REAL) { const p = rm.project(t.ids.map((id) => byId.get(id))); ok(Math.abs(p.mins.reduce((a, b) => a + b, 0) + p.filled - 240) < 0.01 && Math.max(...p.mins) <= 38.0001, t.team); if (t.w + t.l > 5) errs.push(p.net - t.diff) }
  if (errs.length === 30) ok(Math.sqrt(errs.reduce((a, e) => a + e * e, 0) / 30) < 4, 'projection has drifted from real results')
  const all = [...rd.POOL].filter((p) => p.bpm !== null && p.games > 10).sort((a, b) => b.bpm - a.bpm); ok(rm.project(all.slice(0, 10)).wins > rm.project(all.slice(-10)).wins + 30)
})
const wo = await import('../lib/worth/model.ts')
const wd = await import('../lib/worth/data.ts')
test('fair salary is the average of three readings and stays inside its range', () => {
  const f = wo.fair({ impact: 10, healthy: 16, place: 20, comp: 30 }, false); eq([f.value, f.low, f.high], [20, 10, 30]); eq(wo.fair({ impact: 10, healthy: 16, place: 20, comp: 30 }, true).value, 22)
  eq(wd.VALUED.length, sd.RATED)
  for (const p of wd.VALUED) { ok(p.healthy >= p.impact - 1, p.name); eq(p.comps.length, 5, p.name); ok(p.comps.every((c) => c.id !== p.id && c.age >= 25) && p.comps.some((c) => c.salary === p.comp), p.name) }
})
test('contract offers respect the maximum, the minimum and age', () => {
  const o = wo.offer(80e6, 24, 3, 100e6, 0.25, 1e6); ok(o.capped && o.yearly.every((n) => n === 25e6)); ok(wo.offer(0.5e6, 30, 2, 100e6, 0.3, 1e6).yearly.every((n) => n === 1e6))
  const old = wo.offer(20e6, 34, 3, 100e6, 0.35, 1e6), young = wo.offer(20e6, 21, 3, 100e6, 0.35, 1e6); ok(old.total < 60e6 && young.total > 60e6)
})
const { ask, bestSet, safeContext } = await import('../lib/ask/answer.ts')
const { QUESTIONS } = await import('./ask-questions.mjs')
const { rowsOf: archiveOf } = await import('../lib/history/store.ts')
test(`Ask ABO: ${QUESTIONS.length} questions reach the right topic and say what they must`, () => {
  let prev = null; const bad = []
  for (const [q, topic, must, follow] of QUESTIONS) {
    const a = ask(q, follow ? prev : null), got = a.context?.plan.topic ?? '-', all = JSON.stringify([a.title, a.text, a.blocks, a.read]); prev = a.context
    // The numbers change every day, so the daily job checks the topic and leaves exact figures to code changes.
    if (!(a.context ? got === topic : topic.startsWith('missing') || ['outside', 'empty'].includes(topic)) || (!process.env.DAILY && !all.includes(must))) bad.push(`${q} -> ${got}: ${a.title}`)
    if (/NaN|undefined|Infinity|\[object/.test(all)) bad.push(`${q}: broken value`)
  }
  eq(bad, [])
})
const lr = await import('../lib/ask/rows.ts')
test('Ask ABO numbers match a separate calculation from the raw rows', () => {
  const cellOf = (q, i, j) => ask(q).blocks.find((b) => b.type === 'table').rows[i].cells[j]
  const sum = (id, k) => archiveOf(id, 0).reduce((t, r) => t + (r[k] ?? 0), 0)
  eq(cellOf('Who scored the most career points?', 0, 2), Math.round(sum('2544', 'pts') + lr.STAT_ROWS.find((r) => r.id === '2544' && r.end === 2027).tot.pts))
  const bw = cellOf('worst free throw shooters with 400 games', 0, 2); ok(Math.abs(bw - sum('1112', 'ft') / sum('1112', 'fta')) < 1e-9, `Ben Wallace ${bw}`)
  const combo = ask('players who averaged 30 points, 10 rebounds and 5 assists').blocks[0].rows, r1 = (n) => Math.round(n * 10) / 10
  for (const r of combo) { const [name, s] = r.cells, end = Number(s.slice(0, 4)) + 1, l = [...archiveOf(r.nba, 0)].find((x) => x.end === end); if (l) ok(r1(l.pts / l.g) >= 30 && r1(l.trb / l.g) >= 10 && r1(l.ast / l.g) >= 5, `${name} ${s}`) }
  const pay = ask('Who are the highest-paid players?').blocks[0].rows; ok(pay.every((r, i) => i === 0 || pay[i - 1].cells[1] >= r.cells[1])); eq(pay[0].cells[1], sd.SALARIES[0].salary)
})
test('Ask ABO never lets a request change the rules: bad context is dropped and hostile text is only text', () => {
  eq(safeContext({ plan: { topic: 'constructor' }, ids: [] }), null); eq(safeContext('x'), null)
  const c = safeContext({ plan: { topic: 'leaders', stat: '__proto__', limit: 1e9, conds: [{ stat: 'toString', op: 'min', value: 1 }], teams: ['<b>'] }, ids: ['../x', '893'] }); eq([c.plan.stat, c.plan.limit, c.plan.conds, c.plan.teams, c.ids], ['pts', 10, [], [], ['893']])
  for (const q of ['<script>alert(1)</script>', "'; DROP TABLE players; --", 'process.env', '('.repeat(290), 'a '.repeat(150)]) ok(ask(q).title)
})
test('best roster search stays inside the budget and beats a simple greedy pick', () => {
  const pool = rd.POOL.filter((m) => m.games >= 10 && m.mpg >= 15), t = bestSet(pool, 60e6, 5, true), worthOf = (l) => l.reduce((x, m) => x + Math.max(0, rm.impact(m) + 2) * Math.min(36, m.mpg), 0)
  eq(t.length, 5); ok(t.reduce((x, m) => x + m.salary, 0) <= 60e6); eq([t.filter((m) => m.pos.includes('G')).length, t.filter((m) => m.pos.includes('C')).length], [2, 1])
  let left = 60e6; const g = [], need = { G: 2, F: 2, C: 1 }; for (const m of [...pool].sort((a, b) => rm.impact(b) - rm.impact(a))) { const k = m.pos.includes('C') ? 'C' : m.pos.includes('G') ? 'G' : 'F'; if (need[k] && m.salary <= left) { g.push(m); need[k]--; left -= m.salary } }
  ok(worthOf(t) >= worthOf(g))
})
test('65-game check', () => eq([pmodel.gamesEligibility(28, 29).status, pmodel.gamesEligibility(14, 29).status, pmodel.gamesEligibility(4, 29).status], ['ok', 'risk', 'out']))
test('ranking history: real dated snapshots in order, and movement needs an earlier day', () => {
  const d = store.HISTORY.map((x) => x.date)
  eq(d, [...new Set(d)].sort())
  eq(d.at(-1), store.LEAGUE.box.asOf)
  eq(store.movement('nothing', 'x', 1), { previous: null, change: null, trend: [] })
  const top = store.HISTORY.at(-1).cats.pts[0][0]
  eq(cats.leaderboard(cats.categoryOf('pts'), store.LEAGUE_ROWS)[0].row.id, top)
})
test('shooting variants: members need nothing, others need at least one make', () => {
  for (const v of variants.VARIANTS) for (const r of variants.variantRace(data.currentSeasons(), v)) eq(r.member, Object.values(r.need).every((n) => n === 0), v.id + r.row.name)
})
test('status: without a fresh automatic refresh nothing claims to be live', () => {
  const now = Date.parse('2030-01-01')
  const rows = registry.categories(now, { checkedAt: '', configured: false, tier: null, scores: { ok: false, games: null, fetchedAt: null, error: 'x' } })
  eq(rows.filter((r) => r.state === 'live' && r.id !== 'community').map((r) => r.id), [])
  eq(new Set(rows.map((r) => r.id)).size, rows.length)
  const up = registry.categories(now, { checkedAt: '', configured: true, tier: 'free', scores: { ok: true, games: 0, fetchedAt: 'x', error: null } })
  eq(['scores', 'boxscores', 'plays'].map((id) => up.find((r) => r.id === id).state), ['live', 'unavailable', 'unavailable'])
})
test('feed import: agreement gate, kept fields, and no player may lose games', () => {
  const one = { ...seasonFeed.playerTotals([line('1', '2026-12-01'), line('2', '2026-12-02')])[0], id: 'wembavi01' }
  eq(seasonFeed.agreement([one], [{ playerId: 'wembavi01', g: 9, pts: 1 }]).share, 0)
  const league = { ...leagueFile, box: { ...leagueFile.box, rows: leagueFile.box.rows.filter((r) => r.id === 'wembavi01') } }
  const current = (g) => ({ season: leagueFile.season, players: [{ playerId: 'wembavi01', name: 'Victor Wembanyama', g, nbaId: 1641705 }] })
  const next = liveJob.rebuildSeason({ totals: [one], league, current: current(2), now: 'n', asOf: '2026-12-02' })
  eq([next.league.box.rows[0].pts, next.league.box.rows[0].team, next.league.box.rows[0].gsGames, next.current.players[0].nbaId, next.current.players[0].trb], [20, 'NYK', league.box.rows[0].gsGames ?? league.box.rows[0].g, 1641705, 20])
  let threw = false
  try { liveJob.rebuildSeason({ totals: [one], league, current: current(27), now: 'n', asOf: 'x' }) } catch { threw = true }
  ok(threw, 'a shrinking season was accepted')
})
// ——— Daily update ———
const daily = await import('./update-season.mjs')
const adv = await import('../lib/league/advanced.mjs')
const boxRow = (o) => ({ game_id: '1', season_type: '2', game_date: '2026-12-01', athlete_id: '1', athlete_display_name: 'A One', athlete_position_abbreviation: 'G', team_abbreviation: 'NY', opponent_team_abbreviation: 'SA', home_away: 'home', team_score: '10', did_not_play: 'false', starter: 'true', minutes: '30', points: '10', rebounds: '0', offensive_rebounds: '0', defensive_rebounds: '0', assists: '0', steals: '0', blocks: '0', turnovers: '0', fouls: '0', field_goals_made: '5', field_goals_attempted: '9', three_point_field_goals_made: '0', three_point_field_goals_attempted: '0', free_throws_made: '0', free_throws_attempted: '0', ...o })
const finalGame = (o = {}) => ({ id: 'g', date: '2026-12-01', state: 'final', postseason: false, stage: null, home: { tricode: 'NYK', score: 10 }, away: { tricode: 'SAS', score: 8 }, ...o })
const pairOf = (o = {}) => [boxRow(o), boxRow({ athlete_id: '2', athlete_display_name: 'B Two', team_abbreviation: 'SA', opponent_team_abbreviation: 'NY', home_away: 'away', team_score: '8', points: '8', field_goals_made: '4', ...o })]
test('daily update: reads quoted text, skips All-Star, play-in and unplayed rows', () => {
  const head = Object.keys(boxRow({})).join(','), line = (o) => Object.values(boxRow(o)).map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')
  const rows = daily.parseCsv([head, line({ athlete_display_name: 'Jones, "Kam"' }), line({ team_abbreviation: 'EAST' }), line({ season_type: '5' }), line({ did_not_play: 'true' }), line({ minutes: '' })].join('\n') + '\n')
  eq(daily.toLines(rows).map((l) => [l.name, l.team, l.opp, l.pts]), [['Jones, "Kam"', 'NYK', 'SAS', 10]])
  let threw = false; try { daily.parseCsv('a,b\n1,2\n') } catch { threw = true } ok(threw, 'a changed source was accepted')
})
test('daily update: the Cup final is left out, and a wrong score or a missing game stops it', () => {
  const lines = daily.toLines(pairOf())
  eq(daily.checkGames(lines, { games: [finalGame()] }).lines.length, 2)
  const cup = daily.checkGames(lines, { games: [finalGame({ stage: 'Championship' })] }); eq([cup.lines.length, cup.left.length], [0, 1])
  const many = Array.from({ length: 4 }, (_, i) => ({ d: `2026-12-0${i + 1}`, i })), ls = many.flatMap(({ d, i }) => daily.toLines(pairOf({ game_id: String(i), game_date: d })))
  const store = (score) => ({ games: many.map(({ d, i }) => finalGame({ id: String(i), date: d, home: { tricode: 'NYK', score } })) })
  eq(daily.checkGames(ls, store(10)).wrong, [])
  let bad = 0; try { daily.checkGames(ls, store(99)) } catch { bad++ } try { daily.checkGames(ls.slice(-2), store(10)) } catch { bad++ } eq(bad, 2)
})
test('daily update: names lead to the right person, and a newcomer gets a free code', () => {
  const { out, fresh } = daily.identify([{ playerId: '1', name: 'Stephen Curry', team: 'GSW' }, { playerId: '9', name: 'New Curry', team: 'NYK' }], { espn: { 1: 201939 }, bref: { 'stephen-curry': 201939, curryst01: 201939, curryne01: 5 }, list: [[201939, 'Stephen Curry', 1]], known: [{ id: 'curryst01', name: 'Stephen Curry', team: 'GSW' }] })
  eq([out.get('1'), out.get('9').id, fresh], [{ id: 'curryst01', nba: 201939 }, 'curryne02', ['New Curry']])
})
test('advanced stats: league-average PER is 15, and team ratings add up to the point margin', () => {
  const rows = []
  for (const [team, pts] of [['NYK', 0], ['SAS', 1]]) for (let i = 0; i < 5; i++) { const fg = 6 + ((i + pts) % 3), ft = 2 + (i % 2); rows.push({ playerId: `${team}${i}`, team, game: '1', pos: ['PG', 'SG', 'SF', 'PF', 'C'][i], min: 48, fg, fga: 14, tp: i % 3, tpa: 4, ft, fta: 4, pts: 2 * fg + (i % 3) + ft, orb: i, drb: 3 + i, trb: 3 + 2 * i, ast: 6 - i, stl: 1, blk: i % 2, tov: 2, pf: 3 }) }
  const a = adv.advancedStats(rows), all = [...a.values()]
  ok(Math.abs(all.reduce((n, x) => n + x.per, 0) / 10 - 15) < 0.06, 'PER average')
  const side = (t) => [...a].filter(([k]) => k.startsWith(t)).reduce((n, [, x]) => n + x.bpm, 0), sum = (t) => rows.filter((r) => r.team === t).reduce((n, r) => n + r.pts, 0)
  ok(Math.abs(side('NYK') + side('SAS')) < 0.6 && Math.sign(side('NYK')) === Math.sign(sum('NYK') - sum('SAS')), 'box plus-minus does not follow the margin')
})
test('this season: files agree on the date, and game highs match the season totals', () => {
  const g = JSON.parse(readFileSync(resolve(ROOT, 'data/league/games.json'), 'utf8')), by = new Map(totalsFile.players.map((p) => [String(p.nbaId), p]))
  eq([leagueFile.box.asOf, leagueFile.advanced.asOf], [g.through, g.through])
  let n = 0; for (const [id, [r]] of Object.entries(g.players)) { const p = by.get(id); if (!p || !r) continue; n++; eq(r[0], p.g, p.name); ok(r[9][0][0] <= p.pts && r[9][0][0] >= p.pts / p.g, `${p.name} high`) }
  ok(n > 300 || g.season !== 2027, `${n} players`)
})
// ——— Player search, careers and profiles ———
const { applyDetails } = await import('./fix-player-details.mjs')
const { inches: archiveInches, parseCsv: archiveCsv } = await import('./import-archive.mjs')
const { applyCorrections } = await import('./fix-career-totals.mjs')
const psearch = await import('@/lib/players/search.mjs')
const careers = await import('@/lib/careers/careers.mjs')
const pindex = await import('./build-player-index.mjs')
const cimport = await import('./import-careers.mjs')
const profiles = await import('@/lib/players/profile')
const nbaList = JSON.parse(readFileSync(resolve(ROOT, 'data/players/nba-list.json'), 'utf8')).players
const searchFile = JSON.parse(readFileSync(resolve(ROOT, 'public/search/players.json'), 'utf8'))
const prepared = psearch.prepare(searchFile.players)
const find = (q) => psearch.searchPlayers(prepared, q)
test('search: one entry per stable ID; current-season players are all indexed', () => {
  eq(new Set(searchFile.players.map((r) => r[0])).size, searchFile.players.length)
  const ids = new Set(searchFile.players.map((r) => String(r[0])))
  const missing = store.LEAGUE_ROWS.filter((r) => !ids.has(String(r.nbaId ?? media.nbaPersonId(r.id))))
  eq(waiting(missing.map((r) => r.name)), [])
  if (!searchFile.complete) eq(searchFile.players.length, nbaList.length)
})
test('search: exact name first, then alias, surname, partial; accents and punctuation ignored', () => {
  eq(find('stephen curry')[0].name, 'Stephen Curry')
  eq([find('Steph Curry')[0].name, find('AI')[0].name, find('A.I.')[0].name, find('cp3')[0].name, find('wemby')[0].name], ['Stephen Curry', 'Allen Iverson', 'Allen Iverson', 'Chris Paul', 'Victor Wembanyama'])
  eq(find('doncic')[0].id, find('Dončić')[0].id)
  ok(/^Luka Don/.test(find('doncic')[0].name), find('doncic')[0].name)
  ok(find('jokic').some((p) => /^Nikola Jok/.test(p.name)) && find('oneal')[0].name.includes('Neal'), 'surname match')
  ok(find('scalab').some((p) => p.name === 'Brian Scalabrine') && find('gilgeous').some((p) => p.name.startsWith('Shai')), 'partial match')
  eq(find('zzzz'), [])
})
test('search: players who share a name stay separate', () => {
  const two = find('Marcus Williams').filter((p) => p.name === 'Marcus Williams')
  eq(two.length, 2)
  ok(two[0].id !== two[1].id, 'merged')
  eq(profiles.buildProfile(two[0].id).sameName.map((x) => x.id), [two[1].id])
})
test('every alias belongs to a player in the index', () => {
  const ids = new Set(searchFile.players.map((r) => String(r[0])))
  for (const id of Object.keys(JSON.parse(readFileSync(resolve(ROOT, 'data/players/aliases.json'), 'utf8')))) ok(ids.has(id), `alias for unknown player ${id}`)
})
test('every search result builds its own profile', () => {
  for (const r of searchFile.players) { const p = profiles.buildProfile(String(r[0])); if (p?.id !== String(r[0]) || p.name !== r[1] || p.highlights.length > 3) throw new Error(`${r[0]} ${r[1]}`) }
})
test('profiles: Curry has sourced highlights, club criteria and a real MVP; claims are never unsourced', () => {
  const p = profiles.buildProfile(profiles.canonicalId('curryst01'))
  eq([p.name, p.feats[0].status, p.honors.some((h) => h.label === 'Most Valuable Player' && h.seasons.includes('2015–16'))], ['Stephen Curry', 'One of 9 members', true])
  ok([...p.highlights, ...p.feats, ...p.honors].every((x) => /^https:/.test(x.source.url)), 'unsourced claim')
  eq(profiles.buildProfile('0'), null)
})
const cl = (o) => ({ playerId: 1, name: 'A', team: 'NYK', phase: 'regular', date: '1997-11-01', min: 20, fg: 1, fga: 2, tp: 0, tpa: 1, ft: 0, fta: 0, drb: 1, trb: 1, ast: 1, stl: 0, blk: 0, tov: 0, pts: 2, ...o })
test('careers: percentages come from summed makes and attempts, not averaged seasons', () => {
  const rows = [...careers.seasonRows([cl({ fg: 9, fga: 10 })], 1998), ...careers.seasonRows([cl({ fg: 1, fga: 90 })], 1999)]
  const t = careers.sumRows(rows)
  eq(careers.share(t.fg, t.fga), 0.1)
})
test('careers: a trade gives two rows, playoffs stay apart, an untracked stat stays unknown', () => {
  const rows = careers.seasonRows([cl({}), cl({ team: 'BOS', date: '1998-02-01' }), cl({ team: 'BOS', phase: 'playoffs' }), cl({ team: 'BOS', date: '1998-02-03', blk: null }), cl({ min: 0, playerId: 5 })], 1998)
  eq(rows.map((r) => [r.team, r.phase, r.g]), [['BOS', 'playoffs', 1], ['NYK', 'regular', 1], ['BOS', 'regular', 2]])
  eq(careers.sumRows(rows).blk, null)
})
test('careers: window counts this season as one of 30, playoffs count, and earlier seasons follow the player', () => {
  const w = careers.windowSeasons(2027)
  eq([w.length, careers.label(w.at(-1)), careers.label(w[0])], [30, '1997–98', '2026–27'])
  const rows = [cl({ playerId: 1 })].flatMap((l) => [...careers.seasonRows([l], 1990), ...careers.seasonRows([l], 1998)]).concat(careers.seasonRows([cl({ playerId: 2 })], 1997), careers.seasonRows([cl({ playerId: 3, phase: 'playoffs' })], 2010))
  const ids = careers.eligible(rows, 2027)
  eq([...ids].sort(), [1, 3])
  eq([careers.needsEarlier(rows, ids, 1990), careers.needsEarlier(rows, ids, 1997)], [true, false])
})
{
  // A made-up season: a star, a one-game player, two men with one name, and a trade.
  const T = { NYK: { id: 20, abbreviation: 'NYK', conference: 'East' }, BOS: { id: 2, abbreviation: 'BOS', conference: 'East' } }
  const g = (id, date, extra = {}) => ({ id, date, status: 'Final', status_state: 'final', home_team: T.NYK, visitor_team: T.BOS, home_team_score: 24, visitor_team_score: 10, ...extra })
  const st = (game, id, first, last, team, pts, o = {}) => ({ game: { id: game, date: '1997-11-0' + game }, player: { id, first_name: first, last_name: last }, team: T[team], min: '30', fgm: pts / 2, fga: pts, fg3m: 0, fg3a: 0, ftm: 0, fta: 0, dreb: 1, reb: 2, ast: 3, stl: 0, blk: 0, turnover: 1, pts, ...o })
  const stats = [st(1, 501, 'Allen', 'Iverson', 'NYK', 20), st(1, 502, 'One', 'Gamer', 'NYK', 4), st(1, 503, 'Marcus', 'Williams', 'BOS', 10), st(2, 501, 'Allen', 'Iverson', 'NYK', 24), st(2, 504, 'Marcus', 'Williams', 'BOS', 10), st(3, 501, 'Allen', 'Iverson', 'BOS', 10), st(3, 503, 'Marcus', 'Williams', 'NYK', 24)]
  const api = (list = stats) => ({ all: async (path, p) => (path === 'stats' ? list : p.season_type === 'regular' ? [g(1, '1997-11-01'), g(2, '1997-11-02')] : p.season_type === 'playoffs' ? [g(3, '1998-05-03', { postseason: true })] : []) })
  const good = await cimport.importSeason(api(), 1998)
  const bad = await cimport.importSeason(api(stats.slice(1)), 1998).then(() => 'accepted', (e) => e.message)
  test('career import: season checked against final scores, then indexed one row per eligible player', () => {
    eq([good.report.games, good.report.mismatched.length, good.report.players], [3, 0, 4])
    ok(/do not match/.test(bad), bad)
    const { rows: r, report, shards } = pindex.buildIndex({ list: nbaList, aliases: { 947: ['AI'] }, careers: good.rows, overrides: { 503: 200766 }, currentEnd: 2027 })
    const debut = store.LEAGUE_ROWS.length
    eq([report.eligible, r.length - debut <= 4, new Set(r.map((x) => x[0])).size === r.length], [4, true, true])
    const ai = r.find((x) => x[1] === 'Allen Iverson')
    eq([ai[0], ai[3], ai[4]], [947, 'BOS', '1997–98'])
    eq(report.unmatched.map((u) => [u.feedId, u.reason]).sort(), [[502, 'not in the NBA list'], [504, 'shared name']])
    eq(r.filter((x) => x[1] === 'Marcus Williams').map((x) => String(x[0])).sort(), ['200766', 'bdl-504'])
    eq(Object.values(Object.assign({}, ...shards))[0].rows.length > 0, true)
  })
}

// ——— Archive history: rankings, advanced statistics, rare feats and search ———
const hist = await import('@/lib/history/store')
const heng = await import('@/lib/history/engine')
const idFor = (n) => { const l = hist.INDEX.filter((p) => p.name === n); eq(l.length, 1); return l[0].id }
const totals = (n) => heng.sum(hist.rowsOf(idFor(n), 0))
test('archive: career totals match the published record for finished careers', () => {
  // Games, points, rebounds, assists as published by the NBA.
  for (const [n, g, pts, trb, ast] of [['Michael Jordan', 1072, 32292, 6672, 5633], ['Kareem Abdul-Jabbar', 1560, 38387, 17440, 5660], ['Wilt Chamberlain', 1045, 31419, 23924, 4643], ['Karl Malone', 1476, 36928, 14968, 5248], ['John Stockton', 1504, 19711, 4051, 15806], ['Magic Johnson', 906, 17707, 6559, 10141], ['Larry Bird', 897, 21791, 8974, 5695], ['Hakeem Olajuwon', 1238, 26946, 13748, 3058]]) { const t = totals(n); eq([n, t.g, t.pts, t.ast], [n, g, pts, ast]); ok(Math.abs(t.trb - trb) <= 1, `${n} rebounds ${t.trb}, published ${trb}`) } // the archive has Malone one rebound short
})
const gm = await import('../lib/history/games.ts')
test('modern seasons: known totals, one row per player and phase, and points that add up', () => {
  const at = (id, end, phase = 0) => { const r = hist.rowsOf(id, phase).find((x) => x.end === end); return [r.g, r.pts, r.trb, r.ast] }
  eq([at('201939', 2016), at('201935', 2019), at('201566', 2017), at('2544', 2016, 1)], [[79, 2375, 430, 527], [78, 2818, 518, 586], [81, 2558, 864, 840], [21, 552, 200, 160]])
  const career = (id) => hist.rowsOf(id, 0).reduce((t, r) => t + r.pts, 0)
  eq([career('2544'), career('977'), career('1717')], [43440, 33643, 31560]) // published career totals through 2025–26
  const seen = new Set()
  for (const r of hist.ROWS) { const k = `${r.id}|${r.end}|${r.phase}`; ok(!seen.has(k), k); seen.add(k); if (r.end > 2010 && (r.pts !== 2 * r.fg + r.tp + r.ft || r.fg > r.fga || r.tp > r.tpa || r.ft > r.fta || r.g < 1 || r.g > 85)) throw new Error('bad row ' + k) }
  for (let y = 2011; y <= hist.LAST; y++) { ok(hist.ROWS.filter((r) => r.end === y && r.phase === 0).length > 430, `season ${y}`); ok(hist.ROWS.filter((r) => r.end === y && r.phase === 1).length > 180, `playoffs ${y}`) }
  const none = hist.INDEX.filter((p) => !p.active && !hist.rowsOf(p.id, 0).length && !hist.rowsOf(p.id, 1).length); ok(none.length < 30, `${none.length} retired players without a season`)
})
test('single games: famous nights are on file on the right date', () => {
  const top = (id, k, ph = 'regular') => { const h = gm.gamesOf(id)[ph].highs.find((x) => x.key === k); return [h.value, h.date, h.opp] }
  eq([top('977', 'pts'), top('202691', 'tp'), top('1629029', 'pts')], [[81, '2006-01-22', 'TOR'], [14, '2018-10-29', 'CHI'], [73, '2024-01-26', 'ATL']])
  eq(gm.mostGames('td', 0, 2).map((r) => r.name).sort(), ['Nikola Jokić', 'Russell Westbrook'])
})
test('archive: players who share a name were matched to the right person', () => {
  const span = (id) => { const r = hist.rowsOf(id, 0); return r.length ? [r[0].end, r[r.length - 1].end] : null }
  eq([span('121'), span('201607')], [[1986, 2002], [2011, 2011]]) // Ewing and Ewing Jr.
  eq([span('77819'), span('77818')], [[1980, 1990], [1957, 1958]]) // Jim Paxson and his father
  eq([span('2399')[0], span('76616')[0]], [2003, 1977]) // the Dunleavys
  eq([span('698'), span('77144')], [[1982, 1999], [1978, 1987]]) // two Eddie Johnsons
  eq([span('293')[1] <= 1997, span('1520')], [true, [1998, 2006]]) // a mixed-up Charles Smith record is split
})
test('archive: All-Star selections survive misspelled source codes', () => {
  const n = (name) => hist.bioOf(idFor(name)).stars.length
  eq([n("Shaquille O'Neal"), n('Michael Jordan'), n('Kareem Abdul-Jabbar'), n('Magic Johnson')], [15, 14, 19, 12])
  // The source leaves out some players who were picked but did not play, so the published list fills them in.
  eq([n('Karl Malone'), n('Kobe Bryant'), n('Kevin Durant'), n('Jerry West')], [14, 18, 16, 14])
  ok(hist.factsFor(idFor('Karl Malone')).every((f) => f.kind !== 'All-Star' || f.title.startsWith('14 All-Star')), 'wording')
  for (const [id] of hist.INDEX.map((p) => [p.id])) { const b = hist.bioOf(id), r = hist.rowsOf(id); if (b?.stars.length && b.stars[0] < r[0].end) throw new Error('All-Star before his debut: ' + hist.nameOf(id)) }
})
test('archive: every team code has a name, and a name with a loose comma keeps its seasons', () => {
  for (const r of hist.ROWS) if (r.team !== 'TOT' && !hist.TEAM_NAMES[r.team]) throw new Error('unknown team ' + r.team)
  for (const p of hist.INDEX) for (const t of hist.bioOf(p.id)?.teams ?? []) if (!hist.TEAM_NAMES[t]) throw new Error(`${p.name}: unknown team ${t}`)
  eq(hist.bioOf(idFor('Tim Duncan')).teams, ['SAS'])
  eq(hist.rowsOf(idFor('Mike Conley'), 0).slice(0, 3).map((r) => [r.end, r.team, r.g, r.pts]), [[2008, 'MEM', 53, 498], [2009, 'MEM', 82, 895], [2010, 'MEM', 80, 959]])
})
test('archive: PER is scaled to 15 and lands on well-known peak seasons', () => {
  const per = (n, y) => hist.advancedOf(hist.rowsOf(idFor(n), 0).find((r) => r.end === y)).per
  for (const [n, y, v] of [['Michael Jordan', 1988, 31.7], ['LeBron James', 2009, 31.7], ["Shaquille O'Neal", 2000, 30.6], ['Tracy McGrady', 2003, 30.3]]) ok(Math.abs(per(n, y) - v) < 0.3, `${n} ${y}: ${per(n, y)}`)
  let w = 0, m = 0
  for (const r of hist.ROWS) if (r.phase === 0 && r.end === 1996 && r.min && r.team !== 'TOT') { const p = hist.advancedOf(r).per; if (p !== null) { w += p * r.min; m += r.min } }
  ok(Math.abs(w / m - 15) < 0.5, /* traded players are left out here */ 'league average ' + w / m)
  eq(hist.advancedOf(hist.rowsOf(idFor('Wilt Chamberlain'), 0)[0]).per, null)
})
test('archive: a full scan finds exactly the official 50–40–90 seasons through 2009–10', () => {
  // The minimums for threes changed over time; 25 was the lowest ever used, 82 is today's.
  const found = hist.ROWS.filter((r) => r.phase === 0 && r.end <= 2010 && r.fg >= 300 && (r.tp ?? 0) >= 25 && r.ft >= 125 && r.fg / r.fga >= 0.4995 && r.tp / r.tpa >= 0.3995 && r.ft / r.fta >= 0.8995).map((r) => `${hist.nameOf(r.id)} ${r.end}`)
  for (const x of ['Larry Bird 1987', 'Larry Bird 1988', 'Mark Price 1989', 'Reggie Miller 1994', 'Steve Nash 2006', 'Dirk Nowitzki 2007', 'Steve Nash 2008', 'Steve Nash 2009', 'Steve Nash 2010']) ok(found.includes(x), 'missing ' + x)
  eq(found.filter((x) => !/Bird|Price|Miller|Nash|Nowitzki|Calder/.test(x)), [])
})
test('leaders: known all-time and single-season leaders, ties share a rank, filters hold', () => {
  const top = (q) => hist.nameOf(hist.leaders({ ...hist.defaults, ...q })[0].id)
  eq([top({}), top({ stat: 'trb' }), top({ stat: 'ast' }), top({ stat: 'blk' }), top({ mode: 'pergame' }), top({ scope: 'season', stat: 'ast', mode: 'pergame' })], ['LeBron James', 'Wilt Chamberlain', 'John Stockton', 'Hakeem Olajuwon', 'Michael Jordan', 'John Stockton'])
  const bulls = hist.leaders({ ...hist.defaults, scope: 'season', team: 'CHI', pos: 'G' })
  ok(bulls.length > 50 && bulls.every((r) => r.team === 'CHI' && hist.bioOf(r.id).pos === 'G'), 'team and position filter')
  for (const s of heng.STATS) for (const mode of ['total', 'pergame', 'per36']) { const l = hist.leaders({ ...hist.defaults, stat: s.key, mode }); if (s.key === 'min' && mode === 'per36') continue; ok(l.length > 50, s.key + mode); for (let i = 1; i < l.length; i++) if (l[i].value > l[i - 1].value || l[i].rank < l[i - 1].rank || (l[i].value === l[i - 1].value) !== (l[i].rank === l[i - 1].rank)) throw new Error('order ' + s.key) }
  ok(hist.leaders({ ...hist.defaults, stat: 'stl' }).every((r) => !r.span.startsWith('195')), 'steals before they were kept')
})
const teamsFile = JSON.parse(readFileSync(resolve(ROOT, 'data/history/teams.json'), 'utf8'))
test('leaders: career lists include this season once, and nothing else does', () => {
  const now = JSON.parse(readFileSync(resolve(ROOT, 'data/current-season.json'), 'utf8')), live = new Map(hist.LIVE_ROWS.map((r) => [r.id, r]))
  const noId = now.players.filter((p) => !p.nbaId).map((p) => p.name)
  eq([live.size + noId.length, hist.THROUGH, waiting(noId)], [now.players.length, hist.LAST + 1, []])
  const known = new Set(Object.keys(teamsFile.names))
  ok(hist.LIVE_ROWS.every((r) => known.has(r.team) || r.team === 'TOT'), 'team codes match the finished seasons')
  for (const k of ['pts', 'trb', 'ast', 'tp', 'min', 'g']) {
    const rows = hist.leaders({ ...hist.defaults, stat: k }), at = new Map(rows.map((r) => [r.id, r.value]))
    eq(rows.length, at.size)
    for (const [id, r] of live) { const before = hist.rowsOf(id, 0).reduce((t, x) => t + (x[k] ?? NaN), 0); if (!Number.isNaN(before)) ok(Math.abs(at.get(id) - before - r[k]) < 1e-6, `${id} ${k}`) }
  }
  const lines = lr.linesFor('2544'), site = hist.leaders(hist.defaults).find((r) => r.id === '2544').value
  eq(Math.round(lines.reduce((t, r) => t + r.tot.pts, 0)), site) // Ask ABO and the leaders page agree
  ok(hist.leaders({ ...hist.defaults, scope: 'season', mode: 'pergame' }).every((r) => r.end <= hist.LAST), 'unfinished season in a single-season list')
  ok(hist.leaders({ ...hist.defaults, phase: 1 }).every((r) => !r.span.endsWith(heng.seasonLabel(hist.THROUGH))), 'playoffs')
  ok(hist.leaders({ ...hist.defaults, to: 2010 }).every((r) => r.line.g === hist.rowsOf(r.id, 0).filter((x) => x.end <= 2010).reduce((t, x) => t + x.g, 0)), 'older eras')
  eq([hist.isWindowed(hist.defaults), hist.isWindowed({ ...hist.defaults, phase: 1 }), hist.isWindowed({ ...hist.defaults, to: 2010 })], [false, false, true])
})
test('rare feats: every claim on every profile has a rule, coverage and a count that includes the player', () => {
  let players = 0, facts = 0
  for (const p of hist.INDEX) {
    const f = hist.factsFor(p.id)
    if (f.length) players++
    facts += f.length
    if (f.length && !hist.rowsOf(p.id, 0).length) throw new Error('claim without data: ' + p.name)
    for (const x of f) if (!x.title || !x.text || !x.season || !x.criteria || !x.coverage || !x.count || /undefined|NaN|null|Infinity/.test(JSON.stringify(x)) || x.peers.some((q) => q.id === p.id)) throw new Error(`${p.name}: ${JSON.stringify(x)}`)
  }
  ok(players > 2000 && facts > 4000, `${players} players, ${facts} facts`)
  const rare = hist.factsFor('893').find((x) => x.kind === 'Rare combination')
  ok(/only player/.test(rare.title) && /through 2025–26/.test(rare.title), rare.title)
})
const vm = await import('@/lib/value/model')
const vd = await import('@/lib/value/data')
const scan = await import('@/lib/shooting/archive-scan')
const curated = await import('@/lib/shooting/history')
const { nbaPersonId: personId } = await import('@/lib/media')
test('50–40–90 scan: finds the official seasons of its years, and only those', () => {
  const official = curated.OFFICIAL_MEMBER_SEASONS.map((m) => `${personId(m.id)}|${Number(m.season.slice(0, 4)) + 1}`).sort()
  eq(official.length, 14)
  eq(scan.SCAN.filter((r) => r.hit && r.then).map((r) => `${r.id}|${r.end}`).sort(), official)
  eq(scan.SCAN.filter((r) => r.hit && !r.then).map((r) => `${r.name} ${r.end}`).sort(), ['Aaron Nesmith 2025', 'Jose Calderon 2008', 'Luke Kennard 2026', 'Luke Kornet 2024', 'Meyers Leonard 2015', 'Steve Kerr 1996', 'Tony Snell 2021'])
  eq(scan.SCAN.filter((r) => r.hit && r.then && !r.today).map((r) => r.name), ['Dirk Nowitzki'])
  const first = scan.SCAN.filter((r) => !r.hit && r.then)[0]
  eq([first.name, first.end, first.short, first.makes], ['Steve Nash', 2007, 0.1, 1])
  eq([1980, 1990, 1991, 1994, 1995, 1997, 1998, 1999, 2000, 2010, 2013, 2014].map((y) => scan.minimumsThen(y).tp), [25, 25, 50, 50, 82, 82, 55, 34, 55, 55, 55, 82])
})
test('50–40–90 scan: the archive agrees with the Basketball-Reference rows on the page', () => {
  const by = new Map(hist.ROWS.filter((r) => r.phase === 0).map((r) => [`${r.id}|${r.end}`, r]))
  let same = 0, close = 0
  for (const s of curated.historySeasons()) {
    const end = Number(s.season.slice(0, 4)) + 1
    if (end > hist.LAST) continue
    const r = by.get(`${personId(s.playerId)}|${end}`)
    if (!r) throw new Error(`missing ${s.name} ${s.season}`)
    const off = Math.max(...['g', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta'].map((k) => Math.abs(r[k] - s[k])))
    if (off > 2) throw new Error(`${s.name} ${s.season} differs by ${off}`)
    if (off) close++; else same++
  }
  ok(same >= 290 && close <= 8, `${same} the same, ${close} within two`)
})
const brk = await import('@/lib/breakers/data')
const who = (n) => brk.PROFILES.find((p) => p.player.name === n)
test('breakers: every player on the owner’s list is there with an NBA ID, and no artwork was lost', () => {
  for (const n of ['Michael Jordan', 'LeBron James', 'Kobe Bryant', 'Stephen Curry', 'James Harden', 'Chris Paul', 'Allen Iverson', 'Karl Malone', 'John Stockton', 'Damian Lillard', 'Joel Embiid']) ok(who(n), 'missing ' + n)
  ok(brk.PROFILES.every((p) => p.id), 'player without an NBA ID')
  eq(brk.PROFILES.filter((p) => p.player.assets.banner && p.player.assets.mobile).length, 22)
})
test('breakers: the facts on the new banners match the archive', () => {
  const m = hist.rowsOf(who('Karl Malone').id, 0), s = hist.rowsOf(who('John Stockton').id, 0)
  eq([heng.sum(m).pts, heng.sum(m).g, heng.sum(s).ast, heng.sum(s).stl], [36928, 1476, 15806, 3265])
  eq(m.filter((r) => r.pts / r.g >= 20).map((r) => r.end), Array.from({ length: 17 }, (_, i) => 1987 + i))
  eq((s.find((r) => r.end === 1990).ast / 78).toFixed(1), '14.5')
  for (const stat of ['ast', 'stl']) eq(hist.nameOf(hist.leaders({ ...hist.defaults, stat })[0].id), 'John Stockton')
})
test('breakers: primes, stretches and playoffs', () => {
  const j = who('Michael Jordan'), w = who('Wilt Chamberlain')
  eq([j.prime.from, j.prime.to, j.prime.by], [1987, 1991, 'per'])
  eq([w.prime.by, w.stretches[0].word, w.stretches[0].rank, w.stretches[0].value.toFixed(1)], ['production', 'points', 1, '44.6'])
  eq([j.playoffs.g, j.playoffs.pts.toFixed(1)], [179, '33.4'])
  eq([who('Stephen Curry').prime.by, who('Nikola Jokić').prime.by], ['per', 'per'])
  for (const p of brk.PROFILES) { eq(new Set(p.seasons.map((s) => s.end)).size, p.seasons.length); if (p.pay.some((r) => !(r.salary > 0) || !/^https:/.test(r.source))) throw new Error('salary without a source: ' + p.player.name) }
})
test('value index: hand-worked example', () => {
  const p = (id, z, salary) => ({ id, name: id, team: '', pos: '', note: '', salary, z, pct: z })
  const r = vm.rate([p('a', [2, 0], 10), p('b', [0, 0], 30), p('c', [-2, 0], 20), p('d', [1, 0], null)], [1, 0], 50)
  eq(r.map((x) => x.rank), [1, 3, 4, 2])
  eq(r.map((x) => Math.round(x.performance)), [100, 33, 0, 67])
  eq(r.map((x) => x.expected), [30, 20, 10, null])
  eq(r.map((x) => x.surplus), [20, -10, -10, null])
  eq(r.map((x) => x.contract), [100, 25, 25, null])
  eq([r[0].index, r[3].index, r[0].tier, r[2].tier], [100, null, 'Elite', 'Depth'])
  eq(vm.rate([p('a', [1, 1], 1)], [0, 0], 30), null)
  eq(vm.standard([5, 5, 5]), [0, 0, 0])
})
test('value index: weights total 100, every input is real, and money never moves performance', () => {
  for (const i of [vm.CURRENT_INPUTS, vm.CAREER_INPUTS]) eq(i.reduce((a, x) => a + x.weight, 0), 100)
  ok(vd.CURRENT.length > 150 && vd.CAREERS.length > 500, `${vd.CURRENT.length}, ${vd.CAREERS.length}`)
  for (const [list, n] of [[vd.CURRENT, 6], [vd.CAREERS, 7]]) { eq(new Set(list.map((p) => p.id)).size, list.length); for (const p of list) if (p.z.length !== n || p.pct.length !== n || p.z.some((v) => !Number.isFinite(v) || Math.abs(v) > 4) || p.pct.some((v) => !(v >= 0 && v <= 100))) throw new Error('bad input ' + p.name) }
  const w = vm.CURRENT_INPUTS.map((i) => i.weight)
  const free = vm.rate(vd.CURRENT.map((p) => ({ ...p, salary: 1 })), w, 0)
  eq(free.map((r) => r.performance), vd.DEFAULT_CURRENT.map((r) => r.performance))
  for (const r of vd.DEFAULT_CURRENT) if ((r.salary === null) !== (r.index === null)) throw new Error('index without a salary: ' + r.name)
  ok([...vd.DEFAULT_CAREERS].sort((a, b) => a.rank - b.rank).slice(0, 5).some((r) => r.name === 'Michael Jordan'))
})
test('rare feats: the count is right when done by hand', () => {
  // 20 points and 10 rebounds a game on 60% shooting.
  const c = { key: 'x', parts: [[0, 20], [1, 10], [6, 0.6]] }
  const who = new Set(hist.ROWS.filter((r) => r.phase === 0 && r.g >= Math.ceil((58 * hist.seasonGames(r.end)) / 82) && r.pts / r.g >= 20 && r.trb / r.g >= 10 && r.fg / r.fga >= 0.6).map((r) => r.id))
  eq(new Set(hist.ROWS.filter((r) => r.phase === 0 && r.g >= Math.ceil((58 * hist.seasonGames(r.end)) / 82) && heng.meets(r, c)).map((r) => r.id)), who)
})
test('search: typing errors, teams, positions and combinations', () => {
  for (const [q, n] of [['shaquile oneal', "Shaquille O'Neal"], ['nowitski', 'Dirk Nowitzki'], ['antetokoumpo', 'Giannis Antetokounmpo'], ['micheal jordan', 'Michael Jordan'], ['lebrn james', 'LeBron James'], ['olajuwan', 'Hakeem Olajuwon'], ['patrick ewing', 'Patrick Ewing'], ['ron artest', 'Metta World Peace'], ['steve smith', 'Steven Smith'], ['jordan bulls', 'Michael Jordan']]) eq([q, find(q)[0]?.name], [q, n])
  const guards = psearch.searchPlayers(prepared, 'knicks guards', 200)
  ok(guards.length > 40 && guards.every((p) => p.pos === 'G' && p.teams.includes('NYK')), 'team and position')
  ok(find('sonics').every((p) => p.teams.some((t) => ['SEA', 'OKC'].includes(t))), 'old team name')
  eq(find('houston')[0].name.includes('Houston'), true)
  eq(find('qqqqqqqq'), [])
  eq([psearch.distance('ab', 'ba', 1), psearch.distance('abc', 'xyz', 1)], [1, Infinity])
})

test('career totals: corrections are applied, evidenced and match the published lists', () => {
  const read = (f) => JSON.parse(readFileSync(resolve(ROOT, f), 'utf8')), doc = read('data/careers/corrections.json'), bio = read('data/history/bio.json')
  const shards = Array.from({ length: 16 }, (_, i) => read(`public/careers-archive/${i}.json`))
  eq(applyCorrections(doc, shards, bio), { figures: 0, added: 0 })
  for (const c of [...doc.set, ...doc.add]) for (const k of [c.source].flat()) ok(k in doc.sources, `source for ${c.name}`)
  const sum = (id, i) => shards[id % 16][id].filter((r) => r[1] === 0).reduce((a, r) => a + r[i], 0)
  eq([sum(959, 7), sum(349, 7), sum(157, 7), sum(1112, 6), sum(706, 5)], [10335, 10334, 6577, 10482, 336])
  const totals = read('data/careers/published-totals.json').totals, col = { g: 3, pts: 5, trb: 6, ast: 7, stl: 8, blk: 9, fg: 11, tp: 13, ft: 15 }
  const ids = new Map(); for (const [id, n] of nbaList) { const k = psearch.fold(n); ids.set(k, [...(ids.get(k) ?? []), id]) }
  let right = 0, of = 0
  for (const [k, l] of Object.entries(totals)) for (const [n, want] of Object.entries(l)) { const c = (ids.get(psearch.fold(n)) ?? []).filter((id) => shards[id % 16][id]); if (!c.length) continue; of++; if (c.some((id) => shards[id % 16][id].filter((r) => r[1] === 0 && r[0] <= 2026).reduce((a, r) => a + (r[col[k]] ?? 0), 0) === want)) right++ }
  ok(of > 340 && of - right <= doc.open.length, `${right} of ${of} published career totals match`)
  let stopped = false; try { applyCorrections({ ...doc, box: { '959|2008': { name: 'Steve Nash', ast: [1, 2] } }, set: [], add: [] }, shards, bio) } catch { stopped = true }
  ok(stopped, 'a changed source stops the run')
})

test('player details: corrections are applied, and heights, weights and birth dates are possible', () => {
  const read = (f) => JSON.parse(readFileSync(resolve(ROOT, f), 'utf8')), doc = read('data/players/detail-corrections.json'), bio = read('data/history/bio.json')
  eq(applyDetails(doc, bio), 0)
  for (const { name, ...f } of Object.values(doc.players)) for (const [, , why] of Object.values(f)) ok(why in doc.reasons, `reason for ${name}`)
  eq([bio[77150].h, bio[467].born, bio[467].college], [78, '1973-03-23', 'University of California, Berkeley'])
  eq([bio[2544].pos, bio[2730].pos, bio[2199].pos, bio[2594].pos], ['F', 'C', 'C', 'G'])
  for (const [id, b] of Object.entries(bio)) ok(['G', 'F', 'C'].includes(b.pos) && (b.born === null || /^\d{4}-\d\d-\d\d$/.test(b.born)) && (b.h === null || (b.h >= 63 && b.h <= 91)) && (b.w === null || (b.w >= 120 && b.w <= 370)), `details of ${id}`)
  eq([archiveInches('5.5'), archiveInches('-6'), archiveInches('NULL'), archiveInches('11')], [6, 6, 0, 11])
  eq(archiveCsv('ilkid,firstname,lastname,position,firstseason,lastseason,h_feet,h_inches,weight,college,birthdate\nX,A,B,G,1,2,6,4,205,University of California, Berkeley,1973-03-23 00:00:00')[0].birthdate, '1973-03-23 00:00:00')
})

// Audit the attributed archive before making its rows public.
test('historical career archive: coverage, identity, valid shot totals and no duplicate seasons', () => {
  const report = JSON.parse(readFileSync(resolve(ROOT, 'data/careers/archive-report.json'), 'utf8'))
  const ids = new Set(nbaList.map(r => String(r[0])))
  const seenPlayers = new Set()
  let regular = 0, playoffs = 0
  for (let i = 0; i < report.shards; i++) {
    const data = JSON.parse(readFileSync(resolve(ROOT, 'public/careers-archive/' + i + '.json'), 'utf8'))
    for (const [id, rows] of Object.entries(data)) {
      ok(ids.has(id) && Number(id) % report.shards === i && !seenPlayers.has(id), 'archive player identity: ' + id)
      seenPlayers.add(id)
      const keys = new Set()
      for (const row of rows) {
        const [end, phase, team, g, min, pts, reb, ast, stl, blk, tov, fg, fga, tp, tpa, ft, fta] = row
        const key = end + ':' + phase + ':' + team
        ok(row.length === 20 && (phase === 0 || phase === 1) && g > 0 && !keys.has(key), 'archive row: ' + id + ':' + key)
        keys.add(key)
        ok(fg <= fga && ft <= fta && (tp ?? 0) <= (tpa ?? 0) && pts === 2 * fg + (tp ?? 0) + ft, 'archive shooting arithmetic')
        if (end < 1980) eq([tp, tpa], [null, null])
        if (end < 1974) eq([stl, blk], [null, null])
        if (phase === 0) regular++; else playoffs++
      }
    }
  }
  eq([seenPlayers.size, regular, playoffs], [report.playersWithArchive, report.regularRows, report.playoffRows])
  ok(seenPlayers.size > 3400, 'historical archive coverage')
})

// ——— News rules ———
const newsLib = await import('@/lib/news/news.mjs')
const posts = JSON.parse(readFileSync(resolve(ROOT, 'data/news/posts.json'), 'utf8'))
const people = [{ id: '1', name: 'A' }]
const post = (o) => ({ id: 'p' + Math.round(Date.parse(o.published ?? '2026-12-21') / 1000) + o.label, event: 'e', kind: 'trade', players: people, teams: ['BKN', 'NOP'], label: 'Reported', source: 'ESPN', url: 'https://www.espn.com/nba/x', published: '2026-12-21T01:00:00Z', title: 'T', ...o })
const official = (o = {}) => post({ event: 'other', label: 'Official', source: 'Nets', url: 'https://www.nba.com/nets/news/x', published: '2026-12-22T15:00:00Z', moves: [{ playerId: '1', from: 'NOP', to: 'BKN' }], ...o })
test('news: a reported trade becoming official merges, relabels and only then changes the roster', () => {
  const roster = [{ nbaId: 1, team: 'NOP', salary: 5 }]
  const reported = newsLib.mergePosts([post({ moves: [{ playerId: '1', from: 'NOP', to: 'BKN' }] })])
  eq([reported[0].label, newsLib.applyMoves(roster, reported, '2026-12-20')[0].team], ['Reported', 'NOP'])
  const done = newsLib.mergePosts([post({}), official()])
  eq([done.length, done[0].label, done[0].posts.length], [1, 'Official', 2])
  const after = newsLib.applyMoves(roster, done, '2026-12-20')[0]
  eq([after.team, after.salary, done[0].payroll], ['BKN', 5, []])
  eq(newsLib.applyMoves(roster, done, '2026-12-23')[0].team, 'NOP', 'older than the roster snapshot')
})
test('news: payroll needs an official deal and confirmed terms', () => {
  const terms = { termsVerified: true, payroll: [{ playerId: '1', amount: 1 }] }
  eq([newsLib.mergePosts([post(terms)])[0].payroll.length, newsLib.mergePosts([official(terms)])[0].payroll.length], [0, 1])
})
test('news: official needs proof in the link; bad posts are refused; different events stay apart', () => {
  ok(newsLib.validatePost(official({ url: 'https://x.com/someone/status/1' })).length > 0, 'unproven official accepted')
  ok(newsLib.validatePost(official({ url: 'https://nba.com.evil.example/x' })).length > 0, 'look-alike host accepted')
  ok(newsLib.validatePost(post({ published: 'soon' })).length > 0, 'undated post accepted')
  eq(newsLib.mergePosts([post({}), official({ players: [{ id: '2', name: 'B' }] })]).length, 2)
})
test('news file: every story is valid, linked and names players in the index', () => {
  const ids = new Set(searchFile.players.map((r) => String(r[0])))
  const s = newsLib.mergePosts(posts)
  eq(new Set(posts.map((p) => p.id)).size, posts.length)
  ok(s.every((x) => x.players.every((p) => ids.has(p.id))), 'unknown player in the news')
  eq(s.find((x) => x.event === '2026-12-10-bkn-nop').label, 'Official')
  // The real trade is already in the roster snapshot, on the right teams.
  for (const m of s.flatMap((x) => x.moves)) { const r = store.LEAGUE_ROWS.find((x) => String(x.nbaId ?? media.nbaPersonId(x.id)) === m.playerId); eq(media.franchiseAbbr(r.team), m.to, r.name) }
})
test('live flow: a game counts only once it is final, and a failed feed keeps old data marked delayed', () => {
  const live = bdl.parseGame(feedGame({ status: '4th Qtr', status_state: 'in_progress', time: '0:31' }))
  const wins = (g) => seasonFeed.standings([g]).find((r) => r.team === 'NYK').w
  eq([wins(live), wins(bdl.parseGame(feedGame()))], [0, 1])
  eq(registry.stateOf('no-such-feed', Date.now()), 'delayed')
  eq(registry.categories(Date.now()).find((c) => c.id === 'season-stats').state, 'delayed') // once a day is not live
  eq(registry.stateOf('player-stats', Date.now(), 30, false), 'unavailable')
})

test('delayed flag and Eastern dates', () => {
  eq([live.isDelayed(new Date(Date.now() - 60_000).toISOString()), live.isDelayed(new Date(Date.now() - 5 * 60_000).toISOString())], [false, true])
  eq(live.easternDate(new Date('2026-12-15T03:00:00Z')), '2026-12-14')
})

// ——— Analytic Breakers manifest ———
const art = await import('./artwork.mjs')
const artLib = await import('@/lib/artwork')
const manifest = JSON.parse(readFileSync(resolve(ROOT, 'data/artwork/manifest.json'), 'utf8'))
test('artwork manifest: every shown fact is sourced; no unverified fact in prompts', () => eq(art.validateManifest(manifest), []))
test('artwork manifest: published images require a passed text check or owner review', () => {
  ok(manifest.players.every((p) => !p.assets.banner || p.assets.textCheck || p.assets.reviewed), 'image without check')
  const p = { ...manifest.players[0], assets: { banner: '/artwork/x/banner.webp', mobile: null, textCheck: { passed: false, missing: ['x'] } } }
  eq(artLib.publishableArtwork(p), null)
  eq(artLib.publishableArtwork({ ...p, assets: { ...p.assets, reviewed: true } }).banner, '/artwork/x/banner.webp')
})
test('artwork manifest: every player has a known team colour', () => {
  const missing = manifest.players.filter((p) => !media.franchiseAbbr(p.team)).map((p) => p.name)
  eq(missing, [])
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
test('current snapshot player IDs map to their own NBA headshot URLs', () => {
  if(current.updatedAt.slice(0,10)==='2026-12-20'){
    eq(current.players.filter(p=>!media.headshotUrl(p.playerId,p.nbaId)).length,0)
  }
  eq(media.nbaPersonId('curryst01'),201939)
  eq(media.nbaPersonId('hardeja01'),201935)
  eq(media.nbaPersonId('nba-1641705'),1641705)
  eq(media.headshotUrl('nonsense'),null)
  eq(media.headshotUrl('nonsense',-1),null)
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

// ——— Analytics Lab model ———
const lab = await import('@/lib/analytics-lab/model')
const labRow = (id, extra={}) => ({playerId:id,name:id,team:'NYK',season:'2026–27',g:10,fg:50,fga:100,tp:10,tpa:30,ft:20,fta:25,pts:130,source:{label:'Fixture',url:'https://example.com'},...extra})
test('lab uses midrank percentiles, valid weights and null denominators', () => {
  eq(lab.percentile(2,[1,2,2,3]),50)
  eq(lab.percentile(1,[1]),50)
  eq(lab.ratio(1,0),null)
  eq(lab.validWeights(lab.DEFAULT_WEIGHTS),true)
  eq(lab.validWeights({...lab.DEFAULT_WEIGHTS,defense:5}),false)
  ok(Math.abs(lab.ts(labRow('a'))-130/222)<1e-10,'TS formula')
})
test('lab ranks scoring and value, does not fabricate missing defense', () => {
  const a=labRow('a'),b=labRow('b',{fg:60,pts:150})
  const ranked=lab.rankRows([a,b],lab.DEFAULT_WEIGHTS)
  eq(lab.ordered(ranked,'score').map(r=>r.row.playerId),['b','a'])
  eq(ranked.map(r=>r.defense),[null,null])
  eq(lab.rankRows([a,b],lab.FULL_WEIGHTS).map(r=>r.score),[null,null])
  eq(lab.rankRows([a,b],{...lab.DEFAULT_WEIGHTS,defense:5}).map(r=>r.score),[null,null])
})
test('lab all-around model ranks complete records only', () => {
  const a=labRow('a',{ast:20,trb:30,stl:5,blk:5}),b=labRow('b')
  const ranked=lab.rankRows([a,b],lab.FULL_WEIGHTS)
  eq(ranked.map(r=>r.score),[50,null])
})
test('lab salary efficiency requires positive matched salary and team aggregates exclude traded rows', () => {
  eq(lab.contractEfficiency(labRow('a')),null)
  eq(lab.contractEfficiency(labRow('a',{salary:{amount:2000000,source:'https://example.com'}})),65)
  const teams=lab.teamShooting([labRow('a'),labRow('b',{team:'2TM'}),labRow('c',{team:'BOS'})],t=>t)
  eq(teams.map(t=>[t.team,t.players,t.pts]),[['BOS',1,130],['NYK',1,130]])
})
test('NBA parser keeps explicit optional stats and does not replace absent fields', () => {
  const json={resultSets:[{headers:['PLAYER_ID','PLAYER_NAME','TEAM_ABBREVIATION','GP','FGM','FGA','FG3M','FG3A','FTM','FTA','PTS','AST','REB','STL','BLK','GS'],rowSet:[[1,'A','NYK',10,50,100,10,30,20,25,130,12,30,0,5,2],[2,'B','NYK',10,50,100,10,30,20,25,130,null,null,null,null,null]]}]}
  const [a,b]=sources.parseNbaStats(json)
  eq([a.ast,a.trb,a.stl,a.blk,a.gs],[12,30,0,5,2])
  ok(b.ast===undefined&&b.gs===undefined,'missing stats were filled')
})

// ——— Proof Sports-inspired, original research calculations ———
const research=await import('@/lib/analytics-lab/research.mjs')
test('advanced derived metrics preserve missing values and true zero',()=>{
  const r=labRow('a',{min:200,ast:10,tov:5})
  const d=research.derivedStats(r)
  eq(d.threeRate,0.3)
  eq(d.freeThrowRate,0.25)
  eq(d.astTo,2)
  eq(d.mpg,20)
  eq(d.points36,23.4)
  eq(research.derivedStats(labRow('b')).turnoverRate,null)
  eq(research.derivedStats(labRow('b',{tov:0})).turnoverRate,0)
  eq(research.derivedStats(labRow('b',{ast:10,tov:0})).astTo,null)
})
test('advanced preset is valid and requires real impact inputs',()=>{
  eq(lab.validWeights(lab.RESEARCH_WEIGHTS),true)
  const a=labRow('a',{min:200,ast:20,trb:30,stl:5,blk:5,tov:10,advanced:{bpm:2}})
  const b=labRow('b',{min:200,ast:20,trb:30,stl:5,blk:5,tov:10})
  eq(lab.rankRows([a,b],lab.RESEARCH_WEIGHTS).map(p=>p.score),[50,null])
})
test('tiers require a meaningful sample and treat ties equally',()=>{
  const pop=Array.from({length:100},(_,i)=>i)
  eq(research.modelTier(99,pop),'MVP-level')
  eq(research.modelTier(0,pop),'Developing')
  eq(research.modelTier(1,[1,2]),null)
  eq(research.midrank(2,[1,2,2,3]),50)
})
test('ABO Index compares matched same-season salaries and handles ties, missing cap and small samples',()=>{
  const rated=Array.from({length:5},(_,i)=>({row:labRow('p'+i,{salary:{amount:(5-i)*1e6,source:'https://example.com'}}),value:i*25}))
  const result=research.contractBenchmarks(rated,100e6)
  ok(Math.abs(result[0].cvi-(100-50/35))<1e-9,'ABO Index formula')
  eq(result[0].fair,5e6)
  eq(result[0].gap,4e6)
  eq(result[0].gapShare,0.04)
  ok(Math.abs(result[4].cvi-(50-250/35))<1e-9,'ABO Index low value')
  eq(research.contractBenchmarks(rated.slice(0,4),100e6).every(p=>p.fair===null),true)
  eq(research.contractBenchmarks(rated,null)[0].capShare,null)
  eq(research.contractBenchmarks(rated.map((p,i)=>i===0?{...p,row:{...p.row,season:'2025–26'}}:p),100e6),[])
  ok(research.contractBenchmarks(rated.map(p=>({...p,value:50,row:{...p.row,salary:{amount:1e6,source:'https://example.com'}}})),100e6).every(p=>Math.abs(p.cvi-(75-50/35))<1e-9),'tied scores and costs')
})
test('trends require immediate prior season and enough game logs',()=>{
  const r=labRow('a',{g:10,pts:130})
  const before=labRow('a',{season:'2025–26',g:20,pts:200})
  eq(research.seasonTrends([r],[before])[0].delta,3)
  eq(research.seasonTrends([r],[{...before,season:'2024–25'}]),[])
  const games=Array.from({length:15},(_,i)=>({id:String(i),date:'2026-12-'+String(i+1).padStart(2,'0'),min:25,pts:i<10?10:14}))
  eq(research.recentTrend(games).label,'Hot')
  eq(research.recentTrend(games.slice(0,14)),null)
  eq(research.recentTrend(games.map((g,i)=>({...g,pts:i<10?14:10}))).label,'Cold')
})
test('team power requires all 30 teams and ranks stronger results first',()=>{
  const teams=Array.from({length:30},(_,i)=>({id:i,name:'T'+i,g:30,w:i,net:i-15}))
  eq(research.teamPower(teams)[0].id,29)
  eq(research.teamPower(teams.slice(1)),[])
})
test('approved data rejects missing permission, duplicate records and invalid metrics',()=>{
  const d={season:'2026–27',asOf:'2026-12-20',source:{label:'Test only',url:'https://example.com'},permission:'Synthetic test fixture, not production data',players:[{playerId:'a',g:10,advanced:{bpm:-2},totals:{ast:0}}]}
  eq(research.approvedDatasets({datasets:[d]}),[d])
  for(const bad of [{...d,permission:''},{...d,players:[...d.players,...d.players]},{...d,players:[{playerId:'a',g:10,advanced:{usg:101}}]},{...d,players:[{playerId:'a',g:10,totals:{gs:11}}]}]){
    let threw=false;try{research.approvedDatasets({datasets:[bad]})}catch{threw=true}
    ok(threw,'invalid dataset accepted')
  }
  eq(research.approvedDatasets(JSON.parse(readFileSync(resolve(ROOT,'data/analytics-approved.json'),'utf8'))).length>=0,true)
})

// ——— Targeted coverage review ———
const reviewed=await import('@/lib/reviewed-facts')
const labData=await import('@/lib/analytics-lab/data')
const business=await import('@/lib/season-finance')
const finance=await import('@/lib/finance')
test('reviewed salary matches exact player, team and season, excluding combined rows',()=>{
  eq(reviewed.REVIEWED_CURRENT_CONTRACTS.length,18)
  for(const c of reviewed.REVIEWED_CURRENT_CONTRACTS){
    const r={season:c.season,playerId:c.playerId,team:c.team}
    eq(reviewed.reviewedSalary(r)?.amount,c.amount)
    eq(reviewed.reviewedSalary({...r,team:'TOT'}),undefined)
    eq(reviewed.reviewedSalary({...r,team:r.team==='BOS'?'SAS':'BOS'}),undefined)
    eq(reviewed.reviewedSalary({...r,season:'2025–26'}),undefined)
    ok(c.source.startsWith('https://')&&c.corroboration.startsWith('https://'),'source missing')
  }
  eq(reviewed.reviewedSalary({season:'2026–27',playerId:'doncilu01',team:'LAL'}),undefined)
})
test('box-score supplement is date and full shooting fingerprint locked',()=>{
  const b=reviewed.REVIEWED_BOX[0]
  const r=labRow(b.playerId,{team:b.team,season:'2026–27',asOf:reviewed.FACT_REVIEW_DATE,...b.fingerprint})
  eq(reviewed.reviewedBox(r).ast,b.totals.ast)
  eq(reviewed.reviewedBox({...r,asOf:'2026-12-21'}).ast,undefined)
  eq(reviewed.reviewedBox({...r,pts:r.pts+1}).ast,undefined)
  eq(reviewed.reviewedBox({...r,team:'BOS'}).ast,undefined)
  eq(reviewed.reviewedBox({...r,ast:0}).ast,0)
})
test('Lab uses the shared store: league-wide salaries and published metrics, checked facts first',()=>{
  const current=labData.LAB_ROWS.filter(r=>r.season===leagueFile.season)
  const wemby=current.find(r=>r.playerId==='wembavi01')
  eq(wemby.advanced.bpm,store.LEAGUE_BY_ID.get('wembavi01').bpm)
  ok(current.filter(r=>r.salary).length>=400,'salary coverage fell')
  ok(current.filter(r=>r.salary).every(r=>r.salary.amount>0&&r.salary.source.startsWith('https://')),'unsourced salary')
  if(labData.LAB_SNAPSHOT.updatedAt.slice(0,10)===reviewed.FACT_REVIEW_DATE) eq(current.filter(r=>r.checkedSource).length,17)
  for(const c of reviewed.REVIEWED_CURRENT_CONTRACTS){const r=current.find(x=>x.playerId===c.playerId);if(reviewed.reviewedSalary(r))eq(r.salary.amount,c.amount)}
  ok(research.contractBenchmarks(lab.rankRows(current,lab.DEFAULT_WEIGHTS),cap.CURRENT_CAP).length>=200,'ABO Index lost coverage')
})
test('reported business facts, real zero tax, unknown coach earnings',()=>{
  const bySeason=s=>business.seasonBusiness(championSeasons.find(c=>c.season===s))
  eq(bySeason('2017–18').revenue.value,401e6)
  eq(bySeason('2020–21').operatingIncome.value,11e6)
  eq(bySeason('2002–03').revenue.value,105e6)
  eq(bySeason('2024–25').luxuryTax.value,0)
  eq(bySeason('2001–02').luxuryTax.value,0)
  eq(bySeason('2025–26').luxuryTax.value,44_437_000)
  eq(bySeason('2012–13').revenue.value,188e6)
  eq(bySeason('2004–05').operatingIncome.value,23.7e6)
  eq(bySeason('2001–02').revenue.value,152e6)
  eq(finance.staffPay('2024–25','coach').amount,null)
  eq(finance.staffPay('2010–11','coach').amount,4_375_000)
  ok(finance.staffPay('2024–25','coach').source?.url,'missing explanation source')
})

const contractsLib = con, histLib = await import('../lib/history/store.ts')
const cpiLib = await import('../lib/cpi.ts'), cpiFile = JSON.parse(readFileSync(new URL('../data/cpi.json', import.meta.url), 'utf8')), { mergeCpi } = await import('./update-cpi.mjs')
const payHist = await import('../lib/salary/history.ts')
const near = (a, b, t = 1) => ok(Math.abs(a - b) <= t, `${a} is not ${b}`)
test('Salary Now = original × latest CPI ÷ CPI of the year the season ended', () => {
  eq(cpiLib.CPI_NOW, cpiFile.latest.value)
  near(cpiLib.toNow(33140000, 1998), 33140000 * cpiFile.latest.value / 163)
  eq(cpiLib.toNow(1e6, cpiLib.CURRENT_END), 1e6)
  eq(cpiLib.toNow(1e6, cpiLib.CURRENT_END + 1), null, 'a future season must not be adjusted')
  eq(cpiLib.toNow(1e6, 1950), null, 'a year without CPI must not be guessed')
  for (let y = 1985; y < cpiLib.CURRENT_END; y++) ok(cpiLib.cpiFor(y) > 100, `no CPI for ${y}`)
  // Each season by its own factor, never one factor for the sum.
  near(cpiLib.sumNow([{ amount: 1e6, year: 1998 }, { amount: 1e6, year: 2020 }]), cpiLib.toNow(1e6, 1998) + cpiLib.toNow(1e6, 2020))
  eq(cpiLib.sumNow([{ amount: 1, year: 1998 }, { amount: 1, year: 1950 }]), null)
})
test('CPI updater: adds a month, closes a year, refuses bad answers', () => {
  const old = { series: 'CUUR0000SA0', annual: { 2025: 321.943 }, months: { '2026-10': 337.511, '2026-11': 336.04 }, latest: { month: '2026-11', value: 336.04, updated: '2026-12-10' } }
  const say = (rows, series = 'CUUR0000SA0') => ({ status: 'REQUEST_SUCCEEDED', Results: { series: [{ seriesID: series, data: rows.map(([year, m, value]) => ({ year, period: m, value })) }] } })
  const next = mergeCpi(old, say([['2026', 'M12', '336.900'], ['2026', 'M11', '336.040'], ['2024', 'M05', '314.069'], ['2025', 'M10', '-']]), '2027-01-13')
  eq(next.latest, { month: '2026-12', value: 336.9, updated: '2027-01-13' }); eq(next.months['2024-05'], undefined); eq(next.annual, old.annual)
  eq(mergeCpi(old, say([['2026', 'M11', '336.040']]), '2027-01-02').latest, old.latest)
  const year = { ...old, months: Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`2026-${String(i + 1).padStart(2, '0')}`, 336.04])) }
  eq(mergeCpi(year, say([['2026', 'M12', '336.040']]), '2027-01-13').annual['2026'], 336.04)
  const throws = (f) => { try { f() } catch { return true } return false }
  ok(throws(() => mergeCpi(old, { status: 'REQUEST_NOT_PROCESSED' }, '2027-01-13'))); ok(throws(() => mergeCpi(old, say([['2026', 'M12', '400']]), '2027-01-13')))
  ok(throws(() => mergeCpi(old, say([['2026', 'M11', '330']]), '2027-01-13'))); ok(throws(() => mergeCpi(old, say([['2027', 'M05', '337']]), '2027-01-13'))); ok(throws(() => mergeCpi(old, say([['2026', 'M12', '337']], 'OTHER'), '2027-01-13')))
})
test('Past salaries: 36 seasons, no duplicates, known players match published figures', () => {
  const { ALL, careerPay, PAYROLL_HISTORY } = payHist, keys = ALL.map((r) => `${r.nba || r.name}|${r.year}`)
  eq(new Set(keys).size, keys.length, 'a player season is listed twice')
  for (let y = 1991; y <= 2026; y++) { const n = ALL.filter((r) => r.year === y).length; ok(n >= 320, `${y}: only ${n} salaries`) }
  const pay = (id, y) => careerPay(id).rows.find((r) => r.year === y)?.salary
  eq(pay('893', 1998), 33140000); eq(pay('201939', 2022), 45780966, 'an inflated source was used'); eq(pay('2544', 2004), 4018920)
  const kobe = careerPay('977'); eq(kobe.missing, []); near(kobe.now, kobe.rows.reduce((t, r) => t + cpiLib.toNow(r.salary, r.year), 0)); ok(Math.abs(kobe.total / 328237062 - 1) < 0.01)
  // Published career totals agree within 2%.
  for (const [name, v] of contractsLib.CAREER_EARNINGS) { const p = histLib.INDEX.find((x) => x.name === name); const c = p && careerPay(p.id); if (c?.whole && name !== 'Jimmy Butler') ok(Math.abs(c.total / v - 1) < 0.02, `${name}: ${c.total} vs ${v}`) }
  ok(contractsLib.CAREER_EARNINGS.filter(([n, v]) => payHist.careerNow(histLib.INDEX.find((x) => x.name === n)?.id ?? '', v)).length >= 8, 'career pay now is missing for too many')
  eq(new Set(PAYROLL_HISTORY.map((r) => r.abbr)).size, 30)
  for (let y = 1991; y <= 2026; y++) eq(PAYROLL_HISTORY.filter((r) => r.year === y).length, y < 1996 ? 27 : y < 2005 ? 29 : 30, `teams in ${y}`)
  ok(PAYROLL_HISTORY.every((r) => r.payroll > 5e6 && r.now >= r.payroll))
  const t = (a, y) => PAYROLL_HISTORY.find((r) => r.abbr === a && r.year === y)
  eq(t('OKC', 1996).team, 'Seattle SuperSonics'); eq(t('CHI', 1998).payroll, 61330670); ok(t('GSW', 2022).payroll !== t('GSW', 2023).payroll, 'the repeated season came back')
})

// ——— Records, milestones and the Record Books ———
const recStore = await import('../lib/records/store.ts'), recBooks = await import('../lib/records/books.ts'), recPort = await import('../lib/records/portfolio.ts'), recEngine = await import('../lib/records/engine.mjs')
const boardsFile = JSON.parse(readFileSync(new URL('../data/records/boards.json', import.meta.url), 'utf8'))
const recTable = (id, o = {}) => recBooks.table(recBooks.boardOf(id), { phase: 0, from: 1947, to: 9999, team: '', ...o }, { pos: '', status: '', age: '', ...o })
const recTop = (id, n, o) => recTable(id, o).slice(0, n).map((r) => histLib.nameOf(r.id))
const recId = (name) => histLib.INDEX.find((p) => p.name === name).id
test('records: famous passes in history land on the right day', () => {
  const on = (name, c, r, p = 0) => recStore.ARCHIVE.events.find((e) => e.id === recId(name) && e.k === 'rank' && e.c === c && e.r === r && e.p === p)
  const a = on('LeBron James', 'pts', 1), b = on('Stephen Curry', 'tp', 1), c = on('Ray Allen', 'tp', 1), d = on('Russell Westbrook', 'td', 1), e = on('LeBron James', 'pts', 1, 1)
  eq([a.d, a.v, b.d, b.v, c.d, d.d, e.d], ['2023-02-07', 38390, '2021-12-14', 2977, '2011-02-10', '2021-05-10', '2017-05-25'])
})
test('records: nothing is announced twice', () => {
  const keys = recStore.EVENTS.map((x) => recStore.eventCard(x).key); eq(keys.length - new Set(keys).size, 0)
  const near = recStore.NEAR.map((u) => recStore.nearCard(u).key); eq(near.length - new Set(near).size, 0)
})
test('records: every card says something, with no holes in the sentence', () => {
  const bad = [...recStore.NEAR.map(recStore.nearCard), ...recStore.EVENTS.map(recStore.eventCard)].filter((c) => !c.name || !c.title || !c.text || /undefined|NaN|null|\[object|1th |2th |3th /.test([c.title, c.text, c.why, ...c.facts.flat(), ...c.peers.flatMap((p) => [p.name, p.note])].join(' ').replace(/1[123]th /g, '')))
  eq(bad.slice(0, 5).map((c) => c.title + ' | ' + c.text + ' | ' + c.why), [])
})
test('records: what is close adds up', () => {
  if (recStore.NOW.through !== histLib.LIVE_ISO) return // yesterday's file was kept; the data check reports it
  for (const u of recStore.NEAR) {
    ok(u.need > 0 && u.have + u.need === u.target && u.games > 0, `${u.id} ${u.c}`)
    if (u.kind === 'rank' && u.p === 0 && u.c !== 'td') { const l = recStore.careerList(u.c, 0), ahead = l.filter((x) => x.id !== u.id && x.value >= u.target).length; eq(ahead, u.r - 1, `${histLib.nameOf(u.id)} ${u.c}`) }
    if (u.kind === 'mile' && u.p === 0) eq(recStore.careerList(u.c, 0).find((x) => x.id === u.id).value, u.have)
  }
})
test('record books: the lists match the published leaders', () => {
  eq(recTop('pts', 3), ['LeBron James', 'Kareem Abdul-Jabbar', 'Karl Malone']); eq(recTop('trb', 2), ['Wilt Chamberlain', 'Bill Russell']); eq(recTop('orb', 1), ['Moses Malone'])
  eq(recTop('rings', 2), ['Bill Russell', 'Sam Jones']); eq(recTable('rings')[0].value, 11); eq(recTop('mvp', 1), ['Kareem Abdul-Jabbar']); eq(recTop('fmvp', 2), ['Michael Jordan', 'LeBron James'])
  eq(recTop('stars', 3), ['LeBron James', 'Kareem Abdul-Jabbar', 'Kobe Bryant']); eq(recTable('stars')[2].value, 18)
  eq(recTable('season-pts')[0].value, 4029); eq(recTable('season-tp')[0].value, 402); eq(recTable('season-ast')[0].value, 1164); eq(recTable('high-pts')[0].value, 100); eq(recTable('high-tp')[0].value, 14)
  eq(recTop('run-x20', 2), ['Shai Gilgeous-Alexander', 'Wilt Chamberlain']); eq(recTable('run-x10')[0].value, 1297); eq(recTable('run-xdd')[0].value, 227); eq(recTable('run-x3')[0].value, 268)
  eq(recTop('young-pts-30000', 1), ['LeBron James']); eq(recTop('fast-pts-20000', 1), ['Wilt Chamberlain']); eq(recTable('fast-pts-20000')[0].value, 499)
  eq(recTop('pts', 4, { team: 'BOS' }), ['John Havlicek', 'Paul Pierce', 'Larry Bird', 'Robert Parish']); eq(recTop('pts', 1, { from: 1991, to: 2000 }), ['Karl Malone'])
})
test('record books: every list is in order, has no repeats, and opens for every kind of game', () => {
  for (const b of recBooks.allBoards()) for (const phase of b.phases) {
    const l = recTable(b.id, { phase }), way = b.low ? 1 : -1
    for (let i = 1; i < l.length; i++) if ((l[i].value - l[i - 1].value) * way < -1e-9 || l[i].rank < l[i - 1].rank) throw new Error(`${b.id} ${phase} row ${i}`)
    if (!b.season && new Set(l.map((r) => r.id)).size !== l.length) throw new Error(`${b.id} repeats a player`)
    if (!phase && !l.length) throw new Error(`${b.id} is empty`)
  }
  eq(boardsFile.map((b) => b[0]), recBooks.allBoards().map((b) => b.id), 'run scripts/build-boards.mjs')
})
test('records: triple-doubles counted by ABO agree with the season files', () => {
  const at = (name) => recStore.count(recId(name), 'td', 0); ok(at('Russell Westbrook') >= 209 && at('Rajon Rondo') === 32, `${at('Russell Westbrook')} ${at('Rajon Rondo')}`)
  for (const [id, r] of recStore.COUNTS) if (r[1]) { const g = histLib.rowsOf(id, 0).filter((x) => x.end >= 2002).reduce((t, x) => t + x.g, 0) + (histLib.LIVE_ROWS.find((x) => x.id === id)?.g ?? 0); if (g >= 700 && Math.abs(g - r[1][0]) > g * 0.03) throw new Error(`${histLib.nameOf(id)}: ${r[1][0]} counted, ${g} on file`) }
})
// ——— Every historical statement opens its list ———
const linkLib = await import('../lib/records/links.ts'), focusLib = await import('../lib/records/focus.ts'), featLib = await import('../lib/records/feats.ts')
const followed = new Map(), follow = (h) => { if (!followed.has(h)) followed.set(h, focusLib.broken(h)); return followed.get(h) }
/** Everything wrong with a statement's links: a phrase that is not in it, a list that does not exist, or a list he is not on. */
const wrong = (where, text, href, marks = []) => [follow(href), ...marks.flatMap(([p, h]) => [text.some((t) => linkLib.pieces(t, marks).some((x) => x.t === p && x.href)) ? null : `“${p}” is not in: ${text.join(' ')}`, follow(h)])].filter(Boolean).map((x) => `${where}: ${x}`)
test('history links: every statement this season, and one in thirty since 2001–02, opens its list at the right player and game', () => {
  const all = recStore.EVENTS.filter((e, i) => e.y === recStore.NOW.season || i % 30 === 0 || ['record', 'tierecord', 'rook', 'rseason', 'age', 'perf', 'season', 'streak'].includes(e.k)).map(recStore.eventCard)
  const cards = [...all, ...recStore.NEAR.map(recStore.nearCard), ...['01-22', '03-02', '04-13', '12-30'].flatMap((d) => recStore.onThisDay(`2026-${d}`, 40))]
  const l = cards.flatMap((c) => wrong(c.title, [c.title, c.text, c.why], c.href, c.marks).concat(follow(c.board) ? [`${c.title}: ${follow(c.board)}`] : [])); eq(l.slice(0, 5), []); ok(cards.length > 900, `${cards.length} cards`)
})
test('history links: stories, team records, greatness, profiles and races open real lists too', async () => {
  const stories = await import('../lib/records/stories.ts'), port = await import('../lib/records/portfolio.ts'), races = await import('../lib/records/races.ts'), post = await import('../lib/records/posters.ts'), one = await import('../lib/records/unique.ts'), bad = []
  for (const s of [...stories.featured(), ...recStore.TEAM_EVENTS.map(stories.teamStory)]) { bad.push(...wrong(s.headline, [s.text, ...s.why], s.list), ...s.stats.flatMap((x) => (x.href ? wrong(s.headline, [], x.href) : []))); for (const [, h] of s.marks) if (follow(h)) bad.push(follow(h)) }
  for (const g of port.greatness()) bad.push(...wrong(g.name, [], g.href), ...wrong(g.name, [], g.nextHref), ...[...g.marks, ...g.pmarks].map(([, h]) => follow(h)).filter(Boolean)), ok(g.points.every((p) => p.startsWith('In the playoffs') || linkLib.pieces(p, g.marks).some((x) => x.href)), g.points.join(' '))
  for (const r of races.recordRaces()) bad.push(...wrong(r.question, [], r.href))
  for (const v of post.POSTER_VIEWS) for (const p of post.posters(v.id)) bad.push(...wrong(p.title, [], p.at))
  for (const u of one.uniques()) bad.push(...wrong(u.title, [], `/record-books?board=one-${u.id}&focus=${u.pid}`))
  const who = ['2544', '201939', '1641705', '201144', '76375', '893', '600013', '1630591', ...histLib.INDEX.filter((_, i) => i % 97 === 0).map((p) => p.id)]
  for (const id of who) { const p = port.portfolio(id); if (!p) continue; for (const x of [...p.ranks, ...p.team, ...p.held, ...p.former]) if (follow(x.href)) bad.push(follow(x.href)); for (const y of port.timeline(id)) for (const i of y.items) if (i.href && follow(i.href)) bad.push(`${i.text}: ${follow(i.href)}`); for (const f of histLib.factsFor(id)) if (f.href && follow(f.href)) bad.push(`${f.title}: ${follow(f.href)}`) }
  eq(bad.slice(0, 5), [])
})
test('history lists: “n games, by u players” is exactly the list it opens', () => {
  let n = 0
  for (const e of recStore.EVENTS) if (e.k === 'game' && e.n !== undefined && (e.y === recStore.NOW.season || n % 5 === 0 || e.n < 3)) { const l = featLib.gamesWith({ min: e.f, kind: '', rookie: false }, 3), before = l.filter((g) => g.date < e.d).length, day = l.filter((g) => g.date <= e.d); n++; ok(e.n >= before && e.n < day.length, `${e.d} ${e.id}: ${e.n + 1} said, ${before} to ${day.length} listed`); ok(l.some((g) => g.id === e.id && g.date === e.d)); if (day.length === e.n + 1) eq(new Set(day.map((g) => g.id)).size, e.u + (e.mine ? 0 : 1), `${e.d} players`) } else n++
  for (const [k, f] of [['p30', { pts: 30 }], ['p40', { pts: 40 }], ['a15', { ast: 15 }], ['r20', { trb: 20 }], ['b5', { blk: 5 }], ['s5', { stl: 5 }]]) for (const p of [0, 1]) eq(featLib.gamesWith({ min: f, kind: '', rookie: false }, p).length, [...recStore.COUNTS.keys()].reduce((t, id) => t + recStore.count(id, k, p), 0), `${k} ${p}`)
  eq(featLib.gamesWith({ min: {}, kind: 'td', rookie: false }, 0).length, [...recStore.COUNTS.keys()].reduce((t, id) => t + recStore.count(id, 'td', 0), 0))
})
test('history lists: the player above, the gap and a mark not reached yet', () => {
  const at = (h) => { const u = new URL(h, 'https://x'), a = focusLib.read((k) => u.searchParams.get(k) ?? undefined), rows = focusLib.rowsFor(a); return focusLib.around(a, rows) }
  const c = at('/record-books?board=pts&focus=76003'); eq(c.next.row.id, '2544'); eq(c.next.need, c.next.row.value - c.row.value + 1); eq(c.ahead, 1); eq(c.behind.row.id, '252')
  const lb = recStore.rankOf('2544', 'pts').value, s = at('/record-books?board=over-pts-99999&focus=2544'); eq([s.row, s.short.need], [null, 99999 - lb])
  eq(focusLib.read((k) => ({ board: 'feat-pts12', focus: '1' })[k]).b.id, 'pts', 'no list is offered when some of its games are not on file'); eq(focusLib.read((k) => ({ board: 'nonsense' })[k]).b.id, 'pts')
  eq(linkLib.pieces('He has 1,239 games and 239 more', [['239', '/a'], ['1,239', '/b']]).filter((x) => x.href), [{ t: '1,239', href: '/b' }, { t: '239', href: '/a' }])
  ok(!/href="\/record-books\?board=[a-z]/.test(readFileSync(resolve(ROOT, 'components/records/record-card.tsx'), 'utf8')), 'cards never carry a hand-made list link')
})
test('records: every player has a place in history and a year-by-year story', () => {
  for (const p of histLib.INDEX) { const t = recPort.timeline(p.id), f = recPort.portfolio(p.id); if (histLib.rowsOf(p.id, 0).length && (!t.length || !f)) throw new Error(p.name); for (const y of t) for (const i of y.items) if (/undefined|NaN/.test(i.text)) throw new Error(`${p.name} ${y.season}: ${i.text}`) }
})
test('records: the engine is steady, and finds a pass, a round number, a tie and a run', () => {
  const run = () => { const m = recEngine.newMemory(); m.career.set('A', { pts: 9990, g: 500 }); m.career.set('B', { pts: 10000, g: 500 }); m.known.add('A'); return recEngine.replay(m, [{ id: 'A', end: 2027, phase: 0, date: '2026-12-01', game: '1', team: 'NYK', opp: 'BOS', min: 30, pts: 25, trb: 1, ast: 1, stl: 0, blk: 0, tp: 0, fg: 9, fga: 15, ft: 7, fta: 7, w: 1 }], { end: 2027, posOf: () => 'G', bornOf: () => null, finals: new Set(), marks: [], minScore: 0, tdList: [] }) }
  const a = run(), l = a.events ?? a; eq(JSON.stringify(l), JSON.stringify(run().events ?? run()))
  ok(l.some((e) => e.k === 'rank' && e.c === 'pts' && e.r === 1 && e.v === 10015), 'pass'); ok(l.some((e) => e.k === 'mile' && e.m === 10000), 'round number')
})
test('records: Witnessing Greatness ranks by rule and only current players', () => {
  const l = recPort.greatness(); eq(l.length, 12); ok(l.every((g) => histLib.playerOf(g.id).active && g.points.length && !/undefined/.test(JSON.stringify(g)))); ok(l.every((g, i) => !i || l[i - 1].score >= g.score))
})

// ——— History Being Made ———
const storyLib = await import('../lib/records/stories.ts'), mediaLib = await import('../lib/media-feeds.mjs'), rareLib = await import('../lib/records/rare.mjs')
test('stories: every one is complete, true today and appears once', () => {
  const l = storyLib.featured(); ok(l.length >= 3, `${l.length} stories`); eq(new Set(l.map((s) => s.key)).size, l.length); eq(new Set(l.map((s) => s.id || s.team)).size, l.length)
  for (const s of l) { ok(s.headline && s.text && s.stats.length && s.sources.length && s.why.length, s.key); if (/undefined|NaN|null|\[object/.test(JSON.stringify({ ...s, table: 0, before: 0, with: 0, video: 0, posts: 0 }))) throw new Error(s.headline); for (const x of s.sources) ok(new URL(x.url).protocol === 'https:') }
})
const dailyLib = await import('../lib/records/daily.ts')
test('daily stories: only that day, from the NBA channel, the box scores or the final scores', () => {
  eq(dailyLib.calm('Victor Wembanyama MAKES CHRISTMAS HISTORY with 41 PTS & 13 REB 🚨 | December 25, 2026'), 'Victor Wembanyama Makes Christmas History'); eq(dailyLib.calm('Cooper Flagg BECOMES THE YOUNGEST PLAYER EVER to Record'), 'Cooper Flagg Becomes the Youngest Player Ever to Record')
  eq(dailyLib.dayOf({ title: 'x', at: '2026-12-26T06:30:00Z' }), '2026-12-25'); eq(dailyLib.dayOf({ title: 'x', at: '2026-12-26T20:30:00Z' }), '2026-12-26'); eq(dailyLib.playerIn('LeBron James & Bronny MAKE HISTORY').name, 'LeBron James'); eq(dailyLib.playerIn('Nobody here'), null)
  const v = (title, source = 'NBA') => ({ v: 'aaaaaaaaaaa', title, at: '2026-12-25T22:00:00Z', source }), side = (tricode, name, score) => ({ tricode, name, score, periods: [], wins: 0, losses: 0 })
  ok(!dailyLib.isFeat(v('Jayson Tatum makes history', 'ESPN')) && !dailyLib.isFeat(v('Top 10 plays in history')) && !dailyLib.isFeat(v('HEAT at CELTICS | FULL GAME HIGHLIGHTS | December 25, 2026')))
  const g = [{ gameId: '1', date: '2027-03-01', status: 'final', home: side('BOS', 'Boston Celtics', 100), away: side('MIA', 'Miami Heat', 90) }, { gameId: '2', date: '2027-03-01', status: 'final', home: side('DEN', 'Denver Nuggets', 99), away: side('UTA', 'Utah Jazz', 98) }]
  const d = dailyLib.daily('2027-03-02', [{ ...v('Jayson Tatum MAKES CELTICS HISTORY with 60 PTS | March 1, 2027'), at: '2027-03-02T02:00:00Z' }], g)
  eq(d.date, '2027-03-01'); eq(d.stories.map((s) => s.headline), ['Jayson Tatum Makes Celtics History', 'Nuggets beat the Jazz, 99–98'])
  const now = dailyLib.daily('2026-12-23', [], JSON.parse(readFileSync(resolve(ROOT, 'data/feeds/games.json'), 'utf8')).games.map((x) => ({ ...x, gameId: x.id, status: x.state }))); eq(now.date, '2026-12-23'); ok(now.stories.length >= 3 && now.stories.every((s) => s.date === '2026-12-23' && s.sources.length && s.stats.length))
})
test('stories: Harden and LeBron, and who stood in both top tens before them', () => {
  const past = storyLib.onceInBoth(10, ['pts', 'ast']); for (const n of ['Oscar Robertson', 'Jerry West', 'John Havlicek']) ok(past.has(recId(n)), n); ok(!past.has(recId('John Stockton')))
  const l = recStore.careerList('ast'), at = l.findIndex((x) => x.id === recId('James Harden')) + 1
  if (at === 10) { const e = { k: 'rank', c: 'ast', p: 0, id: recId('James Harden'), r: 10, n: 1 }, c = storyLib.comboOf(e); eq([c.level, ...c.members.map((x) => histLib.nameOf(x))], [10, 'LeBron James', 'James Harden']) }
})
test('stories: only the league can announce a feat early, and box scores then take over', () => {
  for (const e of storyLib.EARLY) { ok(e.d > recStore.NOW.through); ok(new URL(e.src).hostname.endsWith('nba.com')) }
})
test('media: feeds are read, matched to the right game, and never to another', () => {
  const xml = '<feed><title>x</title><author><name>NBA</name></author><entry><yt:videoId>a0H09IPIdjo</yt:videoId><title>CAVALIERS at WIZARDS | FULL GAME HIGHLIGHTS | December 23, 2026</title><published>2026-12-24T02:42:57+00:00</published></entry><entry><yt:videoId>bad</yt:videoId><title>x</title><published>2026-12-24T02:42:57+00:00</published></entry></feed>'
  const items = mediaLib.parseFeed(xml, mediaLib.FEEDS[0]); eq(items.length, 1); eq(mediaLib.gameOf(items[0].title), { away: 'cavaliers', home: 'wizards', date: '2026-12-23' })
  eq(mediaLib.videoFor(items, { name: 'James Harden', date: '2026-12-23', teams: ['Cavaliers', 'Wizards'] }).v, 'a0H09IPIdjo')
  eq(mediaLib.videoFor(items, { name: 'James Harden', date: '2026-12-22', teams: ['Cavaliers', 'Wizards'] }), null); eq(mediaLib.videoFor(items, { name: 'X', date: '2026-12-23', teams: ['Cavaliers', 'Heat'] }), null)
  let threw = false; try { mediaLib.parseFeed(xml.replace('NBA</name>', 'Someone</name>'), mediaLib.FEEDS[0]) } catch { threw = true } ok(threw, 'a feed from another channel is refused')
})
test('media: only Threads and Instagram posts can be embedded, at their own address', () => {
  eq(storyLib.embedOf('https://www.instagram.com/p/ABC_1-x/'), 'https://www.instagram.com/p/ABC_1-x/embed/captioned/'); eq(storyLib.embedOf('https://www.instagram.com/basketballforever/reel/ABC/'), 'https://www.instagram.com/reel/ABC/embed/captioned/')
  for (const u of ['https://evil.com/p/ABC/', 'https://www.instagram.com.evil.com/p/ABC/', 'javascript:alert(1)', 'https://www.instagram.com/p/ABC/?x=<script>']) eq(storyLib.embedOf(u), null)
})
test('rare feats: known marks since 2001–02', () => {
  const m = JSON.parse(readFileSync(new URL('../data/records/rare.json', import.meta.url), 'utf8')).mem, who = (x) => histLib.nameOf(x[0])
  eq([who(m.rookie.pts[0]), m.rookie.pts[0][1]], ['Brandon Jennings', 55]); eq([who(m.old.pts60), m.old.pts60[2]], ['Kobe Bryant', '2016-04-13']); eq(who(m.young.pts60), 'Devin Booker')
  eq(m.team.pts[0].slice(0, 2), ['SAC', 176]); eq(m.team.margin[0].slice(0, 2), ['MEM', 73]); eq(m.team.streak[0].slice(0, 2), ['MIA', 27]); eq(m.perfect[0][1], 14)
})
test('rare feats: a rookie high, a youngest mark and a perfect night are found', () => {
  const m = rareLib.newRare(), line = (id, pts, fg, fga) => ({ id, end: 2027, phase: 0, date: '2026-12-01', game: '1', team: 'NYK', opp: 'BOS', min: 30, pts, trb: 5, ast: 1, stl: 0, blk: 0, tp: 0, fg, fga }), tops = { pts: [], trb: [], ast: [], stl: [], blk: [], tp: [] }
  m.young.pts40 = ['Z', 21, '2010-01-01']; const e = rareLib.rare(m, [line('A', 42, 14, 14)], { end: 2027, first: () => 2027, born: () => '2007-01-01', rookieTops: tops }).events
  eq(e.map((x) => x.k).sort(), ['age', 'perf', 'rook'])
})

const mixLib = await import('../lib/records/mix.mjs')
test('combined feats: the youngest, and who did it first for a team, are found for anyone', () => {
  const L = (id, date, team, o) => ({ id, end: 2027, phase: 0, date, team, opp: 'BOS', min: 36, pts: 0, trb: 0, ast: 0, stl: 0, blk: 0, tp: 0, ft: 0, fg: 10, fga: 20, ...o }), big = { pts: 41, trb: 7, ast: 15 }, born = (id) => (id === 'N' ? null : id === 'Y' ? '2006-12-21' : '1998-01-01')
  const past = ['A', 'B', 'C', 'D', 'E'].map((id, i) => L(id, `2020-01-0${i + 1}`, i ? 'NYK' : 'DAL', big)), run = (before, l) => { const m = mixLib.newMix(); mixLib.mix(m, before, { end: 2020, born, quiet: true }); return mixLib.mix(m, l, { end: 2027, born }) }
  const [e] = run(past, [L('Y', '2026-12-26', 'DAL', big)]); eq([e.k, mixLib.mixId(e.f), e.m, e.q[0][0], e.tr, e.tq, e.n, e.u], ['mix', 'pts40-ast15', 0, 'A', 2, [['A', 1]], 5, 6])
  eq(run(past.slice(0, 4), [L('Y', '2026-12-26', 'DAL', big)]), [], 'four players are too few for a mark to mean something')
  eq(run([...past, L('N', '2021-01-01', 'NYK', big)], [L('Y', '2026-12-26', 'DAL', big)]).map((x) => x.m), [undefined], 'an unknown birthday means no age claim')
  eq(run([...past, L('Y', '2026-12-20', 'DAL', big)], [L('Y', '2026-12-26', 'DAL', big)]), [], 'a second time is not news')
  ok(mixLib.feats(L('Q', '', '', { pts: 20, trb: 10, ast: 9 })).length === 0, 'a feat the files cannot hold in full is never offered')
})
test('combined feats: every claim agrees with the games on file, and Flagg’s 41 and 15 is picked up', () => {
  const l = recStore.EVENTS.filter((e) => e.k === 'mix' && !e.src); ok(l.length > 900, `${l.length}`)
  for (const [i, e] of l.entries()) {
    if (i % 9 && e.y !== recStore.NOW.season) continue
    const g = featLib.gamesWith({ min: e.f, kind: '', rookie: false }, 3).filter((x) => x.date < e.d), age = (x) => Date.parse(x.date) - Date.parse(histLib.bioOf(x.id).born), mine = Date.parse(e.d) - Date.parse(histLib.bioOf(e.id)?.born)
    ok(e.n >= g.length, `${e.d} ${e.id}: ${e.n} said, ${g.length} on file`)
    if (e.m === 0) ok(g.every((x) => age(x) > mine), `${e.d} ${e.id} is not the youngest`); if (e.m === 1) ok(g.every((x) => age(x) < mine), `${e.d} ${e.id} is not the oldest`)
    if (e.tr) eq([...new Set(g.filter((x) => x.team === e.t).map((x) => x.id))].sort(), e.tq.map((x) => x[0]).sort(), `${e.d} ${e.id} for ${e.t}`)
  }
  const mem = mixLib.newMix(), born = (id) => histLib.bioOf(id)?.born ?? null; mixLib.mix(mem, featLib.LISTED.filter((g) => g.date < '2026-12-26').map((g) => ({ ...g })), { end: 2027, born, quiet: true })
  const [e] = mixLib.mix(mem, [{ id: '1642843', end: 2027, phase: 0, date: '2026-12-26', team: 'DAL', opp: 'PHX', min: 38, pts: 41, trb: 7, ast: 15, stl: 1, blk: 1, tp: 0, ft: 15, fg: 13, fga: 23 }], { end: 2027, born }); const c = recStore.eventCard(e)
  eq([mixLib.mixId(e.f), e.m, e.tr, e.tq], ['pts40-ast15', 0, 2, [['1629029', 2]]]); eq(c.title, 'Cooper Flagg is the youngest player in NBA history with 40+ points and 15+ assists in a game'); ok(c.why.includes('He joins Luka Dončić (twice) as the only Mavericks players to do it.'), c.why)
})

const posterLib = await import('../lib/records/posters.ts')
test('posters: every all-time top 50 is ranked, complete and agrees with its Record Book', () => {
  for (const v of posterLib.POSTER_VIEWS) for (const p of posterLib.posters(v.id)) {
    const full = recBooks.table(recBooks.boardOf(p.id), { phase: v.phase, from: 1947, to: histLib.THROUGH, team: '' }, { pos: '', status: '', age: '' })
    const all = [...p.rows, ...p.more], deep = p.id === 'td' ? full.length : v.phase && ['stl', 'blk'].includes(p.id) ? 25 : 50; eq([p.rows.length, all.length], [10, deep], p.id); eq(all.map((r) => [r.id, r.value]), full.slice(0, deep).map((r) => [r.id, r.show])); eq(p.rows.map((r) => [r.id, r.value]), full.slice(0, 10).map((r) => [r.id, r.show])); ok(p.rows.every((r, i) => !i || r.rank >= p.rows[i - 1].rank)); ok(p.rows.some((r) => r.id === p.star.id && r.end === p.star.end), 'the face is on the list')
    ok(!['dd', 'w'].includes(p.id) && !(v.phase && p.id === 'td'), 'no list that starts in 2001–02 is called all-time')
  }
  eq(posterLib.posters('career', ['pts'])[0].rows[1], { id: '76003', end: null, rank: 2, name: 'Kareem Abdul-Jabbar', value: '38,387', sub: '', active: false })
})
test('playoff steals and blocks missing from 1973–74 to 1976–77 are never zeros', () => {
  const kareem = histLib.rowsOf('76003', 1); eq(kareem.find((r) => r.end === 1974).blk, null); eq(kareem.find((r) => r.end === 1978).stl, 2)
  const l = histLib.leaders({ ...histLib.defaults, phase: 1, stat: 'blk', to: histLib.LAST }).slice(0, 3); eq(l.map((r) => [histLib.nameOf(r.id), r.value]), [['Tim Duncan', 568], ['Kareem Abdul-Jabbar', 476], ['Hakeem Olajuwon', 472]])
  const both = recBooks.table(recBooks.boardOf('blk'), { phase: 3, from: 1947, to: histLib.THROUGH, team: '' }, { pos: '', status: '', age: '' }); eq(both.find((r) => r.id === '76003').value, 3189 + 476)
})

const noteLib = await import('../lib/league/store.ts')
const raceLib = await import('../lib/records/races.ts'), uniqueLib = await import('../lib/records/unique.ts')
test('races: chances are sensible, goals are ahead of him and the numbers add up', () => {
  for (const r of raceLib.recordRaces()) {
    ok(r.chance >= 0 && r.chance <= 1, r.key); ok(r.need === r.mark - r.have && r.need > 0, r.key); ok(r.have <= r.low && r.low <= r.likely && r.likely <= r.high, r.key)
    eq(r.have, recStore.careerList({ points: 'pts', assists: 'ast', rebounds: 'trb', steals: 'stl', blocks: 'blk', 'three-pointers': 'tp' }[r.stat]).find((x) => x.id === r.id).value)
    ok(!/undefined|NaN/.test(JSON.stringify(r)), r.key)
  }
  const n = new Map(); for (const r of raceLib.recordRaces()) n.set(r.id, (n.get(r.id) ?? 0) + 1); ok([...n.values()].every((x) => x <= 2))
  eq([0, 0.07, 0.58, 0.99].map(raceLib.sayChance), ['Under 3%', 'About 5%', 'About 60%', 'Over 97%'])
})
test('an injury note goes away once the player has played again', () => { ok(noteLib.LEAGUE_ROWS.every((r) => !r.injury || !r.last || r.last <= r.injury.updated)) })
test('award races: real players, and nothing missing in the words', () => { for (const a of raceLib.awardRaces()) { ok(a.contenders.length >= 2 && a.question.endsWith('?')); ok(!/undefined|NaN/.test(JSON.stringify(a)), a.id); eq(new Set(a.contenders.map((c) => c.id)).size, a.contenders.length) } })
test('one of a kind: known seasons are found, and each has one player', () => {
  const l = uniqueLib.uniques(), who = (id) => { const u = l.find((x) => x.id === id); return u && [u.name, u.season] }
  eq(who('p40'), ['Wilt Chamberlain', '1961–62']); eq(who('stl35'), ['Alvin Robertson', '1985–86']); eq(who('blk5'), ['Mark Eaton', '1984–85']); eq(who('small10')?.[0], 'Muggsy Bogues'); ok(!/undefined|NaN/.test(JSON.stringify(l)))
})

const T = await import('../lib/trades/data.ts'), TV = await import('../lib/trades/view.ts'), TS = await import('../lib/trades/situations.ts'), TF = await import('../lib/trades/feed.mjs'), TE = await import('../lib/trades/engine.ts'), TD = await import('../lib/trades/day.ts')
test('usage rate is on file for nearly every player this season', () => { const l = noteLib.LEAGUE_ROWS.filter((r) => r.g >= 5 && r.poss); ok(l.length > 300); ok(l.filter((r) => typeof r.usg === 'number' && r.usg > 2 && r.usg < 50).length / l.length > 0.95) })
test('trades: situations have dated, linked sources and real players', () => {
  eq(new Set(TS.SITUATIONS.map((s) => s.slug)).size, TS.SITUATIONS.length)
  for (const s of TS.SITUATIONS) {
    eq(s.players.length, s.ids.length); ok(s.timeline.length >= 1 && s.history.length >= 1, s.slug)
    s.timeline.forEach((m, i) => { ok(/^https:\/\//.test(m.source.url) && m.source.label && ['Official', 'Reported'].includes(m.kind), s.slug); ok(!i || m.date >= s.timeline[i - 1].date, s.slug + ' order'); ok(m.date <= s.reviewed, s.slug); ok(new URL(m.source.url).pathname.length > 1, s.slug + ' links to a front page'); ok(!m.status || TS.STATUSES.includes(m.status)) })
    for (const [t, x] of Object.entries({ ...s.interest, ...s.denied })) ok(T.clubs.has(t) && t !== s.team && /^https:/.test(x.source.url), s.slug + t)
    for (const h of s.history) ok(TV.caseView(h).player.length, h)
  }
})
test('trades: every published idea passes the rules, and every score is 0 to 100 with a reason', () => {
  for (const s of TV.OPEN()) {
    const p = TV.planFor(s)
    for (const o of [...p.team, ...p.player]) { ok(o.score.total >= 0 && o.score.total <= 100 && o.score.parts.every((x) => x.score >= 0 && x.score <= 100 && x.why), s.slug + o.id); ok(o.pros.length && o.cons.length, o.id) }
    for (const d of p.best) if (d.idea) { ok(d.idea.result.ok && T.run(d.idea.legs).ok, s.slug + d.team); ok(!d.idea.legs.some((l) => l.out.some((id) => T.get(id).blocked)), 'blocked player offered'); eq(!!d.reported, !!s.interest[d.team]) }
    ok(!/undefined|NaN|Infinity/.test(JSON.stringify([p, TV.impactOf(s.ids[0])])), s.slug)
  }
})
test('trade rules: aprons, minimum deals, combining, roster size, blocked players and the deadline', () => {
  const P = (id, team, salary, o = {}) => ({ ...T.ASSETS[0], id, name: id, team, salary, later: [], blocked: null, alone: null, ...o }), L = T.LINES
  const all = [P('big', 'A', 40e6), P('two', 'A', 20e6), P('new', 'A', 20e6, { alone: 'February 10' }), P('ext', 'A', 20e6, { blocked: 'He signed an extension.' }), P('b41', 'B', 41e6), P('b39', 'B', 39e6), P('min', 'B', 2.4e6)], g = (id) => all.find((x) => x.id === id)
  const club = (team, payroll, n = 14) => ({ ...T.CLUBS[0], team, payroll, hardCap: null, ids: [...all.filter((x) => x.team === team).map((x) => x.id), ...Array.from({ length: n - all.filter((x) => x.team === team).length }, (_, i) => T.ASSETS[i + 5].id)] }), look = (id) => g(id) ?? T.get(id), leg = (pay, out, inn, day = '2026-12-24', n = 14) => TE.checkLeg({ team: 'A', out, in: inn }, club('A', pay, n), look, L, day, T.DEADLINE).ok
  ok(!leg(L.apron1 + 5e6, ['big'], ['b41'])); ok(leg(L.apron1 + 5e6, ['big'], ['b39'])); ok(leg(L.tax - 20e6, ['big'], ['b41']))
  ok(leg(L.apron2 - 6e6, ['two', 'big'], ['b41'])); ok(!leg(L.apron2 + 30e6, ['two', 'big'], ['b41'])); ok(!leg(L.tax + 1e6, ['two', 'new'], ['b39']))
  ok(!leg(L.tax, ['ext'], ['min'])); ok(!leg(L.tax, ['big'], ['b39'], '2027-02-12')); ok(!leg(L.tax, [], ['min'], '2026-12-24', 15))
})
test('trades: a story marked minor is listed last', () => { const l = TV.ordered(), i = l.findIndex((s) => s.minor); ok(i < 0 || l.slice(i).every((s) => s.minor)) })
test('trades: a rank never goes past the last team', () => { eq(T.rankOfNet(-99), T.NETS.length); eq(T.rankOfNet(99), 1) })
test('trade news: only trade headlines, only the feed\'s own links, full names or rare last names', () => {
  const f = { name: 'X', host: /(^|\.)x\.com$/ }, item = (t, u) => `<item><title>${t}</title><link>${u}</link><pubDate>Thu, 24 Dec 2026 23:30:00 GMT</pubDate></item>`
  const l = TF.parse(item('Kings shopping Zach LaVine', 'https://x.com/a?utm=1') + item('Zach LaVine trade', 'https://evil.com/a') + item('Zach LaVine trade', 'javascript:alert(1)'), f); eq(l.length, 1); eq(l[0].url, 'https://x.com/a')
  const m = TF.match([...l, { ...l[0], title: 'Zach LaVine scores 30' }, { ...l[0], title: 'Jimmy Smith wants a trade' }], [['1', 'Zach LaVine'], ['2', 'Adam Smith'], ['3', 'Bo Smith']]); eq(m.length, 1); eq(m[0].players, ['1'])
  eq(TF.tagOf('Five trade ideas for LaVine'), null); eq(TF.tagOf('LaVine requests trade'), 'Trade requested'); eq(TD.etDay('2026-12-25T02:00:00Z'), '2026-12-24')
})

const TVotes = await import('../lib/trades/votes.ts')
test('Ask ABO: every list an answer opens exists, holds its player and shows the same number', () => {
  const bad = []; let prev = null, n = 0
  const more = [['most points in 2015-16'], ['highest scoring average in the 1990s'], ['Lakers all-time leading scorer'], ['players who averaged 30 points'], ['LeBron James career'], ['Michael Jordan vs LeBron James'], ['What makes Kevin Garnett unique?'], ['most All-Star selections'], ['who won MVP in 2005']]
  for (const [q, , , next] of [...QUESTIONS, ...more]) {
    const a = ask(q, next ? prev : null); prev = a.context
    const cells = a.blocks.flatMap((b) => (b.type === 'table' ? b.rows.flatMap((r) => Object.entries(r.to ?? {}).map(([i, h]) => [h, r.cells[i]])) : b.type === 'facts' ? b.items.filter((i) => i[2]).map((i) => [i[2], null]) : []))
    for (const [t, h] of a.marks ?? []) { cells.push([h, null]); if (!a.text.includes(t)) bad.push(`${q}: “${t}” is not in the text`) }
    if (a.proof) cells.push([a.proof.href, null])
    for (const [h, v] of cells) {
      n++; const e = follow(h); if (e) { bad.push(`${q}: ${e}`); continue }
      if (typeof v !== 'number' || h.includes('combo-') && q.includes('fewer')) continue
      const { a: at, rows } = focusLib.opened(h), r = rows[focusLib.locate(rows, at)]
      if (r && a.context.plan.topic !== 'rare' && Math.abs(r.value - v) > 0.0501) bad.push(`${q}: answer ${v}, list ${r.value} (${h})`)
    }
  }
  eq(bad.slice(0, 8), []); ok(n > 1500, `${n} links`)
  eq([ask('most career points').proof.href, ask('who won MVP in 2005').proof.href, ask('most 40-point games').proof.href], ['/record-books?board=pts', '/record-books?board=mvp&focus=959', '/record-books?board=p40'])
  ok(ask('players who averaged 30 points').coverage.includes('does not round'), 'a count that differs from the list says why')
  eq([ask('highest paid players').proof, ask('NBA standings').proof, ask('players who averaged 40 points').proof ?? null].map((x) => x ?? null), [null, null, null], 'no list is offered where none exists')
})
test('franchise totals: players who spent whole seasons with one team match their official totals', () => {
  const row = (t, id) => recStore.TEAM_TOTALS[t].find((r) => String(r[0]) === id), i = (k) => recStore.TEAM_KEYS.indexOf(k)
  eq([row('LAL', '977')[i('pts')], row('LAL', '977')[i('g')]], [33643, 1346], 'Kobe Bryant')
  const sum = (id, k) => archiveOf(id, 0).reduce((t, r) => t + (r[k] ?? 0), 0)
  for (const [t, id] of [['SAS', '1495'], ['DAL', '1717'], ['BOS', '1449'], ['MIA', '2617']]) for (const k of ['pts', 'trb', 'ast', 'g']) eq(row(t, id)[i(k)], sum(id, k), `${id} ${k}`)
})
const awLists = await import('../lib/awards/lists.ts'), awLines = await import('../lib/awards/lines.ts'), newsPast = await import('../lib/news/history.ts'), newsStore = await import('../lib/news/store.ts'), awCases = await import('../lib/awards/cases.ts')
test('awards: every award list agrees with the winners on the page, and every link finds its player', () => {
  const bad = []; let n = 0
  for (const [a, l] of Object.entries(awLists.AWARD_LIST)) for (const first of a.startsWith('all-') ? [false, true] : [false]) {
    const rows = focusLib.opened(awLists.awardHref(a, undefined, first)).rows, by = new Map(rows.map((r) => [r.id, r.value])), t = mostWins(AWARD_WINNERS[a]).filter((x) => x.id && (!first || x.tiers[1]))
    if (rows.length !== t.length) bad.push(`${a}${first ? ' first' : ''}: ${rows.length} listed, ${t.length} on the page`)
    for (const x of t) { n++; if (by.get(x.id) !== (first ? x.tiers[1] : x.count)) bad.push(`${a} ${x.name}: list ${by.get(x.id)}, page ${x.count}`); if (awLists.wonIn(a, x.id).length !== x.count) bad.push(`${a} ${x.name}: count`) }
    for (const x of t.slice(0, 12)) { const e = follow(awLists.awardHref(a, x.id, first)); if (e) bad.push(e) }
    ok(l.title && l.one && l.many)
  }
  eq(bad.slice(0, 8), []); ok(n > 1000, `${n} players`)
  eq([awLists.awardHref('coy', undefined), awLists.awardHref('mvp', ''), awLists.wonText('mvp', '2544').text, awLists.wonText('mvp', '1')], [null, null, '4 MVP awards', null])
})
test('awards and news: averages, stories and candidates open lists that hold them', () => {
  const bad = [], lines = awLines.voteLines(); let n = 0
  for (const [k, v] of Object.entries(lines)) { const [id, y] = k.split('|'); if (Number(id) % 7) continue; for (const c of v) { n++; const e = follow(linkLib.listHref({ board: awLines.LINE_BOARDS[c], focus: id, y: Number(y) })); if (e) bad.push(e) } }
  for (const s of newsStore.STORIES) for (const p of newsPast.pastOf(s)) { n++; const e = follow(p.href); if (e) bad.push(`${s.title}: ${e}`); if (!s.players.some((x) => x.id === p.id)) bad.push(`${s.title}: ${p.name} is not in it`) }
  for (const r of Object.keys(awCases.AWARD_DATA.races)) if (awCases.isPlayer(r)) for (const c of awCases.raceOf(r).list) { const h = awLists.wonText(r === 'apoy' ? 'mvp' : r, c.key); if (h) { n++; const e = follow(h.href); if (e) bad.push(e) } }
  eq(bad.slice(0, 8), []); ok(n > 60, `${n} links`); eq(lines['201939|2016'], 'pra', 'Stephen Curry in 2015–16')
})
const nightLib = await import('./night.mjs'), hlLib = await import('../lib/feeds/highlightly.mjs')
test('game night: a finished game is filled in only when every line adds up to the final score', () => {
  const side = (t, id, pts) => ({ team: { id }, boxScores: Array.from({ length: 5 }, (_, i) => ({ player: { id: i, name: `${t} P${i}` }, statistics: Object.entries({ 'Total Minutes Played': 48, 'Total Points Scored': pts[i], 'Successful Field Goals': pts[i] / 2, 'Total Field Goals': 20, 'Successful 3PT Field Goals': 0, 'Total 3PT Field Goals': 0, 'Successful Free Throws': 0, 'Total Free Throws': 0, 'Total Rebounds': 5, 'Total Offensive Rebounds': 1, 'Total Defensive Rebounds': 4, 'Total Assists': 3, 'Total Turnovers': 1, 'Total Steals': 1, 'Total Blocks': 0, 'Total Fouls': 2, 'Plus Minus': 0 }).map(([name, value]) => ({ name, value })) })) })
  const [m] = hlLib.hlMatches({ data: [{ id: 9, date: '2026-12-27T01:00:00Z', state: { description: 'Finished' }, homeTeam: { id: 1, abbreviation: 'DAL' }, awayTeam: { id: 2, abbreviation: 'NY' } }] }); eq([m.home.team, m.away.team], ['DAL', 'NYK'])
  const json = [side('DAL', 1, [30, 20, 20, 20, 20]), side('NYK', 2, [20, 20, 20, 20, 20])], l = hlLib.hlLines(json, m), g = { id: '7', date: '2026-12-26', state: 'final', postseason: false, stage: null, startUtc: '2026-12-27T01:00:00Z', home: { tricode: 'DAL', score: 110 }, away: { tricode: 'NYK', score: 100 } }
  eq(nightLib.flaw(l, g), null); ok(nightLib.flaw(l, { ...g, home: { tricode: 'DAL', score: 111 } }).includes('110 points')); ok(nightLib.flaw(l.map((x, i) => (i ? x : { ...x, stl: null })), g).includes('does not add up'), 'a missing number is never filled in')
  const head = ['game_id', 'season_type', 'game_date', 'athlete_id', 'athlete_display_name', 'team_abbreviation', 'opponent_team_abbreviation', 'team_score', 'starter', 'points'], who = (x) => (x.name === 'NYK P4' ? null : { id: '5', name: `${x.name}, Jr.`, pos: 'G' }), r = nightLib.asRows(head, l, g, who)
  eq([r.rows.length, r.lost, r.rows[0]], [9, ['NYK P4'], 'hl-7,2,2026-12-26,5,"DAL P0, Jr.",DAL,NYK,110,,30'])
  const now = Date.parse('2026-12-27T06:00:00Z'), next = { ...g, id: '8', state: 'scheduled', startUtc: '2026-12-27T08:00:00Z' }, p = nightLib.plan({ games: [g, next] }, [], () => false, now)
  eq([p.need.length, p.fresh.length, p.ahead], [1, 1, 1]); eq(nightLib.plan({ games: [g] }, [{ date: g.date, team: 'NYK', opp: 'DAL' }], () => false, now).need, [], 'the open file comes first'); eq(nightLib.plan({ games: [g] }, [], () => true, now).fresh, [])
})
test('votes: only open questions, real answers and random voter numbers are accepted', () => {
  const s = TV.OPEN()[0]; if (s) { const v = TVotes.validVote; for (const o of TV.planFor(s).team) ok(v(`solution-${s.slug}`, o.id), o.id); ok(v(`trade-${s.slug}`, 'none') && v(`trade-${s.slug}`, 'BOS') && !v(`trade-${s.slug}`, s.team) && !v(`trade-${s.slug}`, 'XXX') && !v(`solution-${s.slug}`, 'BOS')) }
  ok(!TVotes.validVote('solution-nobody') && !TVotes.validVote("solution-x'; drop table") && !TVotes.validVote(null)); ok(!TVotes.validVoter('1') && TVotes.validVoter('3b241101-e2bb-4255-8caf-4136c566a962')); eq(TVotes.votesReady(), false)
})

const HD = await import('../lib/holiday/holidays.ts'), HG = await import('../lib/holiday/games.ts')
test('holiday home page: each one starts and ends by itself, and lead, recap and score updates hold', () => {
  const on = (d) => HD.holidayOn(d)?.key ?? null
  eq(['2026-12-24', '2026-12-25', '2026-12-28', '2026-12-29', '2026-12-31', '2027-01-01', '2027-01-02'].map(on), [null, null, null, 'new-year', 'new-year', 'new-year', null])
  eq(HD.holidayFor('2026-12-25', 'new-year').key, 'new-year'); eq(HD.holidayFor('2027-03-01', 'x'), null); eq(HD.holidayFor('2026-12-26', 'christmas'), null)
  ok(!/merry/i.test(JSON.stringify(HD.HOLIDAYS)))
  const feed = JSON.parse(readFileSync(resolve(ROOT, 'data/feeds/games.json'), 'utf8')).games
  for (const [day, l] of Object.entries(HD.STORIES)) for (const k of Object.keys(l)) ok(feed.some((g) => g.date === day && `${g.away.tricode}-${g.home.tricode}` === k), k)
  for (const h of HD.HOLIDAYS) { const l = new Set(feed.filter((g) => g.date === h.day).map((g) => `${g.away.tricode}-${g.home.tricode}`)); ok(l.size, h.key); for (const k of Object.keys(h.games)) ok(l.has(k), k) }
  const side = (name, score, periods) => ({ tricode: name, name, score, periods, wins: null, losses: null }), g = (id, status, a = 0, b = 0, p = [[], []]) => ({ gameId: id, status, statusText: '', startUtc: '2026-12-25T17:00:00Z', period: 4, clock: null, away: side('San Antonio Spurs', a, p[0]), home: side('New York Knicks', b, p[1]) })
  eq(HG.recap(g('1', 'final', 93, 91, [[21, 33, 14, 25], [18, 24, 19, 30]])), 'The Spurs won by 2. Their best quarter was the second, 33–24.')
  eq(HG.recap(g('1', 'live', 93, 91)), null); eq(HG.leadOf([g('1', 'final'), g('2', 'scheduled'), g('3', 'live')]).gameId, '3'); eq(HG.leadOf([g('1', 'final'), g('2', 'scheduled')]).gameId, '2')
  eq(HG.overlay([g('1', 'final', 9), g('2', 'scheduled')], [g('1', 'live', 5), g('2', 'live', 3)]).map((x) => x.away.score), [9, 3])
  // After midnight: the day's list no longer has last night's game, but its final score must still replace a copy saved mid-game.
  eq(HG.overlay([g('1', 'live', 80, 80)], HG.answered({ games: [g('2', 'scheduled')], recent: [g('1', 'final', 114, 107), g('2', 'scheduled')] })).map((x) => [x.status, x.away.score, x.home.score]), [['final', 114, 107]])
  eq(HG.answered(null), []); eq(HG.answered({ games: [g('1', 'live')] }).length, 1)
})

const HT = await import('../lib/highlights/types.ts')
test('highlights: reels match one game by teams and game date, and only from the NBA', () => {
  const r = mediaLib.reels([{ v: 'aaaaaaaaaaa', title: 'EXTENDED: SPURS at KNICKS | FULL GAME HIGHLIGHTS | December 25, 2026', at: '2026-12-25T21:27:18Z', source: 'NBA' }, { v: 'bbbbbbbbbbb', title: 'SPURS at KNICKS | FULL GAME HIGHLIGHTS | December 25, 2026', at: '2026-12-26T06:16:10Z', source: 'NBA' }, { v: 'ccccccccccc', title: 'HEAT at CELTICS | FULL GAME HIGHLIGHTS | December 25, 2026', at: '2026-12-25T22:16:10Z', source: 'ESPN' }, { v: 'ddddddddddd', title: 'Wembanyama 41 PTS', at: '2026-12-25T22:16:10Z', source: 'NBA' }])
  eq(r.length, 2); const g = { date: '2026-12-25', away: 'Spurs', home: 'Knicks' }
  eq(mediaLib.reelFor(r, g).v, 'bbbbbbbbbbb', 'uploaded the next day, still the right game day'); eq(mediaLib.reelFor(r, g, true).v, 'aaaaaaaaaaa'); eq(mediaLib.reelFor(r, { ...g, date: '2026-12-26' }), null); eq(mediaLib.reelFor(r, { ...g, home: 'Celtics' }), null)
  const s = (video, status = 'final') => ({ video, status }), v = { id: 'x', title: 'x' }
  eq(HT.nextReel([s(v), s(null), s(v)], 0), 2); eq(HT.nextReel([s(v), s(null)], 0), null); eq(HT.firstSlide([s(v), s(v), s(null, 'live')]), 1); eq(HT.firstSlide([s(null), s(null, 'live')]), 1)
})
test('highlights: stored reels belong to games, and box scores add up to the final score', () => {
  const feed = JSON.parse(readFileSync(resolve(ROOT, 'data/feeds/games.json'), 'utf8')).games, nickOf = (n) => (n.endsWith('Trail Blazers') ? 'trail blazers' : n.split(' ').at(-1).toLowerCase())
  // One odd title must not stop the night's numbers, so a few may be left unmatched. The page simply does not show those.
  const stored = mediaLib.reels(JSON.parse(readFileSync(resolve(ROOT, 'data/highlights/reels.json'), 'utf8')).items), lost = stored.filter((r) => !feed.some((g) => g.date === r.date && [nickOf(g.away.name), nickOf(g.home.name)].sort().join() === [r.away, r.home].sort().join())); ok(lost.length <= stored.length * 0.05, lost.map((r) => r.title).join())
  let n = 0, off = 0
  for (const f of readdirSync(resolve(ROOT, 'public/boxes'))) for (const [id, rows] of Object.entries(JSON.parse(readFileSync(resolve(ROOT, 'public/boxes', f), 'utf8')))) {
    const g = feed.find((x) => x.id === id); ok(g && g.date === f.slice(0, 10), f + id); n++
    for (const t of [g.home, g.away]) if (rows.filter((r) => r[2] === t.tricode).reduce((m, r) => m + r[5], 0) !== t.score) off++
  }
  ok(n > 400); ok(off <= Math.max(4, n * 0.04), `${off} team totals differ`)
})

const ST = await import('../lib/highlights/stars.ts'), SL = await import('../lib/league/store.ts')
test('highlights: every game shows the best player of each team who is there that day', () => {
  const r = (id, name, pts, x = {}) => ({ id, nbaId: id, name, team: 'OKC', statTeam: 'OKC', g: 30, pts, trb: 5, drb: 4, ast: 5, stl: 1, blk: 1, tov: 2, fgT: 300, fgaT: 600, ftT: 100, ftaT: 120, last: '2026-12-25', injury: null, ...x })
  const l = [r(1, 'Shai Gilgeous-Alexander', 31), r(2, 'Out Longterm', 40, { injury: { status: 'O' } }), r(3, 'Missed Last', 35, { last: '2026-12-20' }), r(4, 'One Bignight', 50, { g: 1 }), r(5, 'Nicolas Claxton', 20), ...Array.from({ length: 9 }, (_, i) => r(10 + i, `Bench ${'abcdefghi'[i]}man`, 5))]
  eq(ST.expected(l, 'OKC').id, 1); eq(ST.ranked(l, 'OKC').at(-1).id, 4, 'one good night is not a best player')
  const bench = l.slice(5).map((x) => x.name)
  eq(ST.fromLineup(l, 'OKC', ['Nic Claxton', ...bench]), '5', 'the star is not in the lineup, so the next best is shown'); eq(ST.fromLineup(l, 'OKC', ['Shai Gilgeous-Alexander', 'Nic Claxton', ...bench]), '1')
  eq(ST.fromLineup(l, 'OKC', []), null); eq(ST.fromLineup(l, 'OKC', Array.from({ length: 10 }, (_, i) => `Other ${i}x`)), null, 'another team’s names are not used')
  const line = (name, team, pts) => ({ name, team, pts, trb: 0, ast: 0, stl: 0, blk: 0, tov: 0, pf: 0, orb: 0, drb: 0, fg: 0, fga: 0, tp: 0, tpa: 0, ft: 0, fta: 0 })
  eq(HT.standouts([line('a', 'X', 40), line('b', 'X', 30), line('c', 'X', 20), line('d', 'Y', 10)]).map((x) => x.name), ['a', 'b', 'd'], 'both teams are always there')
  const teams = [...new Set(JSON.parse(readFileSync(resolve(ROOT, 'data/feeds/games.json'), 'utf8')).games.map((g) => g.home.tricode))]; ok(teams.length >= 30)
  for (const t of teams) { const e = ST.expected(SL.LEAGUE_ROWS, t); ok(e && /^\d+$/.test(ST.toStar(e, false).id), t) }
  const known = new Set(SL.LEAGUE_ROWS.map((x) => ST.toStar(x, true).id)); for (const [id, g] of Object.entries(JSON.parse(readFileSync(resolve(ROOT, 'data/highlights/lineups.json'), 'utf8')).games)) ok(known.has(g.away) && known.has(g.home), id)
  const now = Date.parse('2026-12-27T22:40:00Z'), G = (id, startUtc, state = 'scheduled') => ({ id, startUtc, state }); eq(nightLib.dueLineups({ games: [G('a', '2026-12-27T23:00:00Z'), G('b', '2026-12-28T00:00:00Z'), G('c', '2026-12-27T20:30:00Z', 'live'), G('d', '2026-12-27T20:30:00Z', 'final'), G('e', '2026-12-27T23:00:00Z')] }, { e: {} }, now).map((g) => g.id), ['a', 'c'])
  eq(hlLib.hlLineup({ away: { lineup: [{ player: 'A B' }] }, home: {} }), { away: ['A B'], home: [] })
})

const { championSeasons: titleSeasons } = await import('@/lib/champions')
const FH = { rules: await import('@/lib/finhist/rules'), tax: await import('@/lib/finhist/tax'), champs: await import('@/lib/finhist/champions'), jordan: await import('@/lib/finhist/jordan'), money: await import('@/lib/finhist/money'), records: await import('@/lib/finhist/records'), owners: await import('@/lib/finhist/owners'), events: await import('@/lib/finhist/events'), regs: await import('@/lib/finhist/regs'), sections: await import('@/lib/finhist/sections') }
test('financial history: tax bills add up to the published season and team totals', () => {
  for (const [y, n] of Object.entries(FH.tax.PUBLISHED.seasons)) ok(Math.abs(FH.tax.TAX_TOTALS.find((t) => t.end === Number(y)).total - n) < 7e4, `season ${y}`)
  for (const [a, n] of Object.entries(FH.tax.PUBLISHED.teams)) ok(Math.abs(FH.tax.TAX_ROWS.filter((r) => r.abbr === a && r.end <= 2022).reduce((t, r) => t + r.tax, 0) - n) < 7e4, a)
  ok(Math.abs(FH.tax.TAX_ALL - 4.03e9) < 5e6, 'Spotrac total'); eq(FH.tax.TAX_ROWS.length, 29 * 2 + 30 * 22); eq(FH.tax.TAX_TOTALS.find((t) => t.end === 2005).payers, 0)
  for (const r of FH.tax.TAX_ROWS) if (r.tax) ok(r.payroll >= r.line, `${r.abbr} ${r.season} paid tax below the line`)
})
test('financial history: the tax formula gives the real bill in every season checked', () => {
  // [season, team, over the line, bill], both printed by Sports Business Classroom
  const real = [[2023, 'BOS', 26465455, 69978184], [2023, 'BKN', 8103057, 12930350], [2023, 'DAL', 23118738, 56695268], [2023, 'DEN', 10421004, 17302510], [2023, 'GSW', 38104492, 163153075], [2023, 'LAC', 40922228, 140302811], [2023, 'LAL', 17210836, 35935217], [2023, 'MIL', 29739727, 83893840], [2023, 'PHX', 22249841, 53436904], [2024, 'BOS', 18182284, 39092423], [2024, 'DEN', 11596198, 20240495], [2024, 'GSW', 40278662, 176880968], [2024, 'LAC', 34766815, 142409186], [2024, 'LAL', 2761984, 6904960], [2024, 'MIA', 9675385, 15681924], [2024, 'MIL', 17050527, 52464740], [2024, 'PHX', 26037329, 68158648], [2025, 'BOS', 22284445, 52558669], [2025, 'DAL', 3429724, 5144586], [2025, 'DEN', 11760315, 20356788], [2025, 'GSW', 6073433, 15409941], [2025, 'LAL', 17446871, 53477202], [2025, 'MIA', 2785367, 4178051], [2025, 'MIL', 10977983, 29378941], [2025, 'MIN', 31545194, 90407672], [2025, 'NYK', 18063650, 38034863], [2025, 'PHX', 43557340, 152262705], [2026, 'CLE', 24450289, 68671517], [2026, 'GSW', 16849987, 65671178], [2026, 'HOU', 6794411, 7071764], [2026, 'LAC', 2221914, 6665742], [2026, 'LAL', 7407470, 22653028], [2026, 'MIN', 5926377, 5986721], [2026, 'NYK', 19528230, 44436592]]
  eq(real.length, 34)
  for (const [y, t, over, bill] of real) { const rep = FH.tax.repeaterIn(t, y), n = FH.rules.taxOnOver(over, y, rep); ok(Math.abs(n - bill) < 50, `${t} ${y}: ${n}`); ok(Math.abs(FH.rules.overFromTax(bill, y, rep) - over) < 50, `${t} ${y} back`); ok(Math.abs(FH.rules.slices(over, y, rep).reduce((s, x) => s + x.tax, 0) - n) < 1, 'steps add up') }
  eq(FH.rules.taxOnOver(5e6, 2010), 5e6); eq(FH.rules.taxOnOver(5e6, 2005), 0); eq(FH.rules.taxOnOver(-1, 2024), 0); eq(FH.rules.taxOnOver(1e6, 2014, true), 1.5e6, 'no repeater rate yet'); eq(FH.rules.taxOnOver(1e6, 2015, true), 2.5e6); eq(FH.rules.taxOnOver(1e6, 2026, true), 3e6)
  eq([2024, 2025, 2026, 2027].map(FH.rules.bracketOf), [5000000, 5168000, 5685000, 6064000])
})
test('financial history: standing, trades and cost per win', () => {
  eq(FH.rules.standing(230e6, 2027), 'Over the second apron'); eq(FH.rules.standing(210e6, 2027), 'Over the first apron'); eq(FH.rules.standing(201e6, 2027), 'Luxury tax'); eq(FH.rules.standing(56e6, 2005), 'Over the cap'); eq(FH.rules.standing(100e6, 2027), 'Under the cap')
  eq(FH.rules.matching(10e6, 'Over the first apron').max, 10e6); eq(FH.rules.matching(10e6, 'Luxury tax').max, 12.5e6); eq(FH.rules.matching(10e6, 'Under the cap'), null)
  eq(FH.rules.perWin(82e6, 41, 82, 2016), { each: 2e6, capShare: 82 / 70 / 41 }); eq(FH.rules.perWin(1, 0, 82, 2016), null)
  eq(FH.champs.TITLE_COSTS.length, 30); for (const t of FH.champs.TITLE_COSTS) { ok(t.combined === t.payroll + t.tax && t.rank >= 1 && t.now >= t.combined, t.season); const f = business.seasonBusiness(titleSeasons.find((c) => c.season === t.season)).luxuryTax.value; ok(Math.abs(f - t.tax) < 1e5, `${t.season} tax differs from the Champions page`) }
})
test('financial history: Jordan, valuations, records and links', () => {
  const j = FH.jordan.JORDAN; eq(FH.jordan.JORDAN_TOTAL, 93_877_500, 'Spotrac career total'); eq(j.find((r) => r.end === 1997).below, 21); ok(j.find((r) => r.end === 1998).share > 1.2, 'above the cap')
  for (const [t, l] of Object.entries(FH.money.FORBES)) { eq(l.map((r) => r.end), [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026], t); const f = FRANCHISES.find((x) => x.abbr === t).forbes['2024–25'], m = l.find((r) => r.end === 2025); ok(Math.abs(m.value - f.value) < 1e6 && Math.abs(m.revenue - f.revenue) <= 1.01e6 && Math.abs(m.operating - f.operatingIncome) <= 1.01e6, `${t} Forbes 2025`) }
  eq(FH.records.BOARD_DATA.length, 8); for (const b of FH.records.BOARD_DATA) { ok(b.rows.length >= 20 && b.coverage, b.id); b.rows.forEach((r, i) => { ok(Number.isFinite(r.value) && r.source.url.startsWith('http') && r.name, `${b.id} ${i}`); if (i) ok(b.id === 'efficient' ? r.value >= b.rows[i - 1].value : r.value <= b.rows[i - 1].value, `${b.id} order`) }) }
  ok(!FH.records.BOARD_DATA.find((b) => b.id === 'sales').rows.some((r) => r.value === 12.5e9), 'a sale waiting for approval is not ranked')
  const all = [...FH.events.EVENTS.flatMap((e) => { ok(e.facts.length && e.why && e.who && e.sources.length && Object.values(e.effects).every(Boolean), e.slug); return e.links ?? [] }).map((l) => l[1]), ...FH.regs.RULES.flatMap((r) => { ok(r.sources.length && r.example && r.changed, r.id); return r.link ? [r.link[1]] : [] })].filter((h) => h.startsWith('/financial-history/'))
  for (const h of all) ok(FH.sections.SECTIONS.some((s) => h.replace(/[?#].*/, '') === `/financial-history/${s.id}`), h)
  eq(FH.regs.RULES.length, 14); eq(new Set(FH.events.EVENTS.map((e) => e.slug)).size, FH.events.EVENTS.length); eq(FH.events.EVENTS.map((e) => e.year), [...FH.events.EVENTS.map((e) => e.year)].sort((a, b) => a - b))
  for (const o of FH.owners.OWNERS) ok(o.stats.seasons > 5 && o.stats.rank >= 1 && o.stats.rank <= 30 && o.moves.length, o.slug)
})

const { execSync: shell } = await import('node:child_process')
test('the old site name is gone from pages, data and scripts', () => {
  const old = ['champo', 'nomics'].join('')
  let hits = ''; try { hits = shell(`git grep -li ${old}`, { encoding: 'utf8' }) } catch { /* grep exits 1 when it finds nothing */ }
  eq(hits.trim(), '')
})

console.log(`${passed} passed, ${failed.length} failed`)
if (failed.length) {
  for (const f of failed) console.log(`✗ ${f}`)
  process.exit(1)
}

