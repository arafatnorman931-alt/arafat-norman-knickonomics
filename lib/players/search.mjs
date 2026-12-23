// Player search: pure ranking over the compact index in public/search/players.json.
// Row: [id, name, active, team, years, aliases, weight, position, every team code]
export const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[øØ]/g, 'o').replace(/[łŁ]/g, 'l').replace(/[đĐ]/g, 'd').replace(/ß/g, 'ss').replace(/[.'’`]/g, '').replace(/[-–_]/g, ' ').replace(/\s+/g, ' ').trim()
const SUFFIX = /\s(jr|sr|ii|iii|iv|v)$/

export function prepare(rows) {
  return rows.map((r) => {
    const name = fold(r[1])
    const bare = name.replace(SUFFIX, '')
    return { id: String(r[0]), name: r[1], active: r[2] === 1, team: r[3], years: r[4], weight: r[6], pos: r[7] || '', teams: r[8] ? r[8].split(' ') : r[3] ? [r[3]] : [], key: name, bare, last: bare.split(' ').slice(1).join(' ') || bare, words: name.split(' '), aliases: (r[5] || []).map(fold) }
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
// Names people type for a franchise → every code it has used in the player index.
const TEAMS = {
  ATL: ['atlanta hawks', 'hawks', 'atlanta', 'atl'], BOS: ['boston celtics', 'celtics', 'boston', 'bos'], BKN: ['brooklyn nets', 'new jersey nets', 'nets', 'brooklyn', 'bkn'],
  CHA: ['charlotte hornets', 'charlotte bobcats', 'hornets', 'bobcats', 'charlotte', 'cha'], CHI: ['chicago bulls', 'bulls', 'chicago', 'chi'], CLE: ['cleveland cavaliers', 'cavaliers', 'cavs', 'cleveland', 'cle'],
  DAL: ['dallas mavericks', 'mavericks', 'mavs', 'dallas', 'dal'], DEN: ['denver nuggets', 'nuggets', 'denver', 'den'], DET: ['detroit pistons', 'pistons', 'detroit', 'det'],
  GSW: ['golden state warriors', 'golden state', 'warriors', 'dubs', 'gsw'], HOU: ['houston rockets', 'rockets', 'houston', 'hou'], IND: ['indiana pacers', 'pacers', 'indiana', 'ind'],
  LAC: ['los angeles clippers', 'la clippers', 'clippers', 'lac'], LAL: ['los angeles lakers', 'la lakers', 'lakers', 'lal'], MEM: ['memphis grizzlies', 'grizzlies', 'memphis', 'mem'],
  MIA: ['miami heat', 'heat', 'miami', 'mia'], MIL: ['milwaukee bucks', 'bucks', 'milwaukee', 'mil'], MIN: ['minnesota timberwolves', 'timberwolves', 'wolves', 'minnesota', 'min'],
  NOP: ['new orleans pelicans', 'new orleans hornets', 'pelicans', 'new orleans', 'nop'], NYK: ['new york knicks', 'knicks', 'knickerbockers', 'new york', 'nyk'], OKC: ['oklahoma city thunder', 'seattle supersonics', 'supersonics', 'sonics', 'thunder', 'oklahoma city', 'seattle', 'okc'],
  ORL: ['orlando magic', 'orlando', 'orl'], PHI: ['philadelphia 76ers', '76ers', 'sixers', 'philadelphia', 'philly', 'phi'], PHX: ['phoenix suns', 'suns', 'phoenix', 'phx'],
  POR: ['portland trail blazers', 'trail blazers', 'blazers', 'portland', 'por'], SAC: ['sacramento kings', 'kings', 'sacramento', 'sac'], SAS: ['san antonio spurs', 'spurs', 'san antonio', 'sas'],
  TOR: ['toronto raptors', 'raptors', 'toronto', 'tor'], UTA: ['utah jazz', 'jazz', 'utah', 'uta'], WAS: ['washington wizards', 'washington bullets', 'wizards', 'bullets', 'washington', 'was'],
}
export const CODES = {
  ATL: ['ATL', 'STL', 'MI1', 'TRI'], BKN: ['BKN', 'NJN', 'NYN'], CHA: ['CHA', 'CHR'], GSW: ['GSW', 'SFW', 'PH1'], LAC: ['LAC', 'SDC', 'BUF'], LAL: ['LAL', 'MIE'], MEM: ['MEM', 'VAN'],
  NOP: ['NOP', 'NOR', 'NOH', 'NOO'], OKC: ['OKC', 'SEA'], PHI: ['PHI', 'SYR'], PHX: ['PHX', 'PHO'], SAC: ['SAC', 'KCK', 'KCO', 'CIN', 'ROC'], UTA: ['UTA', 'NOJ'], WAS: ['WAS', 'WA1', 'CAP', 'BAL', 'CH2', 'CH3'], HOU: ['HOU', 'SDR'], DET: ['DET', 'FTW'],
}
export const TEAM_WORDS = Object.entries(TEAMS).flatMap(([code, words]) => words.map((w) => [w, code])).sort((a, b) => b[0].length - a[0].length)
const POSITIONS = { guard: 'G', guards: 'G', pg: 'G', sg: 'G', 'point guard': 'G', 'shooting guard': 'G', forward: 'F', forwards: 'F', sf: 'F', pf: 'F', 'small forward': 'F', 'power forward': 'F', center: 'C', centers: 'C', centre: 'C' }
const POSITION_WORDS = Object.keys(POSITIONS).sort((a, b) => b.length - a.length)
const POS_LABEL = { G: 'Guard', F: 'Forward', C: 'Center' }
export const positionLabel = (p) => POS_LABEL[p] ?? ''

/** "bulls guards" → team CHI, position G; anything left over is part of a name. */
export function parseQuery(query) {
  let rest = ` ${fold(query)} `
  let team = null, pos = null
  for (const [w, code] of TEAM_WORDS) if (rest.includes(` ${w} `)) { team = code; rest = rest.replace(` ${w} `, ' '); break }
  for (const w of POSITION_WORDS) if (rest.includes(` ${w} `)) { pos = POSITIONS[w]; rest = rest.replace(` ${w} `, ' '); break }
  return { team, pos, rest: rest.trim() }
}
/** Edits between two words (swapped neighbours count once), or Infinity past the limit. */
export function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return Infinity
  let two = [], one = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const now = [i]
    let low = i
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(one[j] + 1, now[j - 1] + 1, one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, two[j - 2] + 1)
      now.push(v)
      if (v < low) low = v
    }
    if (low > max) return Infinity
    two = one; one = now
  }
  return one[b.length] <= max ? one[b.length] : Infinity
}
const slack = (t) => (t.length >= 8 ? 3 : t.length >= 6 ? 2 : t.length >= 4 ? 1 : 0)
function near(p, terms) {
  let total = 0
  for (const t of terms) {
    let best = Infinity
    for (const w of p.words) { const d = w.startsWith(t) ? 0 : distance(t, w, slack(t)); if (d < best) best = d }
    if (best === Infinity) return -1
    total += best
  }
  return total
}
const order = (a, b) => a[0] - b[0] || b[1].weight - a[1].weight || Number(b[1].active) - Number(a[1].active) || a[1].name.localeCompare(b[1].name) || a[1].id.localeCompare(b[1].id)
/** Exact names, then aliases, surnames and partial matches; then team or position; then close spellings. */
export function searchPlayers(prepared, query, limit = 8) {
  const q = fold(query)
  if (!q) return []
  const terms = q.split(' ')
  const hits = new Map()
  for (const p of prepared) {
    const s = score(p, q, terms)
    if (s >= 0) hits.set(p.id, [s, p])
  }
  const { team, pos, rest } = parseQuery(q)
  if (team || pos) {
    const codes = team ? CODES[team] ?? [team] : null
    const left = rest ? rest.split(' ') : []
    for (const p of prepared) {
      if (hits.has(p.id) || (pos && p.pos !== pos) || (codes && !p.teams.some((t) => codes.includes(t)))) continue
      const s = left.length ? score(p, rest, left) : 0
      // Players on the team now come before its former players.
      if (s >= 0) hits.set(p.id, [7 + s / 10 + (codes && !codes.includes(p.team) ? 0.05 : 0), p])
    }
  }
  if (!hits.size && q.length >= 4) for (const p of prepared) { const d = near(p, terms); if (d > 0) hits.set(p.id, [10 + d, p]) }
  return [...hits.values()].sort(order).slice(0, limit).map(([, p]) => p)
}
