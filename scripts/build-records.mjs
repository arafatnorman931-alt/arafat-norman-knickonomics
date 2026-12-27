#!/usr/bin/env node
// Finds records, milestones and rare games, and writes data/records/*.json for the site.
//   Every morning (daily-stats.yml):  node --import ./scripts/lib/register.mjs scripts/build-records.mjs [--file box.csv]
//   When a season joins the finished files:  ... scripts/build-records.mjs --past /tmp/log.csv --archive /tmp/archive/data
// The daily run replays this whole season from scratch, so running it twice changes nothing and a corrected
// box score corrects the announcement. If a check fails nothing is written and yesterday's file stays.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { COUNT_KEYS, FRANCHISE_KEYS, KEYS, PLAYOFF_KEYS, STREAKS, isListed, isNotable, newMemory, replay, upcoming } from '../lib/records/engine.mjs'
import { mix, newMix } from '../lib/records/mix.mjs'
import { newRare, rare, rookieTops } from '../lib/records/rare.mjs'
import { cutsOf, keepGames, keepRuns, teamGames, winRuns } from '../lib/records/team-games.mjs'
import { CODES } from '../lib/players/search.mjs'

const path = (p) => fileURLToPath(new URL('../' + p, import.meta.url)), read = (p) => JSON.parse(readFileSync(path(p), 'utf8'))
const FRANCHISE = Object.fromEntries(Object.entries(CODES).flatMap(([k, l]) => l.map((c) => [c, k])))
/** Every code a franchise has used → its code today. Defunct teams keep their own. */
export const franchiseOf = (c) => FRANCHISE[c] ?? c
const lines = (o, key) => `[\n${o.map((x) => JSON.stringify(x)).join(',\n')}\n]${key ?? ''}`

export async function context() {
  const H = await import('../lib/history/store.ts')
  const bio = read('data/history/bio.json'), marks = read('data/records/marks.json')
  const posIndex = new Map(H.INDEX.map((p) => [p.id, p.pos]))
  return {
    H, bio, marks, posOf: (id) => bio[id]?.pos ?? posIndex.get(id) ?? '', bornOf: (id) => bio[id]?.born ?? null,
    markList: marks.games.map(([k, v]) => ({ k, v })), tdList: marks.tripleDoubles.rows, finals: new Map(read('data/history/finals.json').rows.map(([y, a, b]) => [y, new Set([franchiseOf(a), franchiseOf(b)])])),
  }
}
/** Career and playoff totals of every player through one finished season, from the site's season files. */
export function totalsThrough(H, end) {
  const career = new Map(), playoffs = new Map()
  for (const r of H.ROWS) if (r.end <= end) { const m = r.phase ? playoffs : career, ks = r.phase ? PLAYOFF_KEYS : KEYS; let t = m.get(r.id); if (!t) m.set(r.id, (t = {})); for (const k of ks) t[k] = (t[k] ?? 0) + (r[k] ?? 0) }
  return { career, playoffs }
}
const optsFor = (C, end, minScore = 0) => ({ end, posOf: C.posOf, bornOf: C.bornOf, marks: C.markList, tdList: C.tdList, minScore })
const flagFinals = (C, end, list) => { const two = C.finals.get(end); for (const l of list) l.final = l.phase === 1 && !!two && two.has(l.team) && two.has(l.opp); return list }

// ——— Rare: rebuild everything through the last finished season ———
async function past(log, archive) {
  const C = await context(), { H } = C, mem = newMemory(), START = 2002
  const { parseCsv, toRow } = await import('./import-archive.mjs'), known = read('data/careers/archive-ids.json'), ids = { ...known.matched, ...known.reviewed }
  // Franchise totals before the box scores begin, from the archive's one-row-per-team lines.
  for (const raw of parseCsv(readFileSync(`${archive}/player_regular_season.csv`, 'utf8'))) {
    if (raw.leag === 'A' || raw.team.trim() === 'TOT') continue
    const code = raw.ilkid.toUpperCase(), id = ids[code === 'SMITHCH01' && Number(raw.year) > 1997 ? 'SMITHCH03' : code], r = toRow(raw, 0)
    if (!id || r[0] >= START) continue
    const team = franchiseOf(r[2]), m = mem.teams.get(team) ?? mem.teams.set(team, new Map()).get(team), t = m.get(String(id)) ?? m.set(String(id), {}).get(String(id))
    for (const [k, i] of [['g', 3], ['pts', 5], ['trb', 6], ['ast', 7], ['stl', 8], ['blk', 9], ['tp', 13]]) t[k] = (t[k] ?? 0) + (r[i] ?? 0)
  }
  const first = new Map(); for (const r of H.ROWS) if (r.phase === 0) first.set(r.id, Math.min(first.get(r.id) ?? 9999, r.end))
  for (const [id, y] of first) if (y >= START) mem.known.add(id)
  for (const k of ['pts', 'ast', 'trb', 'stl', 'blk', 'tp']) mem.seasonTops[k] = H.ROWS.filter((r) => !r.phase && r.end < START && r[k]).map((r) => [r.id, r[k], r.end]).sort((a, b) => b[1] - a[1]).slice(0, 30)
  // The youngest possible age at which older players reached a scoring mark: the first day of that season.
  for (const [id] of first) { let t = 0; for (const r of H.rowsOf(id, 0)) { if (r.end >= START) break; const was = t; t += r.pts; for (let m = 5000; m <= t; m += 5000) if (was < m && C.bornOf(id)) { const club = mem.ages.get(m) ?? mem.ages.set(m, new Map()).get(m); club.set(id, (Date.parse(`${r.end - 1}-10-15`) - Date.parse(C.bornOf(id))) / 31_556_952_000) } } }
  const [head, ...body] = readFileSync(log, 'utf8').trim().split('\n'), keys = head.split(','), text = new Set(['id', 'date', 'game_id', 'team', 'opp'])
  const by = new Map()
  for (const row of body) { const c = row.split(','), l = {}; keys.forEach((k, i) => { l[k] = text.has(k) ? c[i] : Number(c[i]) }); const y = by.get(l.end); if (y) y.push(l); else by.set(l.end, [l]) }
  const all = [], climbs = [], drift = []
  for (const end of [...by.keys()].sort((a, b) => a - b)) {
    Object.assign(mem, totalsThrough(H, end - 1))
    const { events, season } = replay(mem, flagFinals(C, end, by.get(end)), optsFor(C, end, 50))
    all.push(...events.filter((e) => e.k !== 'fran' || e.s >= 60))
    for (const r of H.ROWS) if (!r.phase && r.end === end && season.get(r.id)?.pts !== r.pts) drift.push([end, r.id, r.pts - (season.get(r.id)?.pts ?? 0)])
    console.log(end, events.length, 'events')
  }
  // Older history has no dates. Season by season: who climbed into the all-time top, and when.
  const run = new Map(), best = new Map()
  for (let y = 1947; y <= H.LAST; y++) {
    for (const r of H.ROWS) if (!r.phase && r.end === y) { const t = run.get(r.id) ?? run.set(r.id, {}).get(r.id); for (const k of ['pts', 'ast', 'trb', 'stl', 'blk', 'tp', 'g']) t[k] = (t[k] ?? 0) + (r[k] ?? 0) }
    const since = { stl: 1974, blk: 1974, tp: 1980, trb: 1951 }
    for (const k of ['pts', 'ast', 'trb', 'stl', 'blk', 'tp', 'g']) {
      if (y < (since[k] ?? 1947) + 10) continue
      const top = [...run].filter((x) => x[1][k]).sort((a, b) => b[1][k] - a[1][k]).slice(0, 25)
      top.forEach(([id, t], i) => { const r = i + 1, band = r === 1 ? 1 : r <= 3 ? 3 : r <= 5 ? 5 : r <= 10 ? 10 : 25, key = id + k; if (band < (best.get(key) ?? 99)) { const played = H.rowsOf(id, 0).some((x) => x.end === y); if (played) climbs.push([id, y, k, r, t[k]]); best.set(key, band) } })
    }
  }
  const N = (m) => Object.fromEntries([...m])
  const line = (l) => [l.id, l.end, l.final ? 2 : l.phase, l.date, l.team, l.opp, l.min, l.pts, l.trb, l.ast, l.stl, l.blk, l.tp, l.fg, l.fga, l.ft, l.fta]
  write('data/records/games.json', `{"fields":["id","end","phase","date","team","opp","min","pts","trb","ast","stl","blk","tp","fg","fga","ft","fta"],"since":${START},"through":${H.LAST},"rows":${lines(mem.notable.map(line))}}\n`)
  write('data/records/archive.json', `{"since":${START},"through":${H.LAST},"events":${lines(all)},"climbs":${lines(climbs)}}\n`)
  const counts = [...mem.counts].map(([id, c]) => [id, ...c.map((x) => (x.g ? [x.g, ...COUNT_KEYS.map((k) => x[k] ?? 0)] : 0)), c[2].sum ? Object.values(c[2].sum) : 0])
  const active = new Set(H.INDEX.filter((p) => p.active).map((p) => p.id))
  write('data/records/counts.json', `{"through":${H.LAST},"keys":${JSON.stringify(['g', ...COUNT_KEYS])},"finals":["min","pts","trb","ast","stl","blk","tov","fg","fga","tp","tpa","ft","fta"],"rows":${lines(counts)}}\n`)
  write('data/records/memory.json', JSON.stringify({
    through: H.LAST, known: [...mem.known], seasonTops: mem.seasonTops, ages: Object.fromEntries([...mem.ages].map(([m, c]) => [m, [...c].map(([i, a]) => [i, Math.round(a * 1000) / 1000])])),
    highs: N([...mem.highs].filter(([id]) => mem.known.has(id) && active.has(id))), teamHighs: N(mem.teamHighs), runs: N([...mem.runs].filter(([id, r]) => active.has(id) && Object.keys(r).length)),
    bestRuns: Object.fromEntries(Object.entries(mem.bestRuns).map(([k, m]) => [k, [...m].sort((a, b) => b[1][0] - a[1][0]).filter(([id], i) => i < 100 || active.has(id))])),
  }) + '\n')
  console.log(settleTeams(H, mem.teams, boxOf([...by.values()].flat()))); writeTeams(H, mem.teams)
  console.log({ events: all.length, notable: mem.notable.length, climbs: climbs.length, seasonLinesThatDifferFromBoxScores: drift.length })
}
const write = (p, s) => { writeFileSync(path(p), s); console.log(p, (s.length / 1e3).toFixed(0) + ' KB') }

/** Franchise totals come from box scores, and about one game in a thousand is missing. When a player spent a season, or all his seasons
 *  before the box scores, with one franchise, his season totals are his franchise totals, so those replace the sum. Seasons split
 *  between teams keep the box-score sum, because nothing on file says which team a missing game was for. `box`: id|end → team → totals. */
export function settleTeams(H, teams, box, start = 2002) {
  const sums = new Map(), after = new Map(), get = (m, k) => m.get(k) ?? m.set(k, {}).get(k), add = (t, r, by = 1) => { for (const k of FRANCHISE_KEYS) t[k] = (t[k] ?? 0) + by * (r[k] ?? 0) }
  for (const [key, by] of box) for (const [team, t] of by) add(get(after, `${key.split('|')[0]}|${team}`), t)
  const old = new Map(), clubs = new Map() // what each franchise total holds from before the box scores
  for (const [team, m] of teams) for (const [id, t] of m) { const x = {}; add(x, t); add(x, after.get(`${id}|${team}`) ?? {}, -1); if (FRANCHISE_KEYS.some((k) => x[k] < 0)) throw new Error(`${team} ${id}: box scores do not match the saved totals`); if (x.g > 0) { old.set(`${id}|${team}`, x); clubs.set(id, [...(clubs.get(id) ?? []), team]) } }
  let fixed = 0, split = 0; const put = (id, team, want, have) => { if (FRANCHISE_KEYS.every((k) => (want[k] ?? 0) === (have[k] ?? 0))) return; const t = teams.get(team).get(id); for (const k of FRANCHISE_KEYS) t[k] = (t[k] ?? 0) + (want[k] ?? 0) - (have[k] ?? 0); fixed++ }
  for (const r of H.ROWS) {
    if (r.phase) continue
    if (r.end < start) { const s = get(sums, r.id); add(s, r); (s.in ??= new Set()).add(franchiseOf(r.team)); continue }
    const by = box.get(`${r.id}|${r.end}`); if (!by) continue
    if (by.size === 1) { const [team, t] = [...by][0]; put(r.id, team, r, t) } else if (FRANCHISE_KEYS.some((k) => [...by.values()].reduce((n, t) => n + (t[k] ?? 0), 0) !== (r[k] ?? 0))) split++
  }
  for (const [id, want] of sums) { const c = clubs.get(id) ?? []; if (c.length === 1 && want.in.size === 1 && want.in.has(c[0])) put(id, c[0], want, old.get(`${id}|${c[0]}`)) }
  return { fixed, split }
}
const boxOf = (lines) => { const box = new Map(); for (const l of lines) { if (l.phase !== 0) continue; const k = `${l.id}|${l.end}`, by = box.get(k) ?? box.set(k, new Map()).get(k), team = franchiseOf(l.team), t = by.get(team) ?? by.set(team, {}).get(team); t.g = (t.g ?? 0) + 1; for (const f of FRANCHISE_KEYS) if (f !== 'g') t[f] = (t[f] ?? 0) + l[f] } return box }
const writeTeams = (H, teams) => write('data/records/teams.json', `{"through":${H.LAST},"settled":true,"fields":${JSON.stringify(['id', ...FRANCHISE_KEYS])},"teams":{\n${[...teams].filter(([t]) => t.length === 3).sort().map(([t, m]) => `"${t}":${JSON.stringify([...m].map(([id, x]) => [id, ...FRANCHISE_KEYS.map((k) => x[k] ?? 0)]))}`).join(',\n')}\n}}\n`)
/** Corrects the saved franchise totals: --teams /tmp/log.csv (seconds). `--past` does the same by itself. */
async function settle(log) {
  const { H } = await context(), saved = read('data/records/teams.json'); if (saved.settled) return console.log('data/records/teams.json is already settled')
  const [head, ...body] = readFileSync(log, 'utf8').trim().split('\n'), keys = head.split(','), text = new Set(['id', 'date', 'game_id', 'team', 'opp'])
  const teams = new Map(Object.entries(saved.teams).map(([t, l]) => [t, new Map(l.map(([id, ...v]) => [String(id), Object.fromEntries(FRANCHISE_KEYS.map((k, i) => [k, v[i]]))]))]))
  console.log(settleTeams(H, teams, boxOf(body.map((row) => { const c = row.split(','), l = {}; keys.forEach((k, i) => { l[k] = text.has(k) ? c[i] : Number(c[i]) }); return l })))); writeTeams(H, teams)
}

/** Memory as it stood when this season began. */
export function restore(C) {
  const { H } = C, m = read('data/records/memory.json'), t = read('data/records/teams.json'), c = read('data/records/counts.json'), g = read('data/records/games.json'), mem = newMemory()
  if (m.through !== H.LAST) throw new Error(`records are built through ${m.through}, season files through ${H.LAST}: run --past first`)
  Object.assign(mem, totalsThrough(H, H.LAST))
  for (const [team, rows] of Object.entries(t.teams)) mem.teams.set(team, new Map(rows.map(([id, ...v]) => [id, Object.fromEntries(FRANCHISE_KEYS.map((k, i) => [k, v[i]]))])))
  const counts = (v) => (v ? Object.fromEntries(c.keys.map((k, i) => [k, v[i]])) : {})
  for (const [id, a, b, f, sum] of c.rows) mem.counts.set(id, [counts(a), counts(b), { ...counts(f), ...(sum ? { sum: Object.fromEntries(c.finals.map((k, i) => [k, sum[i]])) } : {}) }])
  mem.known = new Set(m.known); mem.seasonTops = m.seasonTops; mem.ages = new Map(Object.entries(m.ages).map(([k, l]) => [Number(k), new Map(l)]))
  mem.highs = new Map(Object.entries(m.highs)); mem.teamHighs = new Map(Object.entries(m.teamHighs)); mem.runs = new Map(Object.entries(m.runs)); mem.bestRuns = Object.fromEntries(Object.entries(m.bestRuns).map(([k, l]) => [k, new Map(l)]))
  mem.notable = g.rows.map((r) => ({ ...Object.fromEntries(g.fields.map((k, i) => [k, r[i]])), phase: r[2] ? 1 : 0, final: r[2] === 2 }))
  return mem
}
/** Everything the site shows about this season, from its box score lines. */
export function buildNow(C, lines, now) {
  const { H } = C, mem = restore(C), end = H.LAST + 1
  const season = lines.filter((l) => l.end === end)
  for (const l of season) if (!H.ROWS.some((r) => r.id === l.id)) mem.known.add(l.id)
  const { events } = replay(mem, flagFinals(C, end, season), optsFor(C, end)), extra = rareNow(C, season)
  events.push(...extra.events)
  const through = season.reduce((m, l) => (l.date > m ? l.date : m), '')
  const mine = new Map(); for (const l of season) if (l.phase === 0) { const x = mine.get(l.id); if (x) x.push(l); else mine.set(l.id, [l]) }
  const teamLast = new Map(); for (const l of season) if (l.date > (teamLast.get(l.team) ?? '')) teamLast.set(l.team, l.date)
  const players = [...mine.keys()], K = [...KEYS, 'td', 'dd', 'p30', 'p40', 'p50', 't5']
  const E = { td: (l) => tensOf(l) >= 3, dd: (l) => tensOf(l) >= 2, p30: (l) => l.pts >= 30, p40: (l) => l.pts >= 40, p50: (l) => l.pts >= 50, t5: (l) => l.tp >= 5 }
  const rates = new Map(players.map((id) => {
    const l = mine.get(id).sort((a, b) => (a.date < b.date ? -1 : 1)), last = l.slice(-10), avg = (s, k) => s.reduce((t, x) => t + (k === 'g' ? 1 : E[k] ? Number(E[k](x)) : x[k]), 0) / s.length
    return [id, Object.fromEntries(K.map((k) => [k, (avg(l, k) + avg(last, k)) / 2]))]
  }))
  const teamOf = (id) => mine.get(id).at(-1).team
  const close = upcoming(mem, { players, recent: (id) => rates.get(id), posOf: C.posOf, teamOf, tdList: C.tdList }).map((x) => ({ ...x, last: mine.get(x.id).at(-1).date }))
  const runs = []
  for (const [id, r] of mem.runs) for (const s in r) { const min = STREAKS[s][2], x = r[s]; if (!mine.has(id) || x.n < min * 0.6) continue; let rank = 1; for (const [q, b] of mem.bestRuns[s]) if (q !== id && b[0] >= x.n) rank++; runs.push({ id, team: teamOf(id), c: s, n: x.n, from: x.from, to: x.to, r: rank }) }
  const counts = players.concat([...new Set(season.filter((l) => l.phase).map((l) => l.id))]).filter((x, i, a) => a.indexOf(x) === i).map((id) => { const c = mem.counts.get(id); return [id, ...c.map((x) => (x.g ? [x.g, ...COUNT_KEYS.map((k) => x[k] ?? 0)] : 0)), c[2].sum ? Object.values(c[2].sum) : 0] })
  const teams = Object.fromEntries([...mem.teams].filter(([t]) => t.length === 3).map(([t, m]) => [t, [...m].filter(([id]) => mine.has(id) && mine.get(id).some((l) => l.team === t)).map(([id, x]) => [id, ...FRANCHISE_KEYS.map((k) => x[k] ?? 0)])]).filter((x) => x[1].length))
  const best = Object.fromEntries(Object.entries(mem.bestRuns).map(([k, m]) => [k, [...m].sort((a, b) => b[1][0] - a[1][0]).slice(0, 100)]))
  const games = mem.notable.filter((l) => l.end === end).map((l) => [l.id, l.end, l.final ? 2 : l.phase, l.date, l.team, l.opp, l.min, l.pts, l.trb, l.ast, l.stl, l.blk, l.tp, l.fg, l.fga, l.ft, l.fta])
  // Games the lists show one by one. The biggest are in `games` already, so only the rest are kept here.
  const more = season.filter((l) => isListed(l) && !isNotable(l)).sort((a, b) => (a.date === b.date ? Number(a.id) - Number(b.id) : a.date < b.date ? -1 : 1)).map(lineRow)
  const cuts = read('data/records/team-games.json').cuts, byTeam = teamGames(season.map((l) => ({ ...l, team: franchiseOf(l.team), opp: franchiseOf(l.opp) })))
  return { more, teamGames: keepGames(byTeam, cuts), teamRuns: keepRuns(winRuns(byTeam), cuts), season: end, through, updatedAt: now, lines: season.length, events: events.sort((a, b) => (a.d === b.d ? b.s - a.s : a.d < b.d ? 1 : -1)), upcoming: close, streaks: runs.sort((a, b) => a.r - b.r), counts, teams, best, games, teamEvents: extra.teamEvents.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : b.s - a.s)) }
}
const lineRow = (l) => [l.id, l.end, l.final ? 2 : l.phase, l.date, l.team, l.opp, l.min, l.pts, l.trb, l.ast, l.stl, l.blk, l.tp, l.fg, l.fga, l.ft, l.fta]
const tensOf = (l) => ['pts', 'trb', 'ast', 'stl', 'blk'].filter((k) => l[k] >= 10).length

/** This season's box scores, read, checked and matched to players exactly as the daily statistics are. */
export async function seasonLines(C, csv) {
  const U = await import('./update-season.mjs'), store = read('data/feeds/games.json'), current = read('data/current-season.json')
  const { lines } = U.checkGames(U.toLines(U.parseCsv(csv)), store), end = C.H.LAST + 1
  const espn = read('data/history/espn-ids.json'), named = new Map(current.players.filter((p) => p.nbaId).map((p) => [p.name, String(p.nbaId)]))
  const score = new Map(); for (const l of lines) score.set(l.game + l.team, l.score)
  const lost = new Set(), out = []
  for (const l of lines) { const id = espn[l.playerId] ? String(espn[l.playerId]) : named.get(l.name); if (!id) { lost.add(l.name); continue } if (!(l.min > 0) && !l.pts && !l.trb && !l.ast) continue; out.push({ ...l, id, end, w: l.score > (score.get(l.game + l.opp) ?? Infinity) ? 1 : 0 }) }
  return { lines: out, lost: [...lost] }
}
// ——— Rookie, age, perfect-shooting and team records ———
const firstSeasons = (H) => { const m = new Map(); for (const r of H.ROWS) if (!r.phase) m.set(r.id, Math.min(m.get(r.id) ?? 9999, r.end)); return m }
/** Rebuilds the starting point and the archive of rare feats: --rare /tmp/log.csv (about a minute). */
async function pastRare(log) {
  const C = await context(), { H } = C, firsts = firstSeasons(H), first = (id) => firsts.get(id) ?? 9999, mem = newRare(), mixed = newMix(), text = new Set(['id', 'date', 'game_id', 'team', 'opp']), by = new Map(), all = [], teams = []
  const [head, ...body] = readFileSync(log, 'utf8').trim().split('\n'), keys = head.split(',')
  for (const row of body) { const c = row.split(','), l = {}; keys.forEach((k, i) => { l[k] = text.has(k) ? c[i] : Number(c[i]) }); l.team = franchiseOf(l.team); l.opp = franchiseOf(l.opp); const y = by.get(l.end); if (y) y.push(l); else by.set(l.end, [l]) }
  // The first five seasons only fill the lists. Without them almost everything would look like a record.
  for (const end of [...by.keys()].sort((a, b) => a - b)) { const r = rare(mem, by.get(end), { end, first, born: C.bornOf, rookieTops: rookieTops(H.ROWS, first, end), quiet: end < 2007 }); all.push(...r.events, ...mix(mixed, flagFinals(C, end, by.get(end)), { end, born: C.bornOf, quiet: end < 2007 })); teams.push(...r.teamEvents) }
  write('data/records/rare.json', `{"through":${H.LAST},"since":2002,"mem":${JSON.stringify(mem)},"events":${lines(all)},"teams":${lines(teams)}}\n`)
  const n = {}; for (const e of [...all, ...teams]) n[e.k + (e.c ?? e.g ?? '')] = (n[e.k + (e.c ?? e.g ?? '')] ?? 0) + 1; console.log(n)
}
/** Every listed game and team record since 2001–02, through the last finished season: --lists /tmp/log.csv (seconds). Refuses to write if a count differs from counts.json. */
async function pastLists(log) {
  const C = await context(), text = new Set(['id', 'date', 'game_id', 'team', 'opp']), by = new Map(), [head, ...body] = readFileSync(log, 'utf8').trim().split('\n'), keys = head.split(',')
  for (const row of body) { const c = row.split(','), l = {}; keys.forEach((k, i) => { l[k] = text.has(k) ? c[i] : Number(c[i]) }); l.team = franchiseOf(l.team); l.opp = franchiseOf(l.opp); const y = by.get(l.end); if (y) y.push(l); else by.set(l.end, [l]) }
  const all = [...by.keys()].sort((a, b) => a - b).flatMap((end) => flagFinals(C, end, by.get(end))), listed = all.filter(isListed)
  const saved = read('data/records/counts.json'), at = saved.keys, sum = (k, i) => saved.rows.reduce((t, r) => t + (r[i] ? r[i][at.indexOf(k)] : 0), 0)
  for (const [k, f] of Object.entries({ p30: (l) => l.pts >= 30, p40: (l) => l.pts >= 40, p50: (l) => l.pts >= 50, td: (l) => tensOf(l) >= 3, r20: (l) => l.trb >= 20, a15: (l) => l.ast >= 15, s5: (l) => l.stl >= 5, b5: (l) => l.blk >= 5, t10: (l) => l.tp >= 10 })) for (const p of [0, 1]) { const n = listed.filter((l) => (l.phase ? 1 : 0) === p && f(l)).length; if (n !== sum(k, p + 1)) throw new Error(`${k}: ${n} games listed, ${sum(k, p + 1)} counted`) }
  const rows = listed.filter((l) => !isNotable(l)).sort((a, b) => (a.date === b.date ? Number(a.id) - Number(b.id) : a.date < b.date ? -1 : 1)).map(lineRow)
  write('data/records/performances.json', `{"since":2002,"through":${C.H.LAST},"rows":${lines(rows)}}\n`)
  const team = [...by.values()].flatMap(teamGames).sort((a, b) => (a[3] < b[3] ? -1 : 1)), runs = winRuns(team), cuts = cutsOf(team, runs)
  write('data/records/team-games.json', `{"since":2002,"through":${C.H.LAST},"cuts":${JSON.stringify(cuts)},"games":${lines(keepGames(team, cuts))},"runs":${lines(keepRuns(runs, cuts))}}\n`)
}
export function rareNow(C, season) {
  const { H } = C, saved = read('data/records/rare.json'), firsts = firstSeasons(H), end = H.LAST + 1
  if (saved.through !== H.LAST) throw new Error('rare feats are built through another season: run --rare first')
  const first = (id) => firsts.get(id) ?? end
  const mine = season.map((l) => ({ ...l, team: franchiseOf(l.team), opp: franchiseOf(l.opp) })), mixed = newMix()
  // Combined feats are compared with every listed game of the seasons before.
  const g = read('data/records/games.json'), past = [...g.rows, ...read('data/records/performances.json').rows].filter((x) => x[1] < end).map((x) => ({ ...Object.fromEntries(g.fields.map((k, i) => [k, x[i]])), phase: x[2] ? 1 : 0, final: x[2] === 2 }))
  mix(mixed, past, { end, born: C.bornOf, quiet: true })
  const out = rare(saved.mem, mine, { end, first, born: C.bornOf, rookieTops: rookieTops(H.ROWS, first, end) })
  return { ...out, events: [...out.events, ...mix(mixed, flagFinals(C, end, mine), { end, born: C.bornOf })] }
}
async function daily(file, night) {
  const C = await context(), U = await import('./update-season.mjs'), end = C.H.LAST + 1
  let csv
  if (file) csv = readFileSync(file, 'utf8')
  else { const r = await U.withRetries(() => fetch(`https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_player_boxscores/player_box_${end}.csv`, { signal: AbortSignal.timeout(120_000) })); if (r.status === 404) { console.log('No box scores yet. Nothing changed.'); return } if (!r.ok) throw new Error(`box scores: HTTP ${r.status}`); csv = await r.text() }
  const { lines: list, lost } = await seasonLines(C, csv)
  if (!list.length) { console.log('No games yet. Nothing changed.'); return }
  // The totals here must agree with the season totals the rest of the site shows.
  const sum = new Map(); for (const l of list) if (!l.phase) sum.set(l.id, (sum.get(l.id) ?? 0) + l.pts)
  const wrong = C.H.LIVE_ROWS.filter((r) => sum.has(r.id) && sum.get(r.id) !== r.pts)
  if (wrong.length > C.H.LIVE_ROWS.length * 0.02) throw new Error(`${wrong.length} players do not match their season totals`)
  const out = { ...buildNow(C, list, new Date().toISOString()), night: night || '' }, old = existsSync(path('data/records/now.json')) ? read('data/records/now.json') : null
  if (old && old.season === out.season && out.lines < old.lines - 15 && out.through <= old.through) { console.log(`The open file only reaches ${out.through} and has fewer games than the site. Nothing changed.`); return }
  if (old && old.season === out.season && out.lines < old.lines * 0.99) throw new Error(`only ${out.lines} box score lines, had ${old.lines}`)
  if (old && Object.keys(out).every((k) => k === 'updatedAt' || JSON.stringify(old[k]) === JSON.stringify(out[k]))) { console.log('Nothing new.'); return }
  const { events, upcoming: near, games, more, counts, ...rest } = out
  const s = JSON.stringify(rest); write('data/records/now.json', `${s.slice(0, -1)},"events":${lines(events)},"upcoming":${lines(near)},"games":${lines(games)},"more":${lines(more)},"counts":${lines(counts)}}\n`)
  write('data/records/summary.json', JSON.stringify({ season: out.season, through: out.through, events: events.length, near: near.length, players: new Set(C.H.ROWS.map((r) => r.id)).size }) + '\n')
  console.log(`${events.length} events through ${out.through}, ${near.length} within reach.${lost.length ? ` No player ID: ${lost.join(', ')}` : ''}`)
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1] }
  if (arg('--teams')) await settle(arg('--teams')); else if (arg('--lists')) await pastLists(arg('--lists')); else if (arg('--rare')) await pastRare(arg('--rare')); else if (arg('--past')) await past(arg('--past'), arg('--archive')); else await daily(arg('--file'), arg('--night'))
}
