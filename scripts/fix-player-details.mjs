#!/usr/bin/env node
// Applies data/players/detail-corrections.json to data/history/bio.json. Run it after import-archive.mjs and
// build-modern.py. Safe to run again; a value that is neither the old nor the new one stops the run.
//   node scripts/fix-player-details.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export function applyDetails(doc, bio) {
  let changed = 0
  for (const [id, { name, ...f }] of Object.entries(doc.players)) for (const [k, [was, now]] of Object.entries(f)) {
    const has = bio[id]?.[k] ?? null
    if (has === now) continue
    if (has !== was) throw new Error(`${name} ${k}: expected ${was}, found ${has}`)
    bio[id][k] = now; changed++
  }
  return changed
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url)), read = (f) => JSON.parse(readFileSync(root + f, 'utf8'))
  const bio = read('data/history/bio.json'), changed = applyDetails(read('data/players/detail-corrections.json'), bio)
  console.log(`${changed} player details corrected`)
  if (process.argv.includes('--check')) process.exit(changed ? 1 : 0)
  if (changed) writeFileSync(root + 'data/history/bio.json', '{\n' + Object.entries(bio).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n') + '\n}\n')
}
