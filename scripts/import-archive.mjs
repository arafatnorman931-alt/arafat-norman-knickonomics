#!/usr/bin/env node
// Rebuilds everything ABO takes from the DatabaseBasketball archive (free reuse with attribution).
//   git clone https://github.com/briandk/2009-nba-data /tmp/archive
//   node --import ./scripts/lib/register.mjs scripts/import-archive.mjs --dir /tmp/archive/data [--check]
// Writes public/careers-archive/*.json (season rows), data/history/bio.json (height, weight, position,
// college, birth date, draft, teams, All-Star Games), data/history/teams.json and the import report.
// Then run scripts/build-modern.py and scripts/fix-career-totals.mjs and
// scripts/fix-player-details.mjs, which apply the proven corrections.
// Same input, same output: safe to run again. --check compares without writing.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { fold } from '../lib/players/search.mjs'

export const SHARDS = 16
/** First season (end year) the league kept each statistic. Earlier zeros in the archive mean "not recorded". */
export const TRACKED = { min: 1952, trb: 1951, stl: 1974, blk: 1974, oreb: 1974, drb: 1974, tov: 1978, tp: 1980 }

export function parseCsv(text) {
  const [head, ...lines] = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim())
  const cells = (l) => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) ?? []).map((c) => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"').trim())
  const keys = cells(head)
  // "Conley, Jr." was exported with a loose comma, which pushes every later column one place right.
  // So was "University of California, Berkeley", which put the city in the birth date.
  return lines.map((l) => { const c = cells(l); if (keys[4] === 'team' && c[4] === 'Jr.') c.splice(4, 1); if (keys[9] === 'college' && c[10] && c.length > keys.length && /^\d{4}-/.test(c[11])) c.splice(9, 2, `${c[9]}, ${c[10]}`); return Object.fromEntries(keys.map((k, i) => [k, c[i] ?? ''])) })
}
/** Codes the archive uses in a few rows → the code it uses for the same team everywhere else. */
const TEAM_FIXES = { SAN: 'SAS', NEW: 'NJN', NOR: 'NOH', SL1: 'ST1', PHW: 'PH1' }
const teamCode = (t) => { const c = t.toUpperCase(); return TEAM_FIXES[c] ?? c }
/** Some heights carry a half inch (rounded up, as published lists do) and one a stray minus sign. */
export const inches = (v) => Math.round(Math.abs(Number(v)) || 0)
const num = (v) => (/^-?\d+$/.test(v ?? '') ? Number(v) : 0)

/** One archive line → [end, phase, team, g, min, pts, trb, ast, stl, blk, tov, fg, fga, tp, tpa, ft, fta, oreb, drb, pf] */
export function toRow(r, phase) {
  const end = num(r.year) + 1
  const kept = (k, v) => (end >= TRACKED[k] ? num(v) : null)
  return [end, phase, teamCode(r.team), num(r.gp), kept('min', r.minutes) || null, num(r.pts), kept('trb', r.reb), num(r.asts), kept('stl', r.stl), kept('blk', r.blk), kept('tov', r.turnover), num(r.fgm), num(r.fga), kept('tp', r.tpm), kept('tp', r.tpa), num(r.ftm), num(r.fta), kept('oreb', r.oreb), kept('drb', r.dreb), num(r.pf)]
}
/** Points must equal 2 × field goals + threes + free throws, and makes can never exceed attempts. */
export const valid = (r) => r[3] > 0 && r[11] <= r[12] && r[15] <= r[16] && (r[13] ?? 0) <= (r[14] ?? 0) && r[5] === 2 * r[11] + (r[13] ?? 0) + r[15]

export function buildArchive({ regular, playoffs, players, draft, allstar, ids, names, teamCodes, typos = {}, fixes = {} }) {
  const idOf = (r) => { const code = r.ilkid.toUpperCase(); return ids[code === 'SMITHCH01' && num(r.year) > 1997 ? 'SMITHCH03' : code] }
  const nba = (r) => r.leag !== 'A'
  const out = new Map(), teams = new Map(), unmatched = new Set()
  let invalid = 0
  for (const [phase, list] of [[0, regular], [1, playoffs]]) {
    const by = new Map()
    for (const raw of list.filter(nba)) {
      const key0 = `${raw.ilkid.trim().toUpperCase()}|${raw.year}|${raw.team.trim()}`, right = phase === 1 && key0 in fixes ? fixes[key0] : undefined
      if (right === null) continue
      const r = right ? { ...raw, ilkid: right } : raw
      const id = idOf(r)
      if (!id) { unmatched.add(r.ilkid.toUpperCase()); continue }
      const row = toRow(r, phase)
      const key = id + '|' + row[0]
      by.set(key, [...(by.get(key) ?? []), row])
      if (row[2] !== 'TOT') teams.set(id, [...(teams.get(id) ?? []), [row[0], row[2]]])
    }
    for (const [key, rows] of by) {
      // A combined row already contains its team splits: never count both.
      const tot = rows.filter((r) => r[2] === 'TOT')
      for (const r of tot.length ? tot.slice(0, 1) : rows) {
        if (!valid(r)) { invalid++; continue }
        const id = key.split('|')[0]
        out.set(id, [...(out.get(id) ?? []), r])
      }
    }
  }
  for (const rows of out.values()) rows.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].localeCompare(b[2]))

  const bio = {}
  const info = new Map(players.map((p) => [p.ilkid.toUpperCase(), p]))
  const picks = new Map(draft.filter((d) => d.leag === 'N' && d.ilkid && d.ilkid !== 'NULL').map((d) => [d.ilkid.toUpperCase(), d]))
  const stars = new Map()
  for (const s of allstar) if (s.leag === 'N') { const id = idOf(s) ?? typos[s.ilkid.toUpperCase()]; if (!id) throw new Error('All-Star without a player: ' + s.ilkid + ' ' + s.lastname); stars.set(id, new Set([...(stars.get(id) ?? []), num(s.year) + 1])) }
  const clean = (v) => (v && v !== 'NULL' ? v : null)
  for (const code of Object.keys(ids)) {
    const id = ids[code]
    if (!out.has(String(id))) continue
    const p = info.get(code), d = picks.get(code)
    const seen = [...new Set((teams.get(id) ?? []).sort((a, b) => a[0] - b[0]).map(([, t]) => t))]
    const archiveName = p ? `${p.firstname} ${p.lastname}` : null
    const old = bio[id] ?? {}
    const born = clean(p?.birthdate)?.slice(0, 10)
    bio[id] = {
      ...(archiveName && fold(archiveName) !== fold(names.get(String(id)) ?? '') ? { aka: archiveName } : {}),
      pos: clean(p?.position) ?? old.pos ?? null,
      h: num(p?.h_feet) ? num(p.h_feet) * 12 + inches(p.h_inches) : old.h ?? null,
      w: num(p?.weight) || old.w || null,
      college: clean(p?.college) ?? old.college ?? null,
      born: born && !/^(0|1[0-8]|2)/.test(born) ? born : old.born ?? null,
      draft: d && num(d.draft_round) ? [num(d.draft_year), num(d.draft_round), num(d.selection), teamCode(d.team)] : old.draft ?? null,
      teams: seen, // The archive lists one star before his first season; nobody can be picked before his debut.
      stars: [...(stars.get(id) ?? [])].filter((y) => y >= Math.min(...out.get(String(id)).map((r) => r[0]))).sort((a, b) => a - b),
    }
  }
  const known = new Set([...teamCodes, 'TOT'])
  for (const [id, rows] of out) for (const t of [...rows.map((r) => r[2]), ...bio[id].teams]) if (!known.has(t)) throw new Error(`unknown team code ${t} for player ${id}`)
  for (const id of out.keys()) if (!names.has(id)) throw new Error('archive maps to an ID outside the player list: ' + id)
  return { rows: out, bio, invalid, unmatched: [...unmatched].sort() }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const dir = process.argv[process.argv.indexOf('--dir') + 1]
  if (!process.argv.includes('--dir') || !dir) { console.error('Pass --dir <archive data folder>'); process.exit(1) }
  const csv = (f) => parseCsv(readFileSync(`${dir}/${f}.csv`, 'utf8'))
  const { matched, reviewed, allStarTypos, playoffFixes } = JSON.parse(readFileSync(root + 'data/careers/archive-ids.json', 'utf8'))
  const names = new Map(JSON.parse(readFileSync(root + 'data/players/nba-list.json', 'utf8')).players.map(([id, n]) => [String(id), n]))
  const { rows, bio, invalid, unmatched } = buildArchive({ regular: csv('player_regular_season'), playoffs: csv('player_playoffs'), players: csv('players'), draft: csv('draft'), allstar: csv('player_allstar'), ids: { ...matched, ...reviewed }, names, typos: allStarTypos, fixes: playoffFixes, teamCodes: csv('teams').map((t) => t.team) })
  const all = [...rows.values()].flat()
  const span = (phase) => { const y = all.filter((r) => r[1] === phase).map((r) => r[0]); return [Math.min(...y), Math.max(...y)] }
  const reportPath = root + 'data/careers/archive-report.json'
  const { sourceBlobs, source } = JSON.parse(readFileSync(reportPath, 'utf8'))
  const report = {
    source, coverage: { regular: span(0), playoffs: span(1) }, indexed: names.size, playersWithArchive: rows.size,
    regularRows: all.filter((r) => r[1] === 0).length, playoffRows: all.filter((r) => r[1] === 1).length,
    withPosition: Object.values(bio).filter((b) => b.pos).length, withHeight: Object.values(bio).filter((b) => b.h).length,
    withDraft: Object.values(bio).filter((b) => b.draft).length, allStars: Object.values(bio).filter((b) => b.stars.length).length,
    unmatched, unmatchedOrAmbiguous: unmatched.length, invalidRowsSkipped: invalid, shards: SHARDS, partial: true, sourceBlobs,
  }
  const teams = Object.fromEntries(csv('teams').filter((t) => t.leag !== 'A').map((t) => [t.team, [t.location, t.name].filter((x) => x && x !== 'NULL').join(' ')]))
  const season = {}
  for (const t of csv('team_season')) if (t.leag === 'N') season[`${num(t.year) + 1}|${t.team}`] = [['won'], ['lost'], ['o_fgm'], ['o_fga'], ['o_3pm'], ['o_ftm'], ['o_fta'], ['o_oreb'], ['o_reb'], ['o_asts'], ['o_to'], ['o_pf'], ['o_pts'], ['d_pts'], ['d_fgm'], ['d_fga'], ['d_reb'], ['d_oreb']].map(([k]) => num(t[k])).concat(Math.round(Number(t.pace || 0) * 100) / 100)
  const files = [[reportPath, JSON.stringify(report, null, 2) + '\n'], [root + 'data/history/bio.json', '{\n' + Object.entries(bio).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n') + '\n}\n'], [root + 'data/history/teams.json', JSON.stringify({ names: teams, seasonFields: ['won', 'lost', 'fg', 'fga', 'tp', 'ft', 'fta', 'orb', 'trb', 'ast', 'tov', 'pf', 'pts', 'oppPts', 'oppFg', 'oppFga', 'oppTrb', 'oppOrb', 'pace'], seasons: season }) + '\n']]
  for (let i = 0; i < SHARDS; i++) files.push([`${root}public/careers-archive/${i}.json`, JSON.stringify(Object.fromEntries([...rows].filter(([id]) => Number(id) % SHARDS === i).sort((a, b) => a[0] - b[0])))])
  if (process.argv.includes('--check')) {
    const off = files.filter(([p, t]) => { try { return readFileSync(p, 'utf8') !== t } catch { return true } })
    if (off.length) { console.error('Out of date: ' + off.map(([p]) => p.replace(root, '')).join(', ')); process.exit(1) }
  } else { mkdirSync(root + 'data/history', { recursive: true }); for (const [p, t] of files) writeFileSync(p, t) }
  console.log(`${rows.size} players, ${report.regularRows} regular-season and ${report.playoffRows} playoff rows, ${report.withHeight} heights, ${report.withDraft} draft picks; ${invalid} invalid rows skipped; unmatched: ${unmatched.join(', ') || 'none'}`)
}
