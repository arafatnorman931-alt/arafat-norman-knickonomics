// Player search: pure ranking over the compact index in public/search/players.json.
// Row: [id, name, active, team, years, aliases, weight]
export const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[øØ]/g, 'o').replace(/[łŁ]/g, 'l').replace(/[đĐ]/g, 'd').replace(/ß/g, 'ss').replace(/[.'’`]/g, '').replace(/[-–_]/g, ' ').replace(/\s+/g, ' ').trim()
const SUFFIX = /\s(jr|sr|ii|iii|iv|v)$/

export function prepare(rows) {
  return rows.map((r) => {
    const name = fold(r[1])
    const bare = name.replace(SUFFIX, '')
    return { id: String(r[0]), name: r[1], active: r[2] === 1, team: r[3], years: r[4], weight: r[6], key: name, bare, last: bare.split(' ').slice(1).join(' ') || bare, words: name.split(' '), aliases: (r[5] || []).map(fold) }
  })
}
function score(p, q, terms) {
  if (p.key === q || p.bare === q) return 0
  if (p.aliases.includes(q)) return 1
  if (p.last === q) return 2
  if (p.key.startsWith(q)) return 3
  if (terms.every((t) => p.words.some((w) => w.startsWith(t)))) return 4
  if (p.aliases.some((a) => a.startsWith(q) || terms.every((t) => a.split(' ').some((w) => w.startsWith(t))))) return 5
  if (q.length >= 3 && (p.key.includes(q) || p.key.replace(/ /g, '').includes(q.replace(/ /g, '')))) return 6
  return -1
}
/** Exact names, then aliases, surnames, and partial matches. One result per player. */
export function searchPlayers(prepared, query, limit = 8) {
  const q = fold(query)
  if (!q) return []
  const terms = q.split(' ')
  const hits = []
  for (const p of prepared) {
    const s = score(p, q, terms)
    if (s >= 0) hits.push([s, p])
  }
  return hits.sort((a, b) => a[0] - b[0] || b[1].weight - a[1].weight || Number(b[1].active) - Number(a[1].active) || a[1].name.localeCompare(b[1].name) || a[1].id.localeCompare(b[1].id)).slice(0, limit).map(([, p]) => p)
}
