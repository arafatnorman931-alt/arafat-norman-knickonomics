#!/usr/bin/env node
// Scheduled refresh from BALLDONTLIE. Runs in .github/workflows/live-data.yml.
//   node --import ./scripts/lib/register.mjs scripts/update-live-data.mjs           new results only (exits quickly when nothing finished)
//   … --full    re-read the whole season schedule
// Needs BALLDONTLIE_API_KEY; without it nothing is requested or changed. Each feed is validated on
// its own; a feed that fails keeps its last verified file and is marked failed in status.json.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { BDL_SOURCE, abbr, allows, countsForSeason, feedConfig, pagedClient, parseGame, parseInjury, parseStat } from '../lib/feeds/balldontlie.mjs'
import { agreement, idMatcher, playerTotals, standings, validLine, validateGames } from '../lib/feeds/season.mjs'
import { addDay, formatHistory, rankingDay } from '../lib/league/history.mjs'
import { mergeLeague } from '../lib/league/merge.mjs'
import { seasonEndYear, seasonLabel } from './lib/sources.mjs'

const REF = { PHX: 'PHO', BKN: 'BRK', CHA: 'CHO' } // the league file uses Basketball-Reference codes
const refCode = (t) => REF[t] ?? t
const r3 = (n) => Math.round(n * 1000) / 1000
export const eastern = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
const shift = (iso, days) => new Date(Date.parse(iso + 'T12:00:00Z') + days * 86_400_000).toISOString().slice(0, 10)

export const LINE = ['playerId', 'team', 'min', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta', 'drb', 'trb', 'ast', 'stl', 'blk', 'tov', 'pts', 'pm']
export function expandLogs(store) {
  return Object.entries(store.games).flatMap(([game, g]) => g.rows.map((row) => {
    const o = Object.fromEntries(LINE.map((k, i) => [k, row[i]]))
    const [name, pos] = store.players[o.playerId] ?? ['', '']
    return { ...o, game, date: g.date, name, pos }
  }))
}

/** Rebuilds both current-season files from game logs, keeping fields the feed does not carry. */
export function rebuildSeason({ totals, league, current, now, asOf, source = BDL_SOURCE, slack = 0 }) {
  const oldBox = new Map(league.box.rows.map((r) => [r.id, r]))
  const oldCur = new Map(current.players.map((p) => [p.playerId, p]))
  for (const [id, p] of oldCur) {
    const t = totals.find((x) => x.id === id)
    if (current.season === league.season && p.g >= 5 && (!t || t.g < p.g - slack)) throw new Error(`${p.name}: games fell from ${p.g} to ${t?.g ?? 0}`)
  }
  const pg = (t, k) => r3(t[k] / t.g)
  return {
    league: { ...league, box: { asOf, source, rows: totals.map((t) => {
      const o = oldBox.get(t.id)
      return { id: t.id, name: o?.name ?? t.name, age: o?.age ?? null, team: refCode(t.team), pos: o?.pos ?? t.pos, g: t.g, gs: t.gs ?? o?.gs ?? null, gsGames: t.gs !== undefined ? t.gsGames ?? t.g : o ? o.gsGames ?? o.g : null, mp: pg(t, 'min'), ...Object.fromEntries(['fga', 'fta', 'drb', 'trb', 'ast', 'stl', 'blk', 'tov', 'pts'].map((k) => [k, pg(t, k)])) }
    }).sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name)) } },
    current: { season: current.season, updatedAt: now, coverage: 'full', coverageNote: `Every player with a ${current.season} regular-season game, added up from verified box scores.`, source,
      players: totals.map((t) => {
        const o = oldCur.get(t.id)
        return { playerId: t.id, name: o?.name ?? oldBox.get(t.id)?.name ?? t.name, team: refCode(t.team), ...Object.fromEntries(['g', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta', 'pts', 'ast', 'trb', 'stl', 'blk', 'tov'].map((k) => [k, t[k]])), min: r3(t.min), ...(o?.nbaId ? { nbaId: o.nbaId } : {}) }
      }).sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name)) },
  }
}

async function main() {
  const cfg = feedConfig()
  if (!cfg.configured) { console.log('BALLDONTLIE_API_KEY is not set: the live feed is not connected. Nothing requested, nothing changed.'); return }
  const path = (p) => fileURLToPath(new URL('../data/' + p, import.meta.url))
  const read = (p, empty) => (existsSync(path(p)) ? JSON.parse(readFileSync(path(p), 'utf8')) : empty)
  const rows = (o, key) => { const { [key]: list, ...rest } = o; return `${JSON.stringify(rest).slice(0, -1)},"${key}":[\n${list.map((x) => JSON.stringify(x)).join(',\n')}\n]}\n` }
  const now = new Date().toISOString()
  const today = eastern(new Date())
  const end = Number(process.env.SEASON_END_YEAR) || seasonEndYear()
  const season = seasonLabel(end)
  const api = pagedClient(cfg)
  const status = read('feeds/status.json', { feeds: {}, log: [] })
  let league = read('league/current.json')
  let current = read('current-season.json')
  const leagueBefore = league
  const store = read('feeds/games.json', { season, updatedAt: null, games: [] })
  if (store.season !== season) { store.season = season; store.games = []; store.updatedAt = null }
  let changed = false

  async function feed(id, run) {
    const before = status.feeds[id] ?? {}
    try {
      const r = await run()
      if (!r) return
      status.feeds[id] = { ok: true, lastSuccess: now, lastAttempt: now, source: BDL_SOURCE, ...r }
      status.log = [{ at: now, feed: id, ok: true, note: r.note ?? `${r.records} records` }, ...status.log].slice(0, 80)
      changed = true
      console.log(`✓ ${id}: ${r.note ?? r.records}`)
    } catch (e) {
      console.warn(`✗ ${id}: ${e.message}`)
      if (before.ok === false && before.error === e.message) return
      status.feeds[id] = { ...before, ok: false, lastAttempt: now, error: e.message }
      status.log = [{ at: now, feed: id, ok: false, note: e.message }, ...status.log].slice(0, 80)
      changed = true
    }
  }

  const finals = () => store.games.filter((g) => g.state === 'final' && countsForSeason(g))
  const known = new Set(finals().map((g) => g.id))
  const full = process.argv.includes('--full') || !store.games.length || Date.now() - Date.parse(store.fullAt ?? 0) > 20 * 3600_000
  await feed('results', async () => {
    let raw
    if (full) {
      // Cup group games may be filed under their own season type; duplicates are removed by ID.
      raw = await api.all('games', { 'seasons[]': end - 1, season_type: 'regular' })
      raw.push(...await api.all('games', { 'seasons[]': end - 1, season_type: 'ist' }))
    } else raw = await api.all('games', { 'dates[]': [shift(today, -1), today] })
    const fresh = raw.map(parseGame)
    const by = new Map((full ? [] : store.games).map((g) => [g.id, g]))
    for (const g of fresh) by.set(g.id, g)
    const games = [...by.values()].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
    const playerGames = {}
    for (const p of current.season === season ? current.players : []) if (!/TM$/.test(p.team)) playerGames[abbr(p.team)] = Math.max(playerGames[abbr(p.team)] ?? 0, p.g)
    const table = validateGames(games, { previousFinals: known.size, playerGames })
    const added = games.filter((g) => g.state === 'final' && countsForSeason(g) && !known.has(g.id)).length
    if (!full && !added) return null
    store.games = games
    store.updatedAt = now
    if (full) store.fullAt = now
    writeFileSync(path('feeds/games.json'), rows(store, 'games'))
    writeFileSync(path('feeds/standings.json'), rows({ season, updatedAt: now, source: BDL_SOURCE, rows: table }, 'rows'))
    return { records: finals().length, teams: 30, note: `${finals().length} finished games (${added} new)` }
  })
  const newFinals = finals().some((g) => !known.has(g.id))

  if (allows(cfg.tier, 'all-star')) {
    const logs = read('feeds/player-games.json', { season, players: {}, games: {} })
    if (logs.season !== season) Object.assign(logs, { season, players: {}, games: {} })
    const need = finals().filter((g) => !logs.games[g.id])
    if (need.length) await feed('player-stats', async () => {
      const matcher = idMatcher(league.box.rows.map((r) => ({ id: r.id, name: r.name, team: abbr(r.team) })))
      for (let i = 0; i < need.length; i += 10) {
        const batch = need.slice(i, i + 10)
        const lines = (await api.all('stats', { 'game_ids[]': batch.map((g) => g.id) })).map(parseStat)
        for (const g of batch) {
          const mine = lines.filter((s) => s.game === g.id && validLine(s))
          for (const side of [g.home, g.away]) {
            const pts = mine.filter((s) => s.team === side.tricode).reduce((n, s) => n + s.pts, 0)
            if (pts !== side.score) throw new Error(`game ${g.id}: ${side.tricode} players total ${pts}, team scored ${side.score}`)
          }
          for (const s of mine) logs.players[s.playerId] = [s.name, s.pos]
          logs.games[g.id] = { date: g.date, rows: mine.map((s) => LINE.map((k) => (k === 'min' ? r3(s.min) : s[k]))) }
        }
      }
      const lines = expandLogs(logs)
      const withIds = (list) => playerTotals(list).map((t) => ({ ...t, id: matcher(t) }))
      const totals = withIds(lines)
      if (new Set(totals.map((t) => t.id)).size !== totals.length) throw new Error('two feed players matched one site player')
      if (current.season === season && current.source.label !== BDL_SOURCE.label) {
        // First import: must reproduce the last verified snapshot before it may replace it.
        const cutoff = shift(eastern(new Date(current.updatedAt)), -1)
        const a = agreement(withIds(lines.filter((l) => l.date <= cutoff)), current.players)
        if (a.share < 0.95) throw new Error(`only ${a.matched} of ${a.checked} players match the verified ${cutoff} snapshot`)
      }
      const asOf = today // the day the snapshot was taken, as in the earlier daily snapshots
      const next = rebuildSeason({ totals, league, current: { ...current, season }, now, asOf })
      league = next.league
      current = next.current
      writeFileSync(path('feeds/player-games.json'), `{"season":${JSON.stringify(season)},"players":${JSON.stringify(logs.players)},"games":{\n${Object.entries(logs.games).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}\n}}\n`)
      writeFileSync(path('feeds/form.json'), rows({ season, updatedAt: now, asOf, source: BDL_SOURCE, rows: totals.map((t) => ({ id: t.id, dd: t.dd, td: t.td, last5: t.last5, last10: t.last10, last20: t.last20 })) }, 'rows'))
      writeFileSync(path('current-season.json'), JSON.stringify(current, null, 1) + '\n')
      return { records: totals.length, players: totals.length, teams: new Set(totals.map((t) => t.team)).size, note: `${totals.length} players from ${Object.keys(logs.games).length} box scores` }
    })
    if (full || newFinals) await feed('injuries', async () => {
      const teams = new Map(store.games.flatMap((g) => [g.home, g.away]).map((t) => [t.id, t.tricode]))
      const list = (await api.all('player_injuries')).map(parseInjury)
      if (list.length < 15) throw new Error(`only ${list.length} injuries returned; the full league normally has far more`)
      const matcher = idMatcher(league.box.rows.map((r) => ({ id: r.id, name: r.name, team: abbr(r.team) })))
      league = { ...league, injuries: { asOf: today, source: BDL_SOURCE, rows: list.map((i) => { const team = teams.get(i.teamId) ?? ''; return { id: matcher({ ...i, team }), name: i.name, team: refCode(team), status: i.status, part: '', updated: today, timeline: i.timeline, note: i.note } }) } }
      return { records: list.length, players: list.length }
    })
  }
  if (allows(cfg.tier, 'goat') && full) await feed('contracts', async () => {
    const teams = new Map(store.games.flatMap((g) => [g.home, g.away]).map((t) => [t.id, t.tricode]))
    const matcher = idMatcher(league.box.rows.map((r) => ({ id: r.id, name: r.name, team: abbr(r.team) })))
    const list = []
    for (const [id, team] of teams) for (const c of await api.all('contracts/teams', { team_id: id, season: end - 1 })) {
      const name = [c.player?.first_name, c.player?.last_name].filter(Boolean).join(' ')
      if (name && Number(c.base_salary) > 0) list.push({ id: matcher({ name, team, playerId: c.player_id }), team: refCode(team), amount: Number(c.base_salary), name })
    }
    if (list.length < 400) throw new Error(`only ${list.length} contracts returned`)
    league = { ...league, salaries: { asOf: today, source: BDL_SOURCE, rows: list.sort((a, b) => b.amount - a.amount) } }
    return { records: list.length, players: new Set(list.map((x) => x.id)).size, teams: teams.size }
  })

  if (!changed) { console.log(`No newly finished games. ${api.requests} request(s).`); return }
  const parts = Object.entries(league).map(([k, v]) => `${JSON.stringify(k)}: ${v?.rows ? `{"asOf":${JSON.stringify(v.asOf)},"source":${JSON.stringify(v.source)},"rows":[\n${v.rows.map((x) => JSON.stringify(x)).join(',\n')}\n]}` : JSON.stringify(v)}`)
  if (league !== leagueBefore) writeFileSync(path('league/current.json'), `{\n${parts.join(',\n')}\n}\n`)
  if (status.feeds['player-stats']?.lastSuccess === now) {
    writeFileSync(path('league/rank-history.json'), formatHistory(addDay(read('league/rank-history.json', null), season, rankingDay(league.box.asOf, season, mergeLeague(league, current)))))
  }
  writeFileSync(path('feeds/status.json'), JSON.stringify(status, null, 1) + '\n')
  console.log(`Done with ${api.requests} request(s).`)
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
