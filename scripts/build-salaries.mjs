// Builds data/salaries/players.json and payrolls.json from openly licensed files. See docs/salaries.md.
//   node --import ./scripts/lib/register.mjs scripts/build-salaries.mjs --dir /tmp/sal
// The folder holds clones named as in SRC below. 2ndApronExploration has no license, so it is only compared
// against: nothing from it is written out. A player season whose sources disagree is left out, never averaged.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
const dir = process.argv[process.argv.indexOf('--dir') + 1] + '/'
const { INDEX, rowsOf } = await import('../lib/history/store.ts')
const { franchiseAbbr } = await import('../lib/media.ts')
const { fold } = await import('../lib/players/search.mjs')

const csv = (p) => readFileSync(dir + p, 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).map((l) => [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map((m) => m[2] ?? m[1]))
const key = (s) => fold(s).replace(/[^a-z ]/g, '').replace(/ (jr|sr|ii|iii|iv)$/, '').replace(/ /g, '')
const FULL = { 'atlanta hawks': 'ATL', 'boston celtic': 'BOS', 'brooklyn nets': 'BKN', 'charlotte hornets': 'CHA', 'chicago bulls': 'CHI', 'cleveland caveliers': 'CLE', 'dallas mavericks': 'DAL', 'denver nuggets': 'DEN', 'detroit pistons': 'DET', 'golden state warriors': 'GSW', 'houston rockets': 'HOU', 'indiana pacers': 'IND', 'los angeles clippers': 'LAC', 'los angeles lakers': 'LAL', 'memphis grizzlies': 'MEM', 'miami heat': 'MIA', 'milwaukee bucks': 'MIL', 'minnesota timberwolves': 'MIN', 'new orleans pelicans': 'NOP', 'new york knicks': 'NYK', 'oklahoma city thunder': 'OKC', 'orlando magic': 'ORL', 'philadelphia 76ers': 'PHI', 'phoenix suns': 'PHX', 'portland trail blazers': 'POR', 'sacramento kings': 'SAC', 'san antonio spurs': 'SAS', 'toronto raptors': 'TOR', 'utah jazz': 'UTA', 'washington wizards': 'WAS' }
const CITY = Object.fromEntries(Object.entries(FULL).map(([n, a]) => [a === 'POR' ? 'portland' : n.split(' ').slice(0, -1).join(' '), a]))
CITY['la lakers'] = 'LAL'; CITY['la clippers'] = 'LAC'

// ——— Who is who ———
const people = new Map()
for (const p of INDEX) for (const n of [p.name, ...(p.aka ?? [])]) { const k = key(n); if (!people.get(k)?.includes(p)) people.set(k, [...(people.get(k) ?? []), p]) }
const ALIAS = { vladimirradmanovic: 'vladimirradmanovic', nenehilario: 'nene', maybynerhilario: 'nene', metttaworldpeace: 'mettaworldpeace', ronartest: 'mettaworldpeace', hidayetturkoglu: 'hedoturkoglu', predragstojakovic: 'pejastojakovic', josejuanbarea: 'jjbarea', ognjenkuzmic: 'ognjenkuzmic' }
const played = (p, y) => rowsOf(p.id, 0).find((r) => r.end === y)
function who(name, year, team) {
  const k = key(name), l = people.get(k) ?? people.get(ALIAS[k]) ?? []
  const on = l.filter((p) => played(p, year))
  if (on.length === 1) return on[0]
  if (on.length > 1) return on.find((p) => team && franchiseAbbr(played(p, year).team) === team) ?? null
  // Paid without playing: accept only one candidate whose career is close in time.
  const near = l.filter((p) => rowsOf(p.id, 0).some((r) => Math.abs(r.end - year) <= 3))
  return near.length === 1 ? near[0] : null
}

// ——— Read ———
const REF = new Map()
if (existsSync(dir + '2ndApronExploration')) for (const r of csv('2ndApronExploration/data/salaries_by_season.csv').slice(1)) { const k = `${key(r[3])}|${r[1]}`; REF.set(k, [...(REF.get(k) ?? []), +r[5]]) }
const report = { read: {}, disagree: {}, unmatched: {}, kept: {}, bySource: {} }
const bump = (o, k) => { o[k] = (o[k] ?? 0) + 1 }
const out = new Map(), names = new Map()
function add(src, name, year, team, amount) {
  bump(report.read, year)
  amount = Math.round(amount)
  if (!(amount >= 5000) || amount > 7e7) return
  const p = who(name, year, team)
  if (!p) { bump(report.unmatched, year); return }
  const k = `${p.id}|${year}`
  if (out.has(k)) return
  const ref = REF.get(`${key(name)}|${year}`)
  // These lists carry names who were no longer in the league. Someone who sat out the year needs a second source.
  if ((src === 1 || src >= 3) && !ref && !played(p, year)) return
  if (ref && src !== 0) {
    // Paid by two teams: only the whole amount counts, not one team's share.
    const parts = [...new Set(ref)].filter(Boolean), all = parts.length ? [parts.reduce((a, b) => a + b, 0), ...(parts.length > 1 && Math.max(...parts) / parts.reduce((a, b) => a + b, 0) > 0.9 ? [Math.max(...parts)] : [])] : []
    if (all.length && Math.min(...all.map((x) => Math.abs(x / amount - 1))) > 0.05) { bump(report.disagree, year); return }
  }
  const t = team ?? franchiseAbbr(played(p, year)?.team ?? '') ?? ''
  out.set(k, [Number(p.id), year, t, amount, src]); names.set(p.id, p.name); bump(report.kept, year); bump(report.bySource, src)
}
// 0: 1990–91 to 2017–18, one row per team. Two teams listing the same amount is one salary, not two.
const parts = new Map()
for (const r of csv('jerrytigerxu/data/1990_to_2018.csv').slice(1)) { const k = `${r[0]}|${r[2]}`; parts.set(k, [...(parts.get(k) ?? []), [FULL[r[5].trim().toLowerCase()], +r[1]]]) }
for (const [k, l] of parts) {
  const at = k.lastIndexOf('|'), amounts = [...new Set(l.map((x) => x[1]))]
  add(0, k.slice(0, at), +k.slice(at + 1), l.length === 1 ? l[0][0] : [...l].sort((a, b) => b[1] - a[1])[0][0], amounts.reduce((a, b) => a + b, 0))
}
// 2: 2019–20 to 2024–25.
for (let y = 2020; y <= 2025; y++) { const l = csv(`TNT57/data/raw/nba_${y - 1}-${String(y).slice(2)}.csv`), i = l[0].indexOf('Salary'); for (const r of l.slice(1)) if (r[i]) add(2, r[0], y, franchiseAbbr(r[3]), +r[i]) }
// 3: the only open file with 2025–26. Its year is the one the season started in.
for (const r of csv('nba-roster-optimization-2025-26/nba_salaries.csv').slice(1)) if (r[0] === '2025') add(3, r[2], 2026, null, +r[3])
// 4: fills 2021–22 to 2023–24.
for (const y of [2022, 2023, 2024]) for (const r of csv(`nba-player-salary-analysis/data/raw/nba_player_salaries_${y - 1}-${y}.csv`).slice(1)) add(4, r[1], y, null, +r[3])
// 1: fills 1999–00 to 2019–20 and 2024–25. Its 2020–21 to 2023–24 figures are already adjusted for inflation, so they are not read.
for (const r of csv('edwinjeon/data/NBA Player Salaries_2000-2025.csv').slice(1)) { const y = +r[2]; if (y <= 2020 || y === 2025) add(1, r[0], y, null, +r[1]) }

const rows = [...out.values()].sort((a, b) => a[1] - b[1] || b[3] - a[3])
writeFileSync('data/salaries/players.json', `{"fields":["nbaId","endYear","team","salary","source"],"rows":[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]}\n`)

// ——— Payrolls ———
const itemized = new Map()
for (const l of parts.entries()) for (const [t, n] of l[1]) { const k = `${t}|${l[0].split('|').at(-1)}`; itemized.set(k, (itemized.get(k) ?? 0) + n) }
if (REF.size) for (const r of csv('2ndApronExploration/data/salaries_by_season.csv').slice(1)) if (+r[1] >= 2019) { const k = `${franchiseAbbr(r[2])}|${r[1]}`; itemized.set(k, (itemized.get(k) ?? 0) + +r[5]) }
const pay = [], seen = new Set()
for (const r of csv('SepehrASTANEH/data/NBA Payroll(1990-2023).csv').slice(1)) {
  const t = CITY[r[1].toLowerCase()], y = +r[2] + 1, n = +r[3].replace(/[$,]/g, ''), k = `${t}|${y}`
  if (!t) throw new Error(`Unknown team ${r[1]}`)
  if (seen.has(k)) continue // the file repeats 2021–22 where 2022–23 should be
  seen.add(k); const other = itemized.get(k)
  pay.push([y, t, n, 0, other && other / n > 1.07 ? 1 : 0])
}
const swish = JSON.parse(readFileSync('data/salaries/payrolls-swish.json', 'utf8'))
for (const [y, l] of Object.entries(swish)) for (const [t, n] of Object.entries(l)) pay.push([+y, t, n, 1, 0])
pay.sort((a, b) => a[0] - b[0] || b[2] - a[2])
writeFileSync('data/salaries/payrolls.json', `{"fields":["endYear","team","payroll","source","mayBeLow"],"rows":[\n${pay.map((r) => JSON.stringify(r)).join(',\n')}\n]}\n`)
const teams = {}; for (const r of pay) bump(teams, r[0])
writeFileSync('data/salaries/report.json', JSON.stringify({ built: new Date().toISOString().slice(0, 10), players: rows.length, people: names.size, ...report, teamSeasons: pay.length, teams, mayBeLow: pay.filter((r) => r[4]).map((r) => `${r[1]} ${r[0]}`) }, null, 1) + '\n')
console.log(JSON.stringify({ rows: rows.length, people: names.size, ...report, pay: pay.length, teams, low: pay.filter((r) => r[4]).length }))
