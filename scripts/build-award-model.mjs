#!/usr/bin/env node
// Fits and tests every award formula on past seasons, then writes data/awards/model.json.
//   node --import ./scripts/lib/register.mjs scripts/build-award-model.mjs DIR     DIR holds player_box files named 2004.csv to 2026.csv
// Learns only from TRAIN seasons and is judged on TEST seasons it never saw. Run once a year, after a finished season.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { features } from '../lib/awards/features.mjs'
import { FORMULAS, POOLS, chancesOf, clutchParts, coachParts, counted, playerParts, production, scoreOf, softmax } from '../lib/awards/model.mjs'
import { parseCsv, toLines } from './update-season.mjs'
const h = await import('../lib/history/store.ts'), { AWARD_VOTES } = await import('../lib/awards/history.ts')
const root = (p) => fileURLToPath(new URL('../' + p, import.meta.url)), read = (p) => JSON.parse(readFileSync(root(p), 'utf8'))
const dir = process.argv[2], FROM = 2007, TO = 2026, TRAIN_TO = 2018, STAGES = [0.2, 0.35, 0.5, 0.65, 0.8, 1]
const espn = read('data/history/espn-ids.json'), bref = read('data/nba-player-ids.json').ids, winners = read('data/awards/winners.json').awards, finals = read('data/awards/finalists.json')
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+(jr|sr|ii|iii|iv|v)$/, '').trim()
const debut = new Map(); for (const r of h.ROWS) if (!(debut.get(r.id) <= r.end)) debut.set(r.id, r.end)
const names = new Map(); for (const p of h.INDEX) names.set(plain(p.name), [...(names.get(plain(p.name)) ?? []), p.id])
const swing = new Map(); { const { fields, rows } = read('data/ratings/players.json'), at = Object.fromEntries(fields.map((f, i) => [f, i])); for (const r of rows) if (r[at.phase] === 0 && r[at.end] >= 2003 && r[at.onOff] !== null && r[at.onOff] !== undefined && r[at.offOff] !== undefined) { const on = 100 * (r[at.onPts] / r[at.onOff] - r[at.onAgainst] / r[at.onDef]), off = 100 * (r[at.offPts] / r[at.offOff] - r[at.offAgainst] / r[at.offDef]); if (Number.isFinite(on - off)) swing.set(`${r[0]}|${r[at.end]}`, on - off) } }

// ——— One row of features per player, season and point of the season ———
const seasons = new Map(), done = new Map()
const nbaId = (p, end) => { if (espn[p.id]) return String(espn[p.id]); const l = (names.get(plain(p.name)) ?? []).filter((id) => h.rowsOf(id, 0).some((r) => r.end === end)); return l.length === 1 ? l[0] : '' }
for (let end = 2004; end <= TO; end++) {
  const all = toLines(parseCsv(readFileSync(`${dir}/${end}.csv`, 'utf8'))).filter((l) => l.phase === 0), per = new Map(), stages = {}
  for (const stage of end < FROM ? [1] : STAGES) {
    let lines = all
    if (stage < 1) { const days = [...new Set(all.map((l) => l.date))].sort(), seen = new Set(); const total = new Set(all.map((l) => l.game)).size; let cut = days.at(-1); for (const d of days) { for (const l of all) if (l.date === d) seen.add(l.game); if (seen.size >= stage * total) { cut = d; break } } lines = all.filter((l) => l.date <= cut) }
    const sw = new Map(); if (stage === 1) for (const l of lines) if (!sw.has(l.playerId)) { const v = swing.get(`${espn[l.playerId]}|${end}`); if (v !== undefined) sw.set(l.playerId, v) }
    const f = features(lines, { onOff: sw })
    for (const p of f.players) { p.nba = nbaId(p, end); p.rookie = !!p.nba && debut.get(p.nba) === end; const past = [1, 2, 3].map((k) => done.get(end - k)?.get(p.nba)).filter((x) => x && x.g >= 20), last = done.get(end - 1)?.get(p.nba); if (last && last.g >= 0.4 * last.teamG && last.mp >= 10) p.prior = { last: production(last), best: Math.max(...past.map(production)), second: debut.get(p.nba) === end - 1 } }
    stages[stage] = f
  }
  done.set(end, new Map(stages[1].players.filter((p) => p.nba).map((p) => [p.nba, p]))); if (end >= FROM) seasons.set(end, stages)
  console.error(end, stages[1].players.length, 'players', stages[1].players.filter((p) => !p.nba).length, 'unmatched')
}
const lastPct = (end) => { const m = new Map(); const src = seasons.get(end - 1)?.[1]; if (src) return Object.fromEntries([...src.teams.values()].map((t) => [t.team, t.pct])); return Object.fromEntries(Object.entries(read('data/history/teams.json').seasons).filter(([k]) => k.startsWith(`${end - 1}|`)).map(([k, v]) => [({ NJN: 'BKN', SEA: 'OKC', NOH: 'NOP', NOO: 'NOP', PHO: 'PHX', CHR: 'CHA' })[k.slice(5)] ?? k.slice(5), v[0] / (v[0] + v[1])])) }

// ——— What voters decided ———
/** Cleared by the league although they had fewer than 65 games. */
const CLEARED = { 2026: finals.cleared2026 }
const idOf = (c, end) => { if (/^nba-\d+$/.test(c.id)) return c.id.slice(4); if (bref[c.id]) return String(bref[c.id]); const l = (names.get(plain(c.name)) ?? []).filter((id) => h.rowsOf(id, 0).some((r) => r.end === end)); return l[0] ?? '' }
function truth(award, end) {
  const picks = new Map(), info = FORMULAS[award]
  if (award === 'coy') { for (const w of winners.coy.filter((w) => w[0] === end)) picks.set(({ NJN: 'BKN', SEA: 'OKC', NOH: 'NOP', PHO: 'PHX' })[w[3]] ?? w[3], 1); return picks }
  if (info.picks) { for (const w of winners[award].filter((w) => w[0] === end)) picks.set(w[1], award === 'all-nba' ? [0, 5, 3, 1][w[4]] : [0, 2, 1][w[4]]) }
  else { const v = AWARD_VOTES.find((x) => x.award === award && x.season === `${end - 1}–${String(end).slice(-2)}`); if (v) for (const c of v.candidates) { const id = idOf(c, end); if (id) picks.set(id, c.points) } else for (const w of winners[award].filter((w) => w[0] === end)) picks.set(w[1], 1) }
  return picks
}
const won = (award, end) => winners[award].filter((w) => w[0] === end)
function table(award, end, stage) {
  const f = seasons.get(end)[stage], info = FORMULAS[award]
  const rows = award === 'coy' ? coachParts(f.teams, lastPct(end)).map((x) => ({ ...x, key: x.p.id })) : playerParts(f.players, f.teams).filter((x) => POOLS[info.pool].test(x.p) && !(info.rule65 && end >= 2024 && stage === 1 && counted(x.p) < 65 && !CLEARED[end]?.includes(x.p.nba))).map((x) => ({ ...x, key: x.p.nba }))
  const t = truth(award, end), sum = [...t.values()].reduce((a, b) => a + b, 0)
  return { end, rows, y: rows.map((r) => (t.get(r.key) ?? 0) / sum), t }
}

// ——— Fitting: a choice model. The chance voters pick a player rises with his score. ———
const keys = (award) => Object.keys(FORMULAS[award].start).filter((k) => k !== 'sentiment')
const start = (award) => { const k = keys(award), s = k.reduce((n, x) => n + FORMULAS[award].start[x], 0); return Object.fromEntries(k.map((x) => [x, FORMULAS[award].start[x] / s])) }
const loss = (data, w, heat) => data.reduce((n, d) => { const p = softmax(d.rows.map((r) => scoreOf(r.parts, w)), heat); return n - d.y.reduce((a, y, i) => a + (y ? y * Math.log(Math.max(1e-9, p[i])) : 0), 0) }, 0) / data.length
const bestHeat = (data, w) => { let b = 1, l = Infinity; for (let i = 1; i <= 80; i++) { const v = loss(data, w, i / 4); if (v < l) { l = v; b = i / 4 } } return b }
/** Coefficients are pulled toward the starting formula; `hold` says how hard. None may go below zero, so no statistic can count against its own meaning. */
function fit(data, award, hold) {
  const k = keys(award), w0 = start(award), h0 = bestHeat(data, w0), b0 = k.map((x) => w0[x] * h0); let b = [...b0], step = 0.5
  const X = data.map((d) => d.rows.map((r) => k.map((x) => r.parts[x])))
  for (let it = 0; it < 1500; it++) {
    const g = k.map((_, j) => 2 * hold * (b[j] - b0[j]))
    data.forEach((d, i) => { const s = X[i].map((x) => x.reduce((n, v, j) => n + v * b[j], 0)), p = softmax(s, 1); X[i].forEach((x, r) => { const e = (p[r] - d.y[r]) / data.length; for (let j = 0; j < k.length; j++) g[j] += e * x[j] }) })
    b = b.map((v, j) => Math.max(0, v - step * g[j])); if (it % 300 === 299) step *= 0.6
  }
  const sum = b.reduce((a, c) => a + c, 0); return { w: Object.fromEntries(k.map((x, j) => [x, b[j] / sum])), heat: sum }
}
const rankOf = (d, w) => { const s = d.rows.map((r) => ({ r, s: scoreOf(r.parts, w) })).sort((a, b) => b.s - a.s); return s }
function judge(data, w, award) {
  const n = FORMULAS[award].picks, res = data.map((d) => {
    const l = rankOf(d, w), top = [...d.t].sort((a, b) => b[1] - a[1]), wins = award === 'coy' ? [...d.t.keys()] : n ? [...d.t.keys()] : won(award, d.end).map((x) => x[1])
    const at = wins.map((id) => l.findIndex((x) => x.r.key === id) + 1).filter(Boolean), best = at.length ? Math.min(...at) : null, hits = n ? l.slice(0, n).filter((x) => d.t.has(x.r.key)).length : null
    const votes = !n && d.t.size > 3 ? top.slice(0, 3).filter(([id]) => l.slice(0, 5).some((x) => x.r.key === id)).length : null
    return { end: d.end, best, hits, votes, l }
  })
  return { res, seasons: data.length, first: res.filter((r) => r.best === 1).length, three: res.filter((r) => r.best && r.best <= 3).length, five: res.filter((r) => r.best && r.best <= 5).length, hits: n ? res.reduce((a, r) => a + r.hits, 0) : null, of: n ? data.length * n : null }
}
const out = { built: new Date().toISOString().slice(0, 10), train: [FROM, TRAIN_TO], test: [TRAIN_TO + 1, TO], stages: STAGES, awards: {} }, ends = [...seasons.keys()], HOLD = [0.003, 0.01, 0.03, 0.1, 0.3, 1]
const r3 = (v) => Math.round(v * 1000) / 1000
for (const award of Object.keys(FORMULAS)) {
  if (award === 'apoy' || award === 'clutch') continue
  const all = ends.map((e) => table(award, e, 1)), train = all.filter((d) => d.end <= TRAIN_TO), test = all.filter((d) => d.end > TRAIN_TO), w0 = start(award)
  // How hard to hold on to the starting formula is chosen inside the training seasons only.
  const cv = (hold) => train.reduce((n, d) => { const m = fit(train.filter((x) => x !== d), award, hold); return n + loss([d], m.w, m.heat) }, 0)
  const hold = HOLD.map((x) => [cv(x), x]).sort((a, b) => a[0] - b[0])[0][1], tuned = fit(train, award, hold)
  // The starting formula stays unless the fitted one also predicts left-out training seasons better.
  const base = train.reduce((n, d) => n + loss([d], w0, bestHeat(train.filter((x) => x !== d), w0)), 0), N0 = FORMULAS[award].picks
  // Team awards are about naming the right players, so they are chosen by that count.
  const named = (pick) => train.reduce((n, d) => n + judge([d], pick(d), award).hits, 0)
  const use = (N0 ? named((d) => fit(train.filter((x) => x !== d), award, hold).w) > named(() => w0) : cv(hold) < base) ? tuned.w : w0
  // For the chances: the same recipe, learned without the season being predicted.
  const blind = new Map(all.map((d) => [d.end, use === w0 ? w0 : fit(all.filter((x) => x !== d), award, hold).w]))
  const J = (w) => { const a = judge(train, w, award), b = judge(test, w, award); return { train: a, test: b } }, first = J(w0), fin = J(use)
  // Chances: every season is predicted by a model that never saw it, at the same point of the season.
  const chance = {}
  for (const stage of STAGES) {
    const data = stage === 1 ? all : ends.map((e) => table(award, e, stage)), one = !FORMULAS[award].picks, pts = []
    if (one) {
      let ll = 0, flat = 0, hit = 0, said = 0
      const Y = data.map((d) => { const w = award === 'coy' ? [...d.t.keys()] : won(award, d.end).map((x) => x[1]); return { ...d, y: d.rows.map((r) => (w.includes(r.key) ? 1 / w.length : 0)) } })
      // Heat and doubt are learned together. Doubt starts at one season in twenty: a surprise the tests cannot rule out.
      const like = (d, w, k, e) => { const p = chancesOf(d.rows.map((r) => scoreOf(r.parts, w)), k, e); return -d.y.reduce((n, y, i) => n + (y ? y * Math.log(Math.max(1e-6, p[i])) : 0), 0) }
      const learnTwo = (l, w = use) => { let b = [1, 0.05], m = Infinity; for (let i = 1; i <= 40; i++) for (const e of [0.05, 0.1, 0.15, 0.2, 0.3, 0.4]) { const v = l.reduce((n, d) => n + (d.y.some(Boolean) ? like(d, w, i / 4, e) : 0), 0); if (v < m) { m = v; b = [i / 4, e] } } return b }
      for (const d of Y) { const wd = blind.get(d.end), [k, e] = learnTwo(Y.filter((x) => x !== d), wd), l = rankOf(d, wd), p = chancesOf(l.map((x) => x.s), k, e), w = d.rows.filter((_, i) => d.y[i] > 0).map((r) => r.key), at = l.findIndex((x) => w.includes(x.r.key)); ll -= Math.log(at < 0 ? 1e-4 : p[at]); flat -= Math.log(at < 0 ? 1e-4 : at < 10 ? 0.09 : 0.1 / (l.length - 10)); hit += at === 0; said += p[0]; l.slice(0, 10).forEach((x, i) => pts.push([p[i], w.includes(x.r.key) ? 1 : 0])) }
      const [heat, doubt] = learnTwo(Y)
      const n = Y.length, bins = [[0, 0.1], [0.1, 0.25], [0.25, 0.5], [0.5, 1.01]].map(([a, b]) => { const l = pts.filter((x) => x[0] >= a && x[0] < b); return [a, Math.min(1, b), l.length, l.length ? r3(l.reduce((s, x) => s + x[0], 0) / l.length) : null, l.length ? r3(l.reduce((s, x) => s + x[1], 0) / l.length) : null] })
      const se = Math.sqrt(Math.max(0.01, (said / n) * (1 - said / n)) / n)
      chance[stage] = { heat, doubt, /** The highest chance any test gave anyone. Beyond it nothing has been checked. */ ceiling: r3(Math.max(...pts.map((x) => x[0]))), n, favorite: r3(said / n), won: r3(hit / n), loss: r3(ll / n), flat: r3(flat / n), bins, ok: n >= 15 && ll < flat && Math.abs(said / n - hit / n) <= 1.5 * se }
    } else {
      const N = FORMULAS[award].picks, gap = (d, w = blind.get(d.end)) => { const l = rankOf(d, w), cut = (l[N - 1].s + l[N].s) / 2; return l.slice(0, 40).map((x) => [x.s - cut, d.t.has(x.r.key) ? 1 : 0]) }, G = data.map((d) => gap(d)), sig = (v) => 1 / (1 + Math.exp(-v))
      const learn = (l) => { let b = [0, 1]; for (let i = 0; i < 400; i++) { const g = [0, 0]; for (const [x, y] of l) { const e = sig(b[0] + b[1] * x) - y; g[0] += e / l.length; g[1] += (e * x) / l.length } b = [b[0] - 3 * g[0], b[1] - 3 * g[1]] } return b }
      let brier = 0, naive = 0, n = 0; G.forEach((g, i) => { const b = learn(G.filter((_, j) => j !== i).flat()); g.forEach(([x, y], r) => { const p = sig(b[0] + b[1] * x); brier += (p - y) ** 2; naive += ((r < N ? 0.6 : 0.2) - y) ** 2; n++; pts.push([p, y]) }) })
      const bins = [[0, 0.2], [0.2, 0.4], [0.4, 0.6], [0.6, 0.8], [0.8, 1.01]].map(([a, b]) => { const l = pts.filter((x) => x[0] >= a && x[0] < b); return [a, Math.min(1, b), l.length, l.length ? r3(l.reduce((s, x) => s + x[0], 0) / l.length) : null, l.length ? r3(l.reduce((s, x) => s + x[1], 0) / l.length) : null] })
      chance[stage] = { line: learn(data.map((d) => gap(d, use)).flat()).map(r3), n: data.length, brier: r3(brier / n), naive: r3(naive / n), bins, ok: brier < naive && bins.every((b) => b[2] < 20 || Math.abs(b[3] - b[4]) <= 0.12) }
    }
  }
  const brief = (j) => ({ seasons: j.seasons, first: j.first, three: j.three, five: j.five, hits: j.hits, of: j.of })
  const label = (r) => (award === 'coy' ? r.key : r.p.name)
  const results = [...fin.train.res, ...fin.test.res].map((r) => ({ end: r.end, rank: r.best, hits: r.hits, votes: r.votes, top: r.l.slice(0, FORMULAS[award].picks ? 0 : 5).map((x) => [x.r.key, label(x.r)]) }))
  const cut = finals.awards[award] ? Object.entries(finals.awards[award]).map(([end, l]) => { const r = [...fin.train.res, ...fin.test.res].find((x) => x.end === Number(end)); return r ? [Number(end), l.filter((n) => r.l.slice(0, 10).some((x) => plain(x.r.p.name) === plain(n) || x.r.key === n)).length, l.length] : null }).filter(Boolean) : null
  out.awards[award] = { weights: Object.fromEntries(Object.entries(use).map(([k, v]) => [k, r3(v)])), start: Object.fromEntries(Object.entries(w0).map(([k, v]) => [k, r3(v)])), changed: use !== w0, hold, before: { train: brief(first.train), test: brief(first.test) }, after: { train: brief(fin.train), test: brief(fin.test) }, chance, results, finalists: cut }
  const o = out.awards[award]; console.log(award, JSON.stringify(o.weights), 'changed', o.changed, 'hold', hold, '\n  start  train', JSON.stringify(o.before.train), 'test', JSON.stringify(o.before.test), '\n  final  train', JSON.stringify(o.after.train), 'test', JSON.stringify(o.after.test), '\n  chance', STAGES.map((s) => `${s}:${chance[s].ok ? 'ok' : 'NO'} ${chance[s].favorite ?? chance[s].brier}/${chance[s].won ?? chance[s].naive}`).join(' '), 'finalists', JSON.stringify(cut))
}
// Clutch Player of the Year began in 2022–23. Four seasons cannot fit or calibrate anything, so the starting formula is only checked.
{ const meta = read('data/ratings/meta.json').clutch, w = start('clutch'), res = Object.keys(meta).map(Number).filter((e) => seasons.has(e)).map((end) => { const f = seasons.get(end)[1], by = new Map(playerParts(f.players, f.teams).map((x) => [x.p.nba, x])), l = clutchParts(meta[end].map((r) => [r[0], ...r.slice(-8)]), (id) => by.get(id)).filter((x) => POOLS.clutch.test(x.p)).map((x) => ({ x, s: scoreOf(x.parts, w) })).sort((a, b) => b.s - a.s); return { end, rank: l.findIndex(({ x }) => x.p.nba === won('clutch', end)[0][1]) + 1, top: l.slice(0, 5).map(({ x }) => [x.p.nba, x.p.name]) } })
  out.awards.clutch = { weights: w, start: w, changed: false, results: res, after: { test: { seasons: res.length, first: res.filter((r) => r.rank === 1).length, three: res.filter((r) => r.rank && r.rank <= 3).length, five: res.filter((r) => r.rank && r.rank <= 5).length } } }; console.log('clutch', JSON.stringify(res)) }
// ABO Player of the Year: the owner's formula, never tuned to votes. Past winners by the same sums.
const w = Object.fromEntries(Object.entries(FORMULAS.apoy.start).map(([k, v]) => [k, v / 100]))
out.awards.apoy = { weights: w, start: w, changed: false, past: ends.map((end) => { const f = seasons.get(end)[1], l = playerParts(f.players, f.teams).filter((x) => POOLS.stars.test(x.p)).map((x) => ({ x, s: scoreOf(x.parts, w) })).sort((a, b) => b.s - a.s); return { end, top: l.slice(0, 5).map(({ x, s }) => [x.p.nba, x.p.name, x.p.team, r3(s)]), mvp: won('mvp', end)[0]?.[1] } }) }
console.log('apoy', out.awards.apoy.past.map((p) => `${p.end} ${p.top[0][1]}${p.top[0][0] === p.mvp ? '=' : ''}`).join(', '))
// Last season, for the leap over last year.
out.prior = { season: TO, players: Object.fromEntries([...new Set([0, 1, 2].flatMap((k) => [...done.get(TO - k).keys()]))].flatMap((id) => { const last = done.get(TO).get(id); if (!last || last.g < 0.4 * last.teamG || last.mp < 10) return []; const past = [0, 1, 2].map((k) => done.get(TO - k).get(id)).filter((x) => x && x.g >= 20); return [[id, [r3(production(last)), r3(Math.max(...past.map(production))), debut.get(id) === TO ? 1 : 0, r3(last.pts), r3(last.trb), r3(last.ast)]]] })), teams: Object.fromEntries([...seasons.get(TO)[1].teams.values()].map((t) => [t.team, r3(t.pct)])) }
if (!process.argv.includes('--dry')) writeFileSync(root('data/awards/model.json'), JSON.stringify(out).replace(/\{"end"/g, '\n{"end"').replace(/"(\w[\w-]*)":\{"weights"/g, '\n"$1":{"weights"') + '\n')
