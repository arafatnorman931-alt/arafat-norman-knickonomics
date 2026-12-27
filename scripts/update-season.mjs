#!/usr/bin/env node
// Daily refresh of every current player from SportsDataverse's open box scores (CC BY 4.0, free, no key).
// Runs in .github/workflows/daily-stats.yml.
//   node --import ./scripts/lib/register.mjs scripts/update-season.mjs [--file box.csv] [--through YYYY-MM-DD] [--dry-run]
// Rewrites season totals, per-game and advanced stats, last 5/10/20 games, this season's game highs and the
// daily rankings. Any failed check stops the run before a file is written, so the last good data stays.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { abbr, countsForSeason } from '../lib/feeds/balldontlie.mjs'
import { agreement, idMatcher, playerTotals, validLine } from '../lib/feeds/season.mjs'
import { advancedStats } from '../lib/league/advanced.mjs'
import { addDay, formatHistory, rankingDay } from '../lib/league/history.mjs'
import { mergeLeague } from '../lib/league/merge.mjs'
import { seasonEndYear, seasonLabel, validateRows } from './lib/sources.mjs'
import { eastern, rebuildSeason } from './update-live-data.mjs'

export const SDV_SOURCE = { label: 'SportsDataverse hoopR box scores (CC BY 4.0)', url: 'https://github.com/sportsdataverse/hoopR-nba-data' }
/** Three tries, waiting longer each time. A 404 is an answer, not a failure. If all fail, the last good numbers stay. */
export async function withRetries(run, tries = 3, wait = 5000) {
  let last
  for (let i = 0; i < tries; i++) {
    try { const r = await run(); if (r.ok || r.status === 404) return r; last = r } catch (e) { last = e }
    if (i < tries - 1) await new Promise((ok) => setTimeout(ok, wait * 3 ** i))
  }
  if (last instanceof Error) throw last
  return last
}
export const FILE = (end) => `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_player_boxscores/player_box_${end}.csv`
const TEAM = { NJ: 'BKN', SEA: 'OKC', GS: 'GSW', NO: 'NOP', NY: 'NYK', SA: 'SAS', UTAH: 'UTA', WSH: 'WAS' }
const NBA = new Set('ATL BOS BKN CHA CHI CLE DET IND MIA MIL NYK ORL PHI TOR WAS DAL DEN GSW HOU LAC LAL MEM MIN NOP OKC PHX POR SAC SAS UTA'.split(' '))
const COLS = { min: 'minutes', pts: 'points', trb: 'rebounds', orb: 'offensive_rebounds', drb: 'defensive_rebounds', ast: 'assists', stl: 'steals', blk: 'blocks', tov: 'turnovers', pf: 'fouls', fg: 'field_goals_made', fga: 'field_goals_attempted', tp: 'three_point_field_goals_made', tpa: 'three_point_field_goals_attempted', ft: 'free_throws_made', fta: 'free_throws_attempted' }
const NEED = [...Object.values(COLS), 'game_id', 'season_type', 'game_date', 'athlete_id', 'athlete_display_name', 'athlete_position_abbreviation', 'team_abbreviation', 'opponent_team_abbreviation', 'home_away', 'team_score', 'plus_minus', 'did_not_play', 'starter']

export function parseCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++ } else quoted = false } else cell += c }
    else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = '' }
    else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  const [head, ...body] = rows
  const missing = NEED.filter((k) => !head.includes(k) && k !== 'plus_minus'); if (missing.length) throw new Error(`the source changed: no column ${missing.join(', ')}`)
  const at = NEED.map((k) => [k, head.indexOf(k)])
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(at.map(([k, i]) => [k, r[i]])))
}
const team = (t) => TEAM[t] ?? t
/** One line per player who got into a game. All-Star and play-in games are left out. */
export function toLines(rows, through = '9999') {
  return rows.flatMap((r) => {
    const t = team(r.team_abbreviation), phase = r.season_type === '2' ? 0 : r.season_type === '3' ? 1 : null
    if (phase === null || !NBA.has(t) || !NBA.has(team(r.opponent_team_abbreviation)) || r.game_date > through || !r.athlete_id || r.did_not_play === 'true' || r.minutes === '') return []
    const n = Object.fromEntries(Object.entries(COLS).map(([k, c]) => [k, Number(r[c] || 0)]))
    return [{ playerId: String(Number(r.athlete_id)), name: r.athlete_display_name, pos: r.athlete_position_abbreviation, team: t, opp: team(r.opponent_team_abbreviation), home: r.home_away === 'home', game: r.game_id, date: r.game_date, phase, score: Number(r.team_score), gs: r.starter === 'true' ? 1 : r.starter === '' ? null : 0, pm: /^[+-]?\d+$/.test(r.plus_minus) ? Number(r.plus_minus) : NaN, ...n }]
  })
}
/** Keeps the games the score feed says count, and checks every total against the final score. */
export function checkGames(lines, store) {
  const key = (date, a, b) => [date, ...[a, b].sort()].join('|')
  const known = new Map(store.games.map((g) => [key(g.date, g.home.tricode, g.away.tricode), g]))
  const finals = store.games.filter((g) => g.state === 'final' && countsForSeason(g)), last = finals.reduce((m, g) => (g.date > m ? g.date : m), '')
  const by = new Map(); for (const l of lines) by.set(l.game, [...(by.get(l.game) ?? []), l])
  const keep = [], left = [], wrong = []
  const seen = new Set()
  for (const [id, ls] of by) {
    const g = known.get(key(ls[0].date, ls[0].team, ls[0].opp))
    if (ls[0].phase === 0 && g && !countsForSeason(g)) { left.push(`${ls[0].date} ${ls[0].team}-${ls[0].opp} (${g.stage ?? 'not regular season'})`); continue }
    if (ls[0].phase === 0 && !g && ls[0].date <= last) { left.push(`${ls[0].date} ${ls[0].team}-${ls[0].opp} (not on the schedule)`); continue }
    const sides = [...new Set(ls.map((l) => l.team))]
    const bad = sides.length !== 2 || sides.some((t) => { const mine = ls.filter((l) => l.team === t), pts = mine.reduce((n, l) => n + l.pts, 0), real = g?.state === 'final' ? [g.home, g.away].find((x) => x.tricode === t)?.score : mine[0].score; return pts !== real })
    if (bad) wrong.push(id)
    if (g) seen.add(g.id)
    keep.push(...ls)
  }
  const total = by.size, newest = keep.reduce((m, l) => (l.date > m ? l.date : m), '')
  const missing = finals.filter((g) => g.date <= newest && !seen.has(g.id))
  if (left.length > 3) throw new Error(`${left.length} games are not on the schedule: ${left.slice(0, 5).join(', ')}`)
  if (wrong.length > Math.max(2, total * 0.02)) throw new Error(`${wrong.length} of ${total} box scores do not match the final score`)
  if (missing.length > Math.max(2, total * 0.02)) throw new Error(`${missing.length} finished games have no box score`)
  return { lines: keep, left, wrong, missing: missing.map((g) => `${g.date} ${g.away.tricode}-${g.home.tricode}`), newest }
}
export const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+(jr|sr|ii|iii|iv|v)$/, '').trim()
/** ESPN player → { id: the site's code, nba: his NBA ID }. */
export function identify(players, { espn, bref, list, known }) {
  const here = new Set(known.map((k) => k.id)), slug = new Map(); for (const [b, n] of Object.entries(bref)) if (!slug.has(String(n)) || here.has(b)) slug.set(String(n), b)
  const taken = new Set([...known.map((k) => k.id), ...Object.keys(bref)])
  const names = new Map(); for (const [id, n] of list) names.set(plain(n), [...(names.get(plain(n)) ?? []), String(id)])
  const match = idMatcher(known), used = new Set(), out = new Map(), fresh = []
  for (const p of players) {
    const same = names.get(plain(p.name)) ?? []
    const nba = espn[p.playerId] ? String(espn[p.playerId]) : same.length === 1 ? same[0] : null
    let id = nba && slug.get(nba)
    if (!id || (used.has(id))) { const m = match(p); id = m.startsWith('bdl-') || used.has(m) ? null : m }
    if (!id) {
      const [first, ...rest] = plain(p.name).split(' '), stem = `${(rest.join('') || first).slice(0, 5)}${first.slice(0, 2)}`
      let i = 1; while (taken.has(`${stem}${String(i).padStart(2, '0')}`)) i++
      id = `${stem}${String(i).padStart(2, '0')}`; fresh.push(p.name)
    }
    taken.add(id); used.add(id); out.set(p.playerId, { id, nba: nba ? Number(nba) : null })
  }
  return { out, fresh }
}
const TOP = ['pts', 'trb', 'ast', 'stl', 'blk', 'tp']
/** Same shape as data/history/games.json, for one season. */
export function gameHighs(lines, nbaOf, first) {
  const players = {}
  for (const l of [...lines].sort((a, b) => a.date.localeCompare(b.date) || a.game.localeCompare(b.game))) {
    const id = nbaOf(l.playerId); if (!id) continue
    const p = (players[id] ??= [null, null]), r = (p[l.phase] ??= [0, 0, 0, 0, 0, 0, 0, 0, first, TOP.map(() => [-1, '', ''])])
    const tens = ['pts', 'trb', 'ast', 'stl', 'blk'].filter((k) => l[k] >= 10).length
    r[0]++; if (tens > 1) r[1]++; if (tens > 2) r[2]++; if (tens > 3) r[3]++
    ;[30, 40, 50, 60].forEach((n, i) => { if (l.pts >= n) r[4 + i]++ })
    TOP.forEach((k, i) => { if (l[k] > r[9][i][0]) r[9][i] = [l[k], l.date, l.opp === 'PHX' ? 'PHO' : l.opp] })
  }
  return players
}

/** One small file per game day, for the box scores on the home page. A row is BOX_ROW, starters first. */
export const BOX_ROW = ['id', 'name', 'team', 'start', 'min', 'pts', 'trb', 'ast', 'stl', 'blk', 'tov', 'pf', 'orb', 'drb', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta']
export function boxFiles(lines, store, nbaOf) {
  const key = (d, a, b) => [d, ...[a, b].sort()].join('|'), ids = new Map(store.games.filter((g) => g.state === 'final').map((g) => [key(g.date, g.home.tricode, g.away.tricode), g.id])), days = {}
  for (const l of [...lines].sort((a, b) => a.team.localeCompare(b.team) || Number(b.gs) - Number(a.gs) || b.min - a.min || b.pts - a.pts || a.name.localeCompare(b.name))) {
    const g = ids.get(key(l.date, l.team, l.opp)); if (!g || !(l.min > 0)) continue
    ;((days[l.date] ??= {})[g] ??= []).push([nbaOf(l.playerId) ?? 0, l.name, l.team, l.gs ? 1 : 0, ...BOX_ROW.slice(4).map((k) => l[k])])
  }
  return days
}

/** Everything the job writes, worked out in memory. */
export function buildSeason({ csv, store, league, current, espn, bref, list, bio, history, end, now, through }) {
  const season = seasonLabel(end), label = SDV_SOURCE.label
  const { lines, ...checks } = checkGames(toLines(parseCsv(csv), through), store)
  const regular = lines.filter((l) => l.phase === 0)
  if (!regular.length) return null
  const newSeason = league.season !== season
  if (newSeason) throw new Error(`the site is set to ${league.season}, but the games are from ${season}: start the new season by hand first`)
  const totals0 = playerTotals(regular), starts = new Map(); for (const l of regular) { const x = starts.get(l.playerId) ?? { gs: 0, n: 0 }; if (l.gs !== null) { x.gs += l.gs; x.n++ } starts.set(l.playerId, x) }
  const { out: who, fresh } = identify(playerTotals(lines), { espn, bref, list, known: league.box.rows.map((r) => ({ id: r.id, name: r.name, team: abbr(r.team) })) })
  const totals = totals0.map((t) => ({ ...t, id: who.get(t.playerId).id, gs: starts.get(t.playerId).gs, gsGames: starts.get(t.playerId).n, last: regular.reduce((m, l) => (l.playerId === t.playerId && l.date > m ? l.date : m), '') }))
  if (new Set(totals.map((t) => t.id)).size !== totals.length) throw new Error('two players got the same code')
  const invalid = regular.filter((l) => l.min > 0 && !validLine(l)); if (invalid.length > 3) throw new Error(`${invalid.length} box score lines do not add up`)
  let check = null
  if (current.source.label !== label) {
    // First run: must reproduce the last verified snapshot before it may replace it.
    const day = new Date(Date.parse(eastern(new Date(current.updatedAt)) + 'T12:00:00Z') - 86_400_000).toISOString().slice(0, 10)
    check = agreement(playerTotals(regular.filter((l) => l.date <= day)).map((t) => ({ ...t, id: who.get(t.playerId).id })), current.players)
    if (check.share < 0.95) throw new Error(`only ${check.matched} of ${check.checked} players match the verified snapshot of ${day}`)
  }
  const asOf = checks.newest, nbaOf = (id) => who.get(id)?.nba
  // A single corrected box score may take a game away; many falling means something is missing.
  const built = rebuildSeason({ totals, league, current, now, asOf, source: SDV_SOURCE, slack: 1 })
  const nbaById = new Map(totals.map((t) => [t.id, nbaOf(t.playerId)]))
  for (const p of built.current.players) if (nbaById.get(p.playerId)) p.nbaId = nbaById.get(p.playerId)
  // Marked so an all-time list for one team leaves out a season split between teams.
  const sides = new Map(); for (const l of regular) sides.set(l.playerId, (sides.get(l.playerId) ?? new Set()).add(l.team))
  const split = new Set(totals.filter((t) => sides.get(t.playerId).size > 1).map((t) => t.id))
  for (const p of built.current.players) if (split.has(p.playerId)) p.split = true
  built.current.coverageNote = `Every player with a ${season} regular-season game, added up from open box scores each morning.`
  const born = (id) => bio[String(nbaById.get(id))]?.born, age = (b) => { const d = new Date(now), x = new Date(b + 'T00:00:00Z'); return d.getUTCFullYear() - x.getUTCFullYear() - (d.getUTCMonth() * 31 + d.getUTCDate() < x.getUTCMonth() * 31 + x.getUTCDate() ? 1 : 0) }
  for (const r of built.league.box.rows) { const t = totals.find((x) => x.id === r.id); r.last = t.last; r.age ??= born(r.id) ? age(born(r.id)) : null }
  const adv = advancedStats(regular.filter((l) => l.min > 0).map((l) => ({ ...l, pos: built.league.box.rows.find((r) => r.id === who.get(l.playerId).id)?.pos ?? l.pos })))
  const rates = totals.flatMap((t) => (adv.has(t.playerId) ? [{ id: t.id, ...adv.get(t.playerId) }] : []))
  const nextLeague = { ...built.league, advanced: { asOf, source: { label: 'ABO calculation from open box scores', url: '/methodology#advanced' }, rows: rates.sort((a, b) => a.id.localeCompare(b.id)) } }
  validateRows(built.current.players, { previousCount: current.season === season ? current.players.length : 0 })
  const merged = mergeLeague(nextLeague, built.current); if (merged.length !== totals.length) throw new Error('season files are out of step')
  return {
    league: nextLeague, current: built.current,
    form: { season, updatedAt: now, asOf, source: SDV_SOURCE, rows: totals.map((t) => ({ id: t.id, dd: t.dd, td: t.td, last5: t.last5, last10: t.last10, last20: t.last20 })) },
    games: { through: asOf, season: end, players: gameHighs(lines, nbaOf, end) },
    history: addDay(history, season, rankingDay(asOf, season, merged)),
    boxes: boxFiles(lines, store, nbaOf),
    report: { asOf, players: totals.length, games: new Set(regular.map((l) => l.game)).size, check, fresh, ...checks },
  }
}

async function main() {
  const arg = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1] }
  const path = (p) => fileURLToPath(new URL('../data/' + p, import.meta.url)), read = (p, empty = null) => (existsSync(path(p)) ? JSON.parse(readFileSync(path(p), 'utf8')) : empty)
  const end = Number(process.env.SEASON_END_YEAR) || seasonEndYear(), now = new Date().toISOString()
  let csv
  if (arg('--file')) csv = readFileSync(arg('--file'), 'utf8')
  else { const r = await withRetries(() => fetch(FILE(end), { signal: AbortSignal.timeout(120_000) })); if (r.status === 404) { console.log(`No ${seasonLabel(end)} box scores yet. Nothing changed.`); return } if (!r.ok) throw new Error(`box scores: HTTP ${r.status}`); csv = await r.text() }
  const status = read('feeds/status.json', { feeds: {}, log: [] }), current = read('current-season.json')
  const out = buildSeason({ csv, store: read('feeds/games.json'), league: read('league/current.json'), current, espn: read('history/espn-ids.json'), bref: read('nba-player-ids.json').ids, list: read('players/nba-list.json').players, bio: read('history/bio.json'), history: read('league/rank-history.json'), end, now, through: arg('--through') ?? undefined })
  if (!out) { console.log('No regular-season games yet. Nothing changed.'); return }
  const { report: r } = out
  // The site can hold last night's games before the open file does. An older file must not take them away.
  const played = (l) => l.reduce((n, p) => n + p.g, 0)
  if (current.season === out.current.season && current.source.label === out.current.source.label && played(out.current.players) < played(current.players) - 15) { console.log(`The open file only reaches ${r.asOf} and has fewer games than the site. Nothing changed.`); return }
  console.log(`${r.players} players, ${r.games} games through ${r.asOf}.${r.check ? ` ${r.check.matched} of ${r.check.checked} match the last verified snapshot.` : ''}`)
  for (const [k, l] of [['Not counted', r.left], ['Points do not match the final score', r.wrong], ['No box score yet', r.missing], ['New players', r.fresh]]) if (l.length) console.log(`${k}: ${l.join(', ')}`)
  if (!process.argv.includes('--dry-run')) {
    const dir = fileURLToPath(new URL('../public/boxes/', import.meta.url)); mkdirSync(dir, { recursive: true })
    for (const [day, games] of Object.entries(out.boxes)) { const text = `{${Object.entries(games).map(([g, rows]) => `"${g}":[\n${rows.map((x) => JSON.stringify(x)).join(',\n')}\n]`).join(',\n')}}\n`, f = dir + day + '.json'; if (!existsSync(f) || readFileSync(f, 'utf8') !== text) writeFileSync(f, text) }
  }
  const same = JSON.stringify(current.players) === JSON.stringify(out.current.players) && current.source.label === out.current.source.label
  if (same) {
    console.log('Nothing new since the last run.')
    const f = status.feeds['player-stats']
    if (f && !f.ok) { delete f.error; status.feeds['player-stats'] = { ...f, ok: true, lastSuccess: now, lastAttempt: now }; writeFileSync(path('feeds/status.json'), JSON.stringify(status, null, 1) + '\n') } // the source is back
    return
  }
  if (process.argv.includes('--dry-run')) return
  const rows = (o) => { const { rows: list, ...rest } = o; return `${JSON.stringify(rest).slice(0, -1)},"rows":[\n${list.map((x) => JSON.stringify(x)).join(',\n')}\n]}\n` }
  const parts = Object.entries(out.league).map(([k, v]) => `${JSON.stringify(k)}: ${v?.rows ? `{"asOf":${JSON.stringify(v.asOf)},"source":${JSON.stringify(v.source)},"rows":[\n${v.rows.map((x) => JSON.stringify(x)).join(',\n')}\n]}` : JSON.stringify(v)}`)
  writeFileSync(path('league/current.json'), `{\n${parts.join(',\n')}\n}\n`)
  writeFileSync(path('current-season.json'), JSON.stringify(out.current, null, 1) + '\n')
  writeFileSync(path('feeds/form.json'), rows(out.form))
  writeFileSync(path('league/games.json'), `{"through":"${out.games.through}","season":${out.games.season},"players":{\n${Object.entries(out.games.players).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n')}\n}}\n`)
  writeFileSync(path('league/rank-history.json'), formatHistory(out.history))
  status.feeds['player-stats'] = { ok: true, lastSuccess: now, lastAttempt: now, source: SDV_SOURCE, records: r.players, players: r.players, teams: 30, note: `${r.players} players from ${r.games} box scores${arg('--file') ? ', the newest from Highlightly' : ''}` }
  status.log = [{ at: now, feed: 'player-stats', ok: true, note: `${r.players} players from ${r.games} box scores` }, ...status.log].slice(0, 80)
  writeFileSync(path('feeds/status.json'), JSON.stringify(status, null, 1) + '\n')
}
/** Writes a failure to the public log, so /data-status shows it and the last good data stays in place. */
function recordFailure(error) {
  const path = fileURLToPath(new URL('../data/feeds/status.json', import.meta.url)), status = JSON.parse(readFileSync(path, 'utf8')), at = new Date().toISOString(), note = String(error.message ?? error).slice(0, 200)
  status.feeds['player-stats'] = { ...status.feeds['player-stats'], ok: false, lastAttempt: at, error: note }
  status.log = [{ at, feed: 'player-stats', ok: false, note }, ...status.log].slice(0, 80)
  writeFileSync(path, JSON.stringify(status, null, 1) + '\n')
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { try { await main() } catch (e) { if (process.env.RECORD_FAILURES) recordFailure(e); throw e } }
