#!/usr/bin/env node
// Once a year, after a finished season is added: last season's production for every player and team, and how
// the Most Improved and Coach of the Year formulas did against every past winner.
//   node --import ./scripts/lib/register.mjs scripts/build-award-context.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { MIP, clutchScore, coyScore, mipScore, production, weights } from '../lib/league/more-races.mjs'
const h = await import('../lib/history/store.ts')
const path = (p) => fileURLToPath(new URL('../data/' + p, import.meta.url)), read = (p) => JSON.parse(readFileSync(path(p), 'utf8'))
const winners = read('awards/winners.json').awards, reg = h.ROWS.filter((r) => r.phase === 0 && r.min)
const by = new Map(reg.map((r) => [`${r.id}|${r.end}`, r])), mine = new Map(); for (const r of reg) mine.set(r.id, [...(mine.get(r.id) ?? []), r])
const prior = (id, end) => { const p = by.get(`${id}|${end - 1}`), before = (mine.get(id) ?? []).filter((r) => r.end < end && r.g >= 20); return p && p.g >= MIP.priorShare * h.seasonGames(end - 1) && p.min / p.g >= MIP.priorMinutes && before.length ? { last: production(p), best: Math.max(...before.map(production)), second: h.rowsOf(id, 0)[0].end === end - 1 } : null }
/** `cap`: with very few seasons to learn from, the best fit is far too sure of itself, so the average favorite is held to this share. */
function fit(seasons, cap) {
  const share = (s, k) => { const w = weights(s.x, k), z = w.reduce((a, b) => a + b, 0); return w.map((v) => v / z) }
  const like = (k) => seasons.reduce((t, s) => t + Math.log(Math.max(1e-6, s.rank ? share(s, k)[s.rank - 1] : 0)), 0)
  let steepness = 0, top = -Infinity; for (let i = 1; i <= 600; i++) { const k = i / 100 * (seasons[0].x[0] < 5 ? 10 : 1), l = like(k); if (l > top) { top = l; steepness = k } }
  const favorite = (k) => seasons.reduce((t, s) => t + share(s, k)[0], 0) / seasons.length
  if (cap) while (favorite(steepness) > cap) steepness = Math.round((steepness - 0.01) * 100) / 100
  return { steepness, seasons: seasons.length, from: seasons[0].end, to: seasons.at(-1).end, favoriteWon: seasons.filter((s) => s.rank === 1).length, topFive: seasons.filter((s) => s.rank && s.rank <= 5).length, averageFavorite: Math.round(seasons.reduce((t, s) => t + share(s, steepness)[0], 0) / seasons.length * 1000) / 10, results: seasons.map((s) => [s.end, s.favorite, s.winner, s.rank || null]) }
}
const mip = winners.mip.filter((w) => w[0] <= h.LAST).map(([end, id, winner]) => {
  const l = reg.filter((r) => r.end === end && r.g >= MIP.share * h.seasonGames(end) && r.min / r.g >= MIP.minutes).flatMap((r) => { const p = prior(r.id, end); return p ? [{ id: r.id, s: mipScore(production(r), p.last, p.best, p.second) }] : [] }).sort((a, b) => b.s - a.s)
  return { end, winner, favorite: h.nameOf(l[0].id), x: l.map((r) => r.s), rank: l.findIndex((r) => r.id === id) + 1 }
})
const seasons = read('history/teams.json').seasons, pct = {}; for (const [k, v] of Object.entries(seasons)) { const [y, t] = k.split('|'); (pct[y] ??= {})[t] = v[0] / (v[0] + v[1]) }
// The same franchise under its earlier name.
const was = { BKN: ['NJN'], OKC: ['SEA'], MEM: ['VAN'], NOP: ['NOH'], NOH: ['NOO', 'CHA'], NOO: ['NOH'], CHA: ['CHR'], WAS: ['WA1'], LAC: ['SDC'], SAC: ['KCK'] }
const lastPct = (y, t) => [t, ...(was[t] ?? [])].map((c) => pct[y - 1]?.[c]).find((v) => v !== undefined)
const code = { PHX: 'PHO', WSB: 'WA1' }
const coy = winners.coy.filter((w) => w[0] >= 1980 && w[0] <= h.LAST).map(([end, , coach, team]) => {
  const l = Object.keys(pct[end]).flatMap((t) => { const p = lastPct(end, t); return p === undefined ? [] : [{ t, s: coyScore(pct[end][t], p) }] }).sort((a, b) => b.s - a.s)
  return { end, winner: `${coach} (${team})`, favorite: h.teamName(l[0].t), x: l.map((r) => r.s), rank: l.findIndex((r) => r.t === (code[team] ?? team)) + 1 }
})
// Clutch Player of the Year has existed only since 2022–23, so this test is small.
const meta = read('ratings/meta.json').clutch, clutch = winners.clutch.filter((w) => meta[w[0]]).map(([end, id, winner]) => {
  const l = [...meta[end]].sort((a, b) => b[3] - a[3] || b[8] - a[8])
  return { end, winner, favorite: h.nameOf(String(l[0][0])), x: l.map((c) => clutchScore(c[3], 82)), rank: l.findIndex((c) => String(c[0]) === String(id)) + 1 }
})
const end = h.LAST + 1, players = Object.fromEntries([...mine.keys()].flatMap((id) => { const p = prior(id, end); return p ? [[id, [p.last, p.best, p.second ? 1 : 0].map((v) => Math.round(v * 1000) / 1000)]] : [] }))
const out = { season: h.LAST, races: { mip: fit(mip), coy: fit(coy), clutch: fit(clutch, 0.5) }, teams: Object.fromEntries(Object.keys(pct[h.LAST]).map((t) => [t === 'PHO' ? 'PHX' : t, Math.round(pct[h.LAST][t] * 10000) / 10000])), players }
writeFileSync(path('awards/context.json'), JSON.stringify(out).replace(/\],\[/g, '],\n[').replace(/,"(\d+)":/g, ',\n"$1":') + '\n')
for (const [k, v] of Object.entries(out.races)) console.log(k, 'steepness', v.steepness, `favorite won ${v.favoriteWon}, top five ${v.topFive} of ${v.seasons}, average favorite ${v.averageFavorite}%`)
