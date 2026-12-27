// Temporary check: does the lineup endpoint say who is playing, and do box scores move during a game? Writes counts, not the data.
import { writeFileSync } from 'node:fs'
import { hlGet, hlLines, hlMatches } from '../lib/feeds/highlightly.mjs'
const out = [new Date().toISOString()], say = (s) => { out.push(s); console.log(s) }
const WATCH = ['Shai Gilgeous-Alexander', 'Ajay Mitchell', 'Kevin Durant', 'Alperen Sengun', 'Anthony Davis', 'Trae Young', 'Donovan Mitchell', 'Giannis Antetokounmpo', 'Coby White', 'Jalen Brunson', 'Landry Shamet', 'Tyler Herro', 'Paolo Banchero', 'Franz Wagner', 'Zach LaVine', 'Lauri Markkanen', 'Cade Cunningham', 'Damian Lillard', 'Jalen Johnson', 'Victor Wembanyama', 'Tyrese Haliburton', 'Nikola Jokic', 'Anthony Edwards', 'Stephen Curry', 'Joel Embiid', 'LeBron James', 'Luka Doncic', 'Ty Jerome']
const p = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
for (const date of ['2026-12-26', '2026-12-27']) {
  const r = await hlGet('/matches', { league: 'NBA', date, timezone: 'America/New_York', limit: 100 }), l = hlMatches(r.json)
  for (const m of l.slice(0, date.endsWith('26') ? 1 : 12)) {
    say(`${date} ${m.away.team}@${m.home.team} ${m.state}`)
    try { const x = await hlGet(`/lineups/${m.id}`), j = x.json, body = Array.isArray(j) ? j[0] : j
      say(`  keys ${Object.keys(body ?? {})} left ${x.left}`)
      for (const s of ['away', 'home']) { const a = body?.[s]?.lineup ?? []; say(`  ${s} n=${a.length} starters=${a.filter((q) => q.isStarter).length} fields=${Object.keys(a[0] ?? {})} watch=${WATCH.filter((w) => a.some((q) => p(q.player?.name ?? q.player) === w)).map((w) => w + (a.find((q) => p(q.player?.name ?? q.player) === w).isStarter ? '*' : ''))}`) } } catch (e) { say(`  lineup: ${e.message}`) }
    if (!/not started|scheduled/i.test(m.state)) try { const b = await hlGet(`/box-score/${m.id}`), n = hlLines(b.json, m); say(`  box rows ${n.length} played ${n.filter((q) => q.min > 0).length} zero ${n.filter((q) => q.min === 0).length} null ${n.filter((q) => q.min === null).length} points ${m.away.team} ${n.filter((q) => q.team === m.away.team).reduce((a, q) => a + (q.pts ?? 0), 0)} ${m.home.team} ${n.filter((q) => q.team === m.home.team).reduce((a, q) => a + (q.pts ?? 0), 0)}`) } catch (e) { say(`  box: ${e.message}`) }
  }
}
writeFileSync('highlightly-check.txt', out.join('\n') + '\n')
