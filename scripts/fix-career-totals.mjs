#!/usr/bin/env node
// Applies data/careers/corrections.json to the season rows in public/careers-archive.
//   node scripts/fix-career-totals.mjs [--check]
// Run it after import-archive.mjs and build-modern.py. Safe to run again: a figure that is already right is left
// alone, and one that matches neither the old nor the new value stops the run, so a source update cannot be hidden.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const COLS = ['g', 'min', 'pts', 'trb', 'ast', 'stl', 'blk', 'tov', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta', 'orb', 'drb', 'pf']
const at = (k) => COLS.indexOf(k) + 3

/** Changes the shards and bio in place. Returns how many rows and figures changed. */
export function applyCorrections(doc, shards, bio) {
  let figures = 0, added = 0
  const list = (id) => (shards[Number(id) % shards.length][id] ??= [])
  const find = (id, end, phase, name) => { const l = list(id).filter((r) => r[0] === end && r[1] === phase); if (l.length !== 1) throw new Error(`${name} ${end}: ${l.length} rows`); return l[0] }
  const put = (row, k, was, now, name) => {
    const i = k === 'team' ? 2 : at(k)
    if (row[i] === now) return
    if (was !== undefined && row[i] !== was) throw new Error(`${name} ${row[0]} ${k}: expected ${was}, found ${row[i]}`)
    row[i] = now; figures++
  }
  for (const [key, { name, ...f }] of Object.entries(doc.box)) { const [id, end] = key.split('|'); const row = find(id, Number(end), 0, name); for (const [k, [was, now]] of Object.entries(f)) put(row, k, was, now, name) }
  for (const s of doc.set) {
    const row = find(s.id, s.end, s.phase, s.name)
    if (s.row) for (const k of COLS) put(row, k, undefined, s.row[k], s.name)
    for (const k of ['team', ...COLS]) if (s[k]) put(row, k, s[k][0] ?? undefined, s[k][1], s.name)
  }
  for (const a of doc.add) {
    const l = list(a.id), row = [a.end, a.phase, a.team, ...COLS.map((k) => a.line[k])]
    const had = l.findIndex((r) => r[0] === a.end && r[1] === a.phase)
    if (had >= 0) { if (JSON.stringify(l[had]) !== JSON.stringify(row)) throw new Error(`${a.name} ${a.end} already has a different row`) } else { l.push(row); added++ }
    l.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2].localeCompare(y[2]))
    const b = doc.bio[a.id]
    if (b && !bio[a.id]) bio[a.id] = { pos: b[0], h: b[1], w: b[2], college: b[3], born: b[4], draft: b[5], teams: [], stars: [] }
    for (const t of a.teams ?? [a.team]) if (!bio[a.id].teams.includes(t)) bio[a.id].teams.push(t)
  }
  return { figures, added }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url)), read = (f) => JSON.parse(readFileSync(root + f, 'utf8'))
  const reportPath = 'data/careers/archive-report.json', report = read(reportPath), bio = read('data/history/bio.json')
  const shards = Array.from({ length: report.shards }, (_, i) => read(`public/careers-archive/${i}.json`))
  const doc = read('data/careers/corrections.json'), done = applyCorrections(doc, shards, bio)
  console.log(`${done.figures} figures corrected, ${done.added} seasons added`)
  if (process.argv.includes('--check')) process.exit(done.figures || done.added ? 1 : 0)
  if (done.figures || done.added) {
    const rows = shards.flatMap((s) => Object.values(s).flat())
    Object.assign(report, { playersWithArchive: shards.reduce((a, s) => a + Object.keys(s).length, 0), regularRows: rows.filter((r) => r[1] === 0).length, playoffRows: rows.filter((r) => r[1] === 1).length, withPosition: Object.values(bio).filter((b) => b.pos).length, withHeight: Object.values(bio).filter((b) => b.h).length, withDraft: Object.values(bio).filter((b) => b.draft).length, corrections: { seasons: Object.keys(doc.box).length + doc.set.length, added: doc.add.length, file: 'data/careers/corrections.json' } })
    shards.forEach((s, i) => writeFileSync(`${root}public/careers-archive/${i}.json`, JSON.stringify(Object.fromEntries(Object.entries(s).sort((a, b) => a[0] - b[0])))))
    writeFileSync(root + 'data/history/bio.json', '{\n' + Object.entries(bio).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n') + '\n}\n')
    writeFileSync(root + reportPath, JSON.stringify(report, null, 2) + '\n')
  }
}
