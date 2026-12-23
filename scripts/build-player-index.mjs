#!/usr/bin/env node
// Builds public/search/players.json (search) and public/careers/*.json (loaded when a profile opens).
//   node --import ./scripts/lib/register.mjs scripts/build-player-index.mjs [--check]
//
// Before careers are imported, the index is the whole NBA player list: a superset of everyone who
// qualifies, because the list has no appearance dates. After the import it is exactly the players with
// an appearance in the last 30 seasons, and any gap is printed and stored in data/players/report.json.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { bestRanks, eligible, label, sumRows } from '../lib/careers/careers.mjs'
import { SHARDS, shardOf } from '../lib/players/shard.mjs'
import { fold } from '../lib/players/search.mjs'
import { championSeasons } from '../lib/champions.ts'
import { BREAKERS } from '../lib/artwork.ts'
import { AWARD_VOTES } from '../lib/awards/history.ts'
import { LEAGUE_ROWS, LEAGUE_SEASON } from '../lib/league/store.ts'
import { franchiseAbbr, nbaPersonId } from '../lib/media.ts'
import { PLAYERS } from '../lib/shooting/history.ts'


/** Feed player → NBA person ID by unique name. Shared names need an entry in id-overrides.json. */
export function matchFeedPlayers(feed, list, overrides = {}, currentEnd = 0) {
  const by = new Map()
  for (const [id, name, active] of list) by.set(fold(name), [...(by.get(fold(name)) ?? []), { id, active }])
  const names = new Map()
  for (const p of feed) names.set(fold(p.name), (names.get(fold(p.name)) ?? 0) + 1)
  const ids = new Map()
  const unmatched = []
  for (const p of feed) {
    const hits = by.get(fold(p.name)) ?? []
    const active = hits.filter((h) => h.active)
    const id = overrides[p.playerId] ?? (hits.length === 1 && names.get(fold(p.name)) === 1 ? hits[0].id : p.last === currentEnd && active.length === 1 && names.get(fold(p.name)) === 1 ? active[0].id : null)
    if (id === null) unmatched.push({ feedId: p.playerId, name: p.name, reason: hits.length ? 'shared name' : 'not in the NBA list' })
    ids.set(p.playerId, id === null ? `bdl-${p.playerId}` : String(id))
  }
  return { ids, unmatched }
}

/** Archive details → the extra search columns: career years, position and every team code. */
export function archiveColumns(id, bio, span, live) {
  const b = bio[id]
  if (!b) return { years: '', pos: live?.pos ?? '', teams: live?.team ?? '', aka: [], pts: 0 }
  const s = span.get(String(id))
  // The archive ends in 2009–10, so only careers that clearly ended before then get a last year.
  const years = !s ? '' : s.to <= 2008 && !live ? (s.from === s.to ? label(s.from) : `${s.from - 1}–${s.to}`) : `Debut ${label(s.from)}`
  return { years, pos: live?.pos || b.pos || '', teams: [...new Set([live?.team, ...[...b.teams].reverse()].filter(Boolean))].join(' '), aka: b.aka ? [b.aka] : [], pts: s?.pts ?? 0 }
}

export function buildIndex({ list, aliases, careers, overrides, currentEnd, bio = {}, span = new Map() }) {
  const known = new Map() // extra weight and current team, from data already on the site
  const bump = (bref, n) => { const id = nbaPersonId(bref); if (id) known.set(String(id), (known.get(String(id)) ?? 0) + n) }
  for (const b of BREAKERS) bump(b.id, 40)
  for (const p of PLAYERS) bump(p.id, 15)
  for (const v of AWARD_VOTES) for (const c of v.candidates) bump(c.id, 4)
  for (const s of championSeasons) for (const p of s.players) bump(p.id, 2)
  const team = new Map(), livePos = new Map()
  const POS = { PG: 'G', SG: 'G', SF: 'F', PF: 'F', C: 'C' }
  for (const r of LEAGUE_ROWS) { const id = String(r.nbaId ?? nbaPersonId(r.id) ?? ''); if (id) { livePos.set(id, POS[r.pos] ?? r.pos?.[0] ?? ''); team.set(id, franchiseAbbr(r.team) ?? r.team); known.set(id, (known.get(id) ?? 0) + Math.round(r.pts)) } }

  if (!careers.length) {
    const rows = list.map(([id, name, active]) => {
      const on = active || team.has(String(id)) ? 1 : 0
      const x = archiveColumns(id, bio, span, on ? { pos: livePos.get(String(id)) ?? '', team: team.get(String(id)) ?? '' } : null)
      return [id, name, on, team.get(String(id)) ?? '', x.years, [...new Set([...(aliases[id] ?? []), ...x.aka])], (known.get(String(id)) ?? 0) + Math.round(x.pts / 1000), x.pos, x.teams]
    })
    return { rows, shards: null, report: { mode: 'all NBA players', indexed: rows.length, eligible: null, unmatched: [] } }
  }
  const ok = eligible(careers, currentEnd)
  const mine = new Map()
  for (const r of careers) if (ok.has(r.playerId)) mine.set(r.playerId, [...(mine.get(r.playerId) ?? []), r])
  const feed = [...mine].map(([playerId, rs]) => ({ playerId, name: rs.reduce((a, b) => (b.end >= a.end ? b : a)).name, last: Math.max(...rs.map((r) => r.end)) }))
  const { ids, unmatched } = matchFeedPlayers(feed, list, overrides, currentEnd)
  const best = bestRanks(careers)
  const listName = new Map(list.map(([id, name]) => [String(id), name]))
  const shards = Array.from({ length: SHARDS }, () => ({}))
  const rows = feed.map((p) => {
    const id = ids.get(p.playerId)
    const rs = mine.get(p.playerId).sort((a, b) => a.end - b.end || a.phase.localeCompare(b.phase) || a.first.localeCompare(b.first))
    const from = Math.min(...rs.map((r) => r.end)), to = p.last
    const latest = rs.filter((r) => r.end === to).reduce((a, b) => (b.first >= a.first ? b : a))
    const active = to === currentEnd ? 1 : 0
    shards[shardOf(id)][id] = { rows: rs.map(({ playerId: _p, name: _n, first: _f, ...r }) => r), best: best.get(p.playerId) ?? null }
    const total = sumRows(rs.filter((r) => r.phase === 'regular'))
    return [/^\d+$/.test(id) ? Number(id) : id, listName.get(id) ?? p.name, active, latest.team, from === to ? label(from) : `${from - 1}–${active ? 'now' : to}`, aliases[id] ?? [], (known.get(id) ?? 0) + Math.round((total?.pts ?? 0) / 1000)]
  })
  // Someone who debuted after the last import is already in the current-season data.
  const indexed = new Set(rows.map((r) => String(r[0])))
  for (const r of LEAGUE_ROWS) { const id = String(r.nbaId ?? nbaPersonId(r.id) ?? ''); if (id && !indexed.has(id)) rows.push([Number(id), r.name, 1, team.get(id), '', aliases[id] ?? [], known.get(id) ?? 0]) }
  rows.sort((a, b) => String(a[1]).localeCompare(String(b[1])) || String(a[0]).localeCompare(String(b[0])))
  if (new Set(rows.map((r) => r[0])).size !== rows.length) throw new Error('two feed players share one ID; add an override')
  return { rows, shards, report: { mode: 'last 30 seasons', indexed: rows.length, eligible: ok.size, unmatched } }
}

/** First and last archived season and career points for each player. */
export function archiveSpan(root) {
  const span = new Map()
  for (let i = 0; i < 16; i++) for (const [id, rows] of Object.entries(JSON.parse(readFileSync(`${root}public/careers-archive/${i}.json`, 'utf8')))) {
    const reg = rows.filter((r) => r[1] === 0)
    if (reg.length) span.set(id, { from: Math.min(...reg.map((r) => r[0])), to: Math.max(...reg.map((r) => r[0])), pts: reg.reduce((a, r) => a + r[5], 0) })
  }
  return span
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const read = (p) => JSON.parse(readFileSync(root + p, 'utf8'))
  const manifest = read('data/careers/manifest.json')
  // Only a complete import may narrow the index; a partial one would hide eligible players.
  const careers = manifest.complete ? readdirSync(root + 'data/careers/seasons').filter((f) => /^\d{4}\.json$/.test(f)).flatMap((f) => read('data/careers/seasons/' + f)) : []
  const { rows, shards, report } = buildIndex({ list: read('data/players/nba-list.json').players, aliases: read('data/players/aliases.json'), careers, overrides: read('data/careers/id-overrides.json'), bio: read('data/history/bio.json'), span: archiveSpan(root), currentEnd: Number(LEAGUE_SEASON.slice(0, 4)) + 1 })
  const text = `{"complete":${manifest.complete},"players":[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]}\n`
  const out = root + 'public/search/players.json'
  if (process.argv.includes('--check')) {
    if (!existsSync(out) || readFileSync(out, 'utf8') !== text) { console.error('Search index is out of date: run pnpm build:players'); process.exit(1) }
    console.log(`Search index is current: ${rows.length} players`)
  } else {
    writeFileSync(out, text)
    writeFileSync(root + 'data/players/report.json', JSON.stringify(report, null, 1) + '\n')
    if (shards) { mkdirSync(root + 'public/careers', { recursive: true }); shards.forEach((s, i) => writeFileSync(`${root}public/careers/${i}.json`, JSON.stringify(s))) }
    console.log(`Indexed ${rows.length} players (${report.mode}); eligible ${report.eligible ?? 'unknown until careers are imported'}; ${report.unmatched.length} without an NBA ID match`)
  }
}
