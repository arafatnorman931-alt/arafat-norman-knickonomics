#!/usr/bin/env node
// Analytic Breakers artwork pipeline (planning only — it never spends credits).
//   node scripts/artwork.mjs            validate the manifest and print the generation plan
//   node scripts/artwork.mjs --prompts  also print every prompt
//
// Generation is done with Higgsfield (default image model, 21:9 for banners, 4:5 for mobile)
// ONLY after the owner approves. Save results to public/artwork/<slug>/banner.webp and
// mobile.webp (resize/compress with sharp, ~1800×600 and ~800×1000), then set
// players[].assets in data/artwork/manifest.json. The site switches to the artwork automatically
// and labels it "Illustrative AI artwork".

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const m = JSON.parse(readFileSync(resolve(ROOT, 'data/artwork/manifest.json'), 'utf8'))

export function validateManifest(manifest) {
  const errors = []
  const slugs = new Set()
  for (const p of manifest.players) {
    if (slugs.has(p.slug)) errors.push(`duplicate slug ${p.slug}`)
    slugs.add(p.slug)
    if (!p.headline) errors.push(`${p.name}: missing headline`)
    for (const f of p.facts) {
      if (f.verified && !f.source?.url?.startsWith('https://')) errors.push(`${p.name}: verified fact without a source: ${f.text}`)
      if (!f.verified && p.prompts.banner.includes(f.text)) errors.push(`${p.name}: unverified fact used in a prompt: ${f.text}`)
    }
    for (const k of ['banner', 'mobile', 'mambaAnimation']) {
      const a = p.assets[k]
      if (a && !a.startsWith('/artwork/')) errors.push(`${p.name}: asset path must live under /artwork/: ${a}`)
    }
    for (const u of Object.values(p.assets.source ?? {})) if (!String(u).startsWith('https://')) errors.push(`${p.name}: bad source URL ${u}`)
    if ((p.artText ?? []).length && !p.headline) errors.push(`${p.name}: artText without a headline`)
  }
  return errors
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const errors = validateManifest(m)
  if (errors.length) {
    console.error(errors.join('\n'))
    process.exit(1)
  }
  const todo = m.players.filter((p) => !p.assets.source?.banner)
  const images = todo.length * 2 + (m.players.find((p) => p.prompts.animation && !p.assets.source?.mambaAnimation) ? 1 : 0)
  console.log(`Manifest OK: ${m.players.length} players, ${m.players.reduce((n, p) => n + p.facts.filter((f) => f.verified).length, 0)} verified facts.`)
  console.log(`To generate: ${todo.length} banners × 2 formats${images % 2 ? ' + Kobe mamba animation' : ''} ≈ ${todo.length * 2 * m.generation.estimatedCreditsPerImage}+ credits at ~${m.generation.estimatedCreditsPerImage}/image (video/animation priced separately).`)
  console.log(`Approved: ${m.generation.approved ? 'yes' : 'NO — ask the owner first'}`)
  if (process.argv.includes('--prompts')) for (const p of todo) console.log(`\n## ${p.name}\n${p.prompts.banner}`)
}
