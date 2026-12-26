#!/usr/bin/env node
// Every morning, after the box scores are in: this season's award races, with the same formulas that were tested on
// past seasons (data/awards/model.json). Writes data/awards/races.json (full cases) and race-index.json (short lists).
//   node --import ./scripts/lib/register.mjs scripts/build-awards.mjs [--file box.csv]
// Every earlier day is worked out again from the box scores up to that day, so movement never depends on a missed run.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { features } from '../lib/awards/features.mjs'
import { FORMULAS, POOLS, chancesOf, clutchParts, coachParts, counted, display, playerParts, production, rule65, scoreOf } from '../lib/awards/model.mjs'
import { countsForSeason } from '../lib/feeds/balldontlie.mjs'
import { seasonEndYear, seasonLabel } from './lib/sources.mjs'
import { checkGames, parseCsv, toLines, withRetries } from './update-season.mjs'
const h = await import('../lib/history/store.ts'), { LEAGUE_ROWS } = await import('../lib/league/store.ts'), { nbaPersonId } = await import('../lib/media.ts')
const root = (p) => fileURLToPath(new URL('../' + p, import.meta.url)), read = (p) => JSON.parse(readFileSync(root(p), 'utf8'))
const arg = process.argv.indexOf('--file'), end = Number(process.env.SEASON_END_YEAR) || seasonEndYear()
let csv; if (arg > 0) csv = readFileSync(process.argv[arg + 1], 'utf8'); else { const r = await withRetries(() => fetch(`https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_player_boxscores/player_box_${end}.csv`, { signal: AbortSignal.timeout(120_000) })); if (!r.ok) throw new Error(`box scores: HTTP ${r.status}`); csv = await r.text() }
const model = read('data/awards/model.json'), store = read('data/feeds/games.json'), espn = read('data/history/espn-ids.json'), coaches = read('data/league/coaches.json').coaches, ladder = read('data/awards/mvp-ladder.json'), now = read('data/ratings/now.json')
if (model.prior.season !== end - 1) throw new Error(`the award model was built through ${model.prior.season}: run build-award-model.mjs for the new season`)
// The same checked games the statistics pages use: scores must match and the Cup final is left out.
const lines = checkGames(toLines(parseCsv(csv)), store).lines.filter((l) => l.phase === 0), days = [...new Set(lines.map((l) => l.date))].sort(), through = days.at(-1)
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+(jr|sr|ii|iii|iv|v)$/, '').trim()
const rows = LEAGUE_ROWS.map((r) => ({ r, nba: String(r.nbaId ?? nbaPersonId(r.id) ?? '') })), byNba = new Map(rows.filter((x) => x.nba).map((x) => [x.nba, x.r])), byName = new Map(); for (const x of rows) byName.set(plain(x.r.name), [...(byName.get(plain(x.r.name)) ?? []), x])
const who = (p) => { const id = espn[p.id] && String(espn[p.id]); if (id && byNba.has(id)) return id; const l = byName.get(plain(p.name)) ?? []; return l.length === 1 ? l[0].nba : id ?? '' }
const debut = new Set(h.ROWS.map((r) => r.id)), dec = (v, d = 1) => (Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : null)
const total = store.games.filter(countsForSeason).length, fresh = (Date.parse(through) - Date.parse(ladder.date)) / 864e5
const said = Math.abs(fresh) <= 21 ? new Map(ladder.order.map((n, i) => [plain(n), i + 1])) : null

/** Everyone ranked for one award on one day. Players ruled out by the 65-game rule are kept aside. */
function rank(award, f, parts, last) {
  const info = FORMULAS[award], w = { ...model.awards[award].weights }
  if (award === 'mvp' && last && said) { for (const k of Object.keys(w)) w[k] *= 0.95; w.sentiment = 0.05 }
  const l = award === 'coy' ? coachParts(f.teams, model.prior.teams) : award === 'clutch' ? clutchParts(now.clutch.map((r) => [r[0], ...r.slice(-8)]), (id) => parts.by.get(id)).filter((x) => POOLS.clutch.test(x.p)) : parts.list.filter((x) => POOLS[info.pool].test(x.p))
  const all = l.map((x) => { const p = w.sentiment ? { ...x.parts, sentiment: said.has(plain(x.p.name)) ? (3 * Math.max(0, 16 - said.get(plain(x.p.name)))) / 15 : 0 } : x.parts; return { key: x.p.nba ?? x.p.id, p: x.p, parts: p, s: scoreOf(p, w) } }).sort((a, b) => b.s - a.s || (a.p.name < b.p.name ? -1 : 1))
  const out = info.rule65 ? all.filter((x) => rule65(x.p).status === 'out') : []
  return { w, list: all.filter((x) => !out.includes(x)), out }
}
function day(date) {
  const f = features(lines.filter((l) => l.date <= date))
  for (const p of f.players) { p.nba = who(p); p.rookie = !!p.nba && !debut.has(p.nba); const q = model.prior.players[p.nba]; if (q) p.prior = { last: q[0], best: q[1], second: q[2] === 1, pts: q[3], trb: q[4], ast: q[5] } }
  const list = playerParts(f.players, f.teams).filter((x) => x.p.nba); return { f, parts: { list, by: new Map(list.map((x) => [x.p.nba, x])) } }
}
// Rankings start once teams have played about ten games. One point a week, plus the last ten days.
const start = days[Math.min(days.length - 1, 21)], keep = days.filter((d, i) => d >= start && (i >= days.length - 10 || (days.length - 1 - i) % 7 === 0)), past = new Map(keep.map((d) => [d, day(d)])), today = past.get(through), frac = new Set(lines.map((l) => l.game)).size / total
const stage = model.stages.reduce((a, b) => (Math.abs(b - frac) < Math.abs(a - frac) ? b : a)), byPlayer = new Map(); for (const l of lines) if (l.min > 0) byPlayer.set(l.playerId, [...(byPlayer.get(l.playerId) ?? []), l])
const scores = new Map(); for (const l of lines) { const k = l.game + l.team; scores.set(k, (scores.get(k) ?? 0) + l.pts) }
function recent(id, n) {
  const l = byPlayer.get(id).sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-n); if (l.length < n) return null
  const sum = (k) => l.reduce((a, x) => a + x[k], 0), ts = 2 * (sum('fga') + 0.44 * sum('fta'))
  return { min: dec(sum('min') / n), pts: dec(sum('pts') / n), trb: dec(sum('trb') / n), ast: dec(sum('ast') / n), stl: dec(sum('stl') / n), blk: dec(sum('blk') / n), ts: ts ? dec(sum('pts') / ts, 3) : null, w: l.filter((x) => scores.get(x.game + x.team) > scores.get(x.game + x.opp)).length }
}
const races = {}, index = {}, ceilings = {}
for (const award of Object.keys(FORMULAS)) {
  const info = FORMULAS[award], { w, list, out } = rank(award, today.f, today.parts, true), size = Math.max(10, info.picks ?? 0), c = model.awards[award].chance?.[stage]
  // Clutch totals are only on file for the latest day, so that race has no earlier ranks yet.
  const dated = award === 'clutch' ? [through] : keep, trail = new Map(dated.map((d) => [d, d === through ? list : rank(award, past.get(d).f, past.get(d).parts, d === through).list]))
  let chance = null
  if (c?.ok && !info.picks) chance = chancesOf(list.map((x) => x.s), c.heat, c.doubt); else if (c?.ok) { const cut = (list[info.picks - 1].s + list[info.picks].s) / 2; chance = list.map((x) => 1 / (1 + Math.exp(-(c.line[0] + c.line[1] * (x.s - cut))))) }
  // Nothing above the highest chance the tests ever gave is claimed.
  const ceiling = chance && !info.picks ? c.ceiling : null; if (ceiling) chance = chance.map((v) => Math.min(v, ceiling)); ceilings[award] = ceiling && dec(ceiling, 4)
  const before = trail.get(dated.at(-2)), at = (l, k) => { const i = l?.findIndex((x) => x.key === k) ?? -1; return i < 0 ? null : i + 1 }
  const spots = Object.fromEntries(['pts', 'trb', 'ast', 'stl', 'blk', 'ts', 'per', 'bpm', 'obpm', 'dbpm', 'vorp', 'ws', 'dws', 'on', 'swing', 'usg'].map((k) => [k, list.filter((x) => Number.isFinite(x.p[k])).sort((a, b) => b.p[k] - a.p[k]).map((x) => x.key)]))
  const one = (x, i) => {
    const p = x.p, coach = award === 'coy', row = coach ? null : byNba.get(x.key)
    return {
      key: x.key, name: coach ? coaches[x.key] ?? x.key : row?.name ?? p.name, team: p.team, ref: row?.id ?? null, rank: i + 1, prev: at(before, x.key), score: dec(display(x.s)), chance: chance ? dec(chance[i], 4) : null, over: !!ceiling && chance[i] === ceiling,
      parts: Object.fromEntries(Object.keys(w).filter((k) => w[k]).map((k) => [k, dec(x.parts[k], 2)])), trail: dated.map((d) => [d, at(trail.get(d), x.key)]).filter((t) => t[1] && t[1] <= 40),
      stats: coach ? { g: p.g, w: p.w, l: p.g - p.w, pct: dec(p.pct, 3), last: dec(p.last, 3), expected: dec(p.expected, 3), net: dec(p.net), ortg: dec(p.ortg), drtg: dec(p.drtg), sos: dec(p.sos) }
        : { g: p.g, gs: p.gs, mp: dec(p.mp), pts: dec(p.pts), trb: dec(p.trb), ast: dec(p.ast), stl: dec(p.stl), blk: dec(p.blk), tov: dec(p.tov), ts: dec(p.ts, 3), per: p.per, bpm: p.bpm, obpm: p.obpm, dbpm: p.dbpm, vorp: p.vorp, ws: dec(p.ws), dws: p.dws, on: dec(p.on), swing: dec(p.swing), usg: dec(p.usg), steady: dec(p.steady, 2), made: dec(production(p)), pct: dec(p.winPct, 3), net: dec(p.teamNet), drtg: dec(p.teamDrtg), sos: dec(p.sos) },
      ...(coach ? {} : { spots: Object.fromEntries(Object.entries(spots).map(([k, l]) => [k, l.indexOf(x.key) + 1])), last5: recent(p.id, 5), last10: recent(p.id, 10), rule: rule65(p), counted: counted(p) }),
      ...(p.prior && award === 'mip' ? { prior: { ...p.prior, last: dec(p.prior.last), best: dec(p.prior.best) } } : {}), ...(p.clutch ? { clutch: p.clutch.slice(1) } : {}),
    }
  }
  const drt = [...today.f.teams.values()].sort((a, b) => a.drtg - b.drtg).map((t) => t.team)
  races[award] = { pool: list.length, weights: Object.fromEntries(Object.entries(w).filter(([, v]) => v).map(([k, v]) => [k, dec(v, 3)])), chances: !!chance, stage: c ? stage : null, days: dated, defense: award === 'dpoy' || award === 'all-defensive' ? drt : undefined, out: out.slice(0, 8).map((x) => ({ key: x.key, name: byNba.get(x.key)?.name ?? x.p.name, team: x.p.team, most: rule65(x.p).most })), list: list.slice(0, size).map(one), next: info.picks ? list.slice(size, size + 5).map((x) => [x.key, byNba.get(x.key)?.name ?? x.p.name, x.p.team]) : [] }
  index[award] = list.slice(0, 40).map((x, i) => [x.key, award === 'coy' ? coaches[x.key] ?? x.key : byNba.get(x.key)?.id ?? '', dec(display(x.s)), chance ? dec(chance[i], 4) : null])
}
const head = { season: seasonLabel(end), through, updated: new Date().toISOString(), games: new Set(lines.map((l) => l.game)).size, of: total }
writeFileSync(root('data/awards/races.json'), `{${Object.entries(head).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',')},"ladder":${JSON.stringify(said ? ladder : null)},"races":{\n${Object.entries(races).map(([k, r]) => { const { list, ...o } = r; return `${JSON.stringify(k)}:${JSON.stringify(o).slice(0, -1)},"list":[\n${list.map((x) => JSON.stringify(x)).join(',\n')}\n]}` }).join(',\n')}\n}}\n`)
writeFileSync(root('data/awards/race-index.json'), JSON.stringify({ ...head, ceilings, races: index }).replace(/\]\],/g, ']],\n') + '\n')
console.log(`Award races through ${through}, ${head.games} of ${total} games, nearest tested point ${stage}`)
for (const [k, r] of Object.entries(races)) console.log(`${k}: ${r.list.slice(0, 8).map((x) => `${x.name} ${x.score}${x.chance === null ? '' : ` ${Math.round(100 * x.chance)}%`}`).join(', ')}${r.out.length ? ` | out: ${r.out.map((x) => x.name).join(', ')}` : ''}`)
