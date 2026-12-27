// Compares Highlightly's player lines with the box scores already on file. Writes only counts and differences, never the key.
import { writeFileSync } from 'node:fs'
import { hlGet, hlLines, hlMatches } from '../lib/feeds/highlightly.mjs'
import { parseCsv, toLines } from './update-season.mjs'
const out = [], say = (s) => { out.push(s); console.log(s) }, fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+(jr|sr|ii|iii|iv|v)$/, '')
const K = ['pts', 'trb', 'ast', 'stl', 'blk', 'tp', 'fg', 'fga', 'ft', 'fta', 'tov']
try {
  if (!process.env.HIGHLIGHTLY_API_KEY) throw new Error('the key is missing')
  const csv = await (await fetch('https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_player_boxscores/player_box_2027.csv')).text(), mine = toLines(parseCsv(csv))
  const stats = new Set(), diff = Object.fromEntries(K.map((k) => [k, 0])); let left, compared = 0, same = 0, lost = 0, extra = 0, games = 0, minOff = 0
  for (const date of ['2026-12-23', '2026-12-25', '2026-12-26']) {
    const r = await hlGet('/matches', { league: 'NBA', date, timezone: 'America/New_York', limit: 100 }), l = hlMatches(r.json); left = r.left
    say(`${date}: ${l.length} games, plan ${JSON.stringify(r.json.plan ?? null)}. ${l.map((m) => `${m.away.team}@${m.home.team} ${m.state}`).join(', ')}`)
    for (const m of l.filter((x) => /finish/i.test(x.state))) {
      const b = await hlGet(`/box-score/${m.id}`); left = b.left; for (const s of b.json.flatMap?.((x) => x.boxScores ?? []) ?? []) for (const x of s.statistics ?? []) stats.add(x.name)
      const lines = hlLines(b.json, m).filter((x) => x.min > 0), theirs = mine.filter((x) => x.date === date && [m.home.team, m.away.team].includes(x.team)); games++
      if (!theirs.length) { say(`  ${m.away.team}@${m.home.team}: ${lines.length} players, nothing on file yet to compare`); const f = lines.find((x) => x.name.includes('Flagg')); if (f) say(`  Flagg ${JSON.stringify(f)}`); continue }
      for (const t of theirs) {
        const h = lines.find((x) => x.team === t.team && fold(x.name) === fold(t.name)); if (!h) { lost++; say(`  not found: ${t.name} ${t.team}, ${t.min} minutes`); continue }
        compared++; const bad = K.filter((k) => h[k] !== t[k]); if (Math.abs(h.min - t.min) > 1) minOff++; if (!bad.length) same++; else { for (const k of bad) diff[k]++; if (compared - same <= 25) say(`  ${date} ${t.name}: ${bad.map((k) => `${k} ${h[k]} there, ${t[k]} on file`).join(', ')}`) }
      }
      extra += lines.filter((x) => !theirs.some((t) => t.team === x.team && fold(t.name) === fold(x.name))).length
    }
  }
  say(`Games read ${games}. Players compared ${compared}, identical ${same}, not found ${lost}, extra ${extra}, minutes off by more than one ${minOff}.`); say(`Differences by statistic ${JSON.stringify(diff)}`); say(`Statistics sent: ${[...stats].join(', ')}`); say(`Requests left today: ${left}`)
} catch (e) { say(`Stopped: ${e.message}`) }
writeFileSync('highlightly-check.txt', out.join('\n') + '\n')
