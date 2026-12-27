#!/usr/bin/env node
// Player stats the same night. The open box scores (SportsDataverse) arrive the next morning; until then this fills in the
// finished games they do not have yet, from Highlightly, in the same columns. The usual scripts then build everything from
// one file, and the open box scores replace these lines as soon as they arrive.
//   node --import ./scripts/lib/register.mjs scripts/night.mjs --out <folder>   writes box.csv (when there is something new) and state.json
// Nothing is guessed: a game is used only when every line adds up and both teams' points equal the final score.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { countsForSeason } from '../lib/feeds/balldontlie.mjs'
import { hlGet, hlLines, hlLineup, hlMatches } from '../lib/feeds/highlightly.mjs'
import { validLine } from '../lib/feeds/season.mjs'
import { seasonEndYear } from './lib/sources.mjs'
import { FILE, parseCsv, plain, toLines, withRetries } from './update-season.mjs'

const HOUR = 3_600_000, key = (d, a, b) => [d, ...[a, b].sort()].join('|')
/** Finished games the open file lacks, and whether any game is still to come. */
export function plan(store, lines, onSite, now = Date.now()) {
  const have = new Set(lines.map((l) => key(l.date, l.team, l.opp))), since = new Date(now - 60 * HOUR).toISOString().slice(0, 10)
  const need = store.games.filter((g) => g.state === 'final' && (countsForSeason(g) || g.postseason) && g.date >= since && !have.has(key(g.date, g.home.tricode, g.away.tricode)))
  const ahead = store.games.filter((g) => ['scheduled', 'live'].includes(g.state) && g.startUtc && Math.abs(Date.parse(g.startUtc) - now) < 6 * HOUR)
  return { need, fresh: need.filter((g) => !onSite(g)), ahead: ahead.length }
}
/** Why a box score cannot be used, or null. */
export function flaw(lines, g) {
  for (const t of [g.home, g.away]) {
    const l = lines.filter((x) => x.team === t.tricode && x.min > 0); if (l.length < 5) return `only ${l.length} players for ${t.tricode}`
    const bad = l.find((x) => !validLine(x) || !Number.isInteger(x.orb) || !Number.isInteger(x.pf)); if (bad) return `${bad.name}: the line does not add up`
    const pts = l.reduce((n, x) => n + x.pts, 0); if (pts !== t.score) return `${t.tricode} players have ${pts} points, the team ${t.score}`
  }
  return null
}
/** ESPN's player number, which the open file uses: from his own rows, else through his NBA ID. */
export function whoIs(rows, espn, list) {
  const mine = new Map(), any = new Map(), nba = new Map(), back = new Map(Object.entries(espn).map(([e, n]) => [String(n), e]))
  for (const r of rows) { const n = plain(r.athlete_display_name), v = { id: String(Number(r.athlete_id)), name: r.athlete_display_name, pos: r.athlete_position_abbreviation }; mine.set(`${toTeam(r)}|${n}`, v); any.set(n, any.has(n) && any.get(n)?.id !== v.id ? null : v) }
  for (const [id, n] of list) { const k = plain(n); nba.set(k, nba.has(k) ? null : String(id)) }
  return (l) => { const n = plain(l.name), e = nba.get(n) && back.get(nba.get(n)); return mine.get(`${l.team}|${n}`) ?? any.get(n) ?? (e ? { id: e, name: l.name, pos: '' } : null) }
}
const toTeam = (r) => toLines([{ ...r, season_type: '2', did_not_play: 'false', minutes: '1', game_date: '' }])[0]?.team ?? r.team_abbreviation
/** The lines as rows of the open file. Who started is not sent, so it is left empty. */
export function asRows(head, lines, g, who) {
  const rows = lines.filter((l) => l.min > 0).map((l) => {
    const p = who(l); if (!p) return { lost: l.name }
    const home = l.team === g.home.tricode, us = home ? g.home : g.away, them = home ? g.away : g.home
    const v = { game_id: `hl-${g.id}`, season_type: g.postseason ? '3' : '2', game_date: g.date, athlete_id: p.id, athlete_display_name: p.name, athlete_position_abbreviation: p.pos, team_abbreviation: l.team, opponent_team_abbreviation: them.tricode, home_away: home ? 'home' : 'away', team_score: us.score, starter: '', did_not_play: 'false', plus_minus: l.pm ?? '', minutes: l.min, points: l.pts, rebounds: l.trb, offensive_rebounds: l.orb, defensive_rebounds: l.drb, assists: l.ast, steals: l.stl, blocks: l.blk, turnovers: l.tov, fouls: l.pf, field_goals_made: l.fg, field_goals_attempted: l.fga, three_point_field_goals_made: l.tp, three_point_field_goals_attempted: l.tpa, free_throws_made: l.ft, free_throws_attempted: l.fta }
    return { row: head.map((h) => { const x = String(v[h] ?? ''); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x }).join(',') }
  })
  return { rows: rows.flatMap((r) => r.row ?? []), lost: rows.flatMap((r) => r.lost ?? []) }
}

/** Games whose lineup is worth asking for: about to start or on, and not known yet. */
export const dueLineups = (store, have, now = Date.now()) => store.games.filter((g) => ['scheduled', 'live'].includes(g.state) && g.startUtc && !have[g.id] && Date.parse(g.startUtc) - now < 35 * 60_000 && now - Date.parse(g.startUtc) < 4 * HOUR)
/** Who each team's best player is among those available tonight. Only that choice is stored, never the lineup. */
async function lineups(store, out, path, now = Date.now()) {
  const file = path('data/highlights/lineups.json'), games = JSON.parse(readFileSync(file, 'utf8')).games, due = dueLineups(store, games, now); if (!due.length) return
  const { fromLineup } = await import('../lib/highlights/stars.ts'), { LEAGUE_ROWS } = await import('../lib/league/store.ts')
  // Final box scores come first, so enough requests are kept back for every game still to finish.
  const keep = 10 + 2 * store.games.filter((g) => ['scheduled', 'live'].includes(g.state) && g.startUtc && Math.abs(Date.parse(g.startUtc) - now) < 12 * HOUR).length
  let left = null, found = 0
  for (const date of [...new Set(due.map((g) => g.date))]) {
    const cache = `${out}/matches-${date}.json`; let list
    if (existsSync(cache)) list = JSON.parse(readFileSync(cache, 'utf8')); else { const r = await hlGet('/matches', { league: 'NBA', date, timezone: 'America/New_York', limit: 100 }); left = r.left; list = hlMatches(r.json); writeFileSync(cache, JSON.stringify(list)) }
    for (const g of due.filter((x) => x.date === date)) {
      if (left !== null && left < keep) { console.log('Lineups wait: the remaining requests are kept for box scores.'); break }
      const m = list.find((x) => x.home.team === g.home.tricode && x.away.team === g.away.tricode); if (!m) continue
      const r = await hlGet(`/lineups/${m.id}`), l = hlLineup(r.json); left = r.left
      const away = fromLineup(LEAGUE_ROWS, g.away.tricode, l.away), home = fromLineup(LEAGUE_ROWS, g.home.tricode, l.home)
      if (away && home) { games[g.id] = { date, away, home }; found++ }
    }
  }
  const since = new Date(now - 4 * 24 * HOUR).toISOString().slice(0, 10), rows = Object.entries(games).filter(([, g]) => g.date >= since)
  if (found) writeFileSync(file, `{"games":{\n${rows.map(([id, g]) => `${JSON.stringify(id)}:${JSON.stringify(g)}`).join(',\n')}\n}}\n`)
  console.log(`Lineups: ${found} of ${due.length} found.${left === null ? '' : ` ${left} requests left today.`}`)
}

async function main() {
  const i = process.argv.indexOf('--out'), out = i < 0 ? '/tmp/night' : process.argv[i + 1]; mkdirSync(out, { recursive: true })
  const path = (p) => fileURLToPath(new URL('../' + p, import.meta.url)), read = (p) => JSON.parse(readFileSync(path(p), 'utf8')), end = Number(process.env.SEASON_END_YEAR) || seasonEndYear()
  const say = (s) => { writeFileSync(`${out}/state.json`, JSON.stringify(s)); console.log(`${s.note}${s.ahead ? ` ${s.ahead} games still to finish.` : ''}`) }
  const store = read('data/feeds/games.json'), onSite = (g) => { const f = path(`public/boxes/${g.date}.json`); return existsSync(f) && !!JSON.parse(readFileSync(f, 'utf8'))[g.id] }
  try { await lineups(store, out, path) } catch (e) { console.log(`Lineups: ${e.message}`) }
  // Nothing finished since the last look: no file is read and no request is spent.
  const first = plan(store, [], onSite); if (!first.fresh.length) return say({ ready: false, ahead: first.ahead, waiting: 0, note: 'No newly finished games.' })
  const res = await withRetries(() => fetch(FILE(end), { signal: AbortSignal.timeout(120_000) })); if (!res.ok) throw new Error(`box scores: HTTP ${res.status}`)
  const csv = (await res.text()).trimEnd() + '\n', head = csv.slice(0, csv.indexOf('\n')).trim().split(',').map((h) => h.replace(/^"|"$/g, '')), raw = parseCsv(csv), p = plan(store, toLines(raw), onSite)
  const saved = existsSync(`${out}/games.json`) ? JSON.parse(readFileSync(`${out}/games.json`, 'utf8')) : {}, who = whoIs(raw, read('data/history/espn-ids.json'), read('data/players/nba-list.json').players), notes = [], add = []
  const todo = p.need.filter((g) => !saved[g.id]); let left = null
  for (const date of [...new Set(todo.map((g) => g.date))]) {
    const r = await hlGet('/matches', { league: 'NBA', date, timezone: 'America/New_York', limit: 100 }), list = hlMatches(r.json); left = r.left
    for (const g of todo.filter((x) => x.date === date)) {
      if (left !== null && left < 5) { notes.push('the daily limit is nearly used'); break }
      const m = list.find((x) => key(date, x.home.team, x.away.team) === key(date, g.home.tricode, g.away.tricode)); if (!m || !/finish/i.test(m.state)) { notes.push(`${g.away.tricode} at ${g.home.tricode} is not finished there yet`); continue }
      try { const b = await hlGet(`/box-score/${m.id}`), lines = hlLines(b.json, m), bad = flaw(lines, g); left = b.left; if (bad) notes.push(`${g.away.tricode} at ${g.home.tricode}: ${bad}`); else saved[g.id] = lines } catch (e) { notes.push(`${g.away.tricode} at ${g.home.tricode}: ${e.message}`) }
    }
  }
  writeFileSync(`${out}/games.json`, JSON.stringify(saved))
  let used = 0, dates = []
  for (const g of p.need) if (saved[g.id]) { const r = asRows(head, saved[g.id], g, who); if (r.lost.length) { notes.push(`${g.away.tricode} at ${g.home.tricode}: no player ID for ${r.lost.join(', ')}`); continue } add.push(...r.rows); used++; dates.push(g.date) }
  // Something is new when a game has not been shown yet, from either source.
  const ready = p.fresh.some((g) => dates.includes(g.date) && saved[g.id]) || first.fresh.length > p.fresh.length
  if (ready) writeFileSync(`${out}/box.csv`, csv + add.join('\n') + (add.length ? '\n' : ''))
  say({ ready, ahead: p.ahead, waiting: p.need.length - used, night: dates.sort().at(-1) ?? '', note: `${p.need.length} finished games not in the open file, ${used} filled in.${left === null ? '' : ` ${left} requests left today.`}${notes.length ? ` ${notes.join('. ')}.` : ''}` })
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
