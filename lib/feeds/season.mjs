// Turns verified games and box scores into standings, season totals and recent-form tables.
import { countsForSeason } from './balldontlie.mjs'

const CONF = { ATL: 'East', BOS: 'East', BKN: 'East', CHA: 'East', CHI: 'East', CLE: 'East', DET: 'East', IND: 'East', MIA: 'East', MIL: 'East', NYK: 'East', ORL: 'East', PHI: 'East', TOR: 'East', WAS: 'East', DAL: 'West', DEN: 'West', GSW: 'West', HOU: 'West', LAC: 'West', LAL: 'West', MEM: 'West', MIN: 'West', NOP: 'West', OKC: 'West', PHX: 'West', POR: 'West', SAC: 'West', SAS: 'West', UTA: 'West' }

/** Sorted by winning percentage, then point differential. League tiebreak rules are not applied. */
export function standings(games) {
  const t = Object.fromEntries(Object.entries(CONF).map(([team, conference]) => [team, { team, conference, w: 0, l: 0, homeW: 0, homeL: 0, roadW: 0, roadL: 0, pf: 0, pa: 0, results: [] }]))
  for (const g of [...games].filter((x) => x.state === 'final' && countsForSeason(x)).sort((a, b) => a.date.localeCompare(b.date))) {
    for (const [me, opp, home] of [[g.home, g.away, true], [g.away, g.home, false]]) {
      const r = t[me.tricode]
      if (!r) throw new Error(`Unknown team ${me.tricode}`)
      const win = me.score > opp.score
      r[win ? 'w' : 'l']++
      r[(home ? 'home' : 'road') + (win ? 'W' : 'L')]++
      r.pf += me.score; r.pa += opp.score; r.results.push(win)
    }
  }
  const rows = Object.values(t).map(({ results, ...r }) => {
    const n = r.w + r.l
    const last10 = results.slice(-10)
    let streak = 0
    for (let i = results.length - 1; i >= 0 && results[i] === results[results.length - 1]; i--) streak++
    return { ...r, pct: n ? r.w / n : 0, diff: n ? (r.pf - r.pa) / n : 0, last10: `${last10.filter(Boolean).length}-${last10.filter((x) => !x).length}`, streak: n ? (results[results.length - 1] ? 'W' : 'L') + streak : '' }
  })
  const order = (a, b) => b.pct - a.pct || b.diff - a.diff || a.team.localeCompare(b.team)
  return ['East', 'West'].flatMap((c) => rows.filter((r) => r.conference === c).sort(order).map((r, i) => ({ ...r, rank: i + 1 })))
}

export function validateGames(games, { previousFinals = 0, playerGames = {} } = {}) {
  const err = []
  if (new Set(games.map((g) => g.id)).size !== games.length) err.push('duplicate game ids')
  const finals = games.filter((g) => g.state === 'final' && countsForSeason(g))
  for (const g of finals) if (!(g.home.score > 0 && g.away.score > 0) || g.home.score === g.away.score) err.push(`game ${g.id}: impossible final score`)
  if (finals.length < previousFinals) err.push(`finished games fell from ${previousFinals} to ${finals.length}`)
  const table = standings(games)
  const short = []
  for (const r of table) {
    const n = r.w + r.l
    if (n > 82) err.push(`${r.team}: ${n} games`)
    if (playerGames[r.team] && n < playerGames[r.team] - 1) short.push(`${r.team}: ${n} games, but a player already has ${playerGames[r.team]}`)
  }
  // A player traded in from a busier team can exceed his new team's count; many teams short means missing games.
  if (short.length > 3) err.push(...short)
  if (err.length) throw new Error(err.slice(0, 5).join('; '))
  return table
}

const FIELDS = ['fg', 'fga', 'tp', 'tpa', 'ft', 'fta', 'drb', 'trb', 'ast', 'stl', 'blk', 'tov', 'pts']
/** A usable appearance: played, every counting stat present, and points add up. */
export function validLine(s) {
  return s.min !== null && s.min > 0 && FIELDS.every((k) => Number.isInteger(s[k]) && s[k] >= 0) && s.pts === 2 * s.fg + s.tp + s.ft && s.fg <= s.fga && s.tp <= s.tpa && s.ft <= s.fta
}
const sum = (rows, k) => rows.reduce((n, r) => n + r[k], 0)

export function playerTotals(lines) {
  const by = new Map()
  for (const s of lines) by.set(s.playerId, [...(by.get(s.playerId) ?? []), s])
  return [...by.values()].map((list) => {
    const rows = list.sort((a, b) => a.date.localeCompare(b.date) || a.game.localeCompare(b.game))
    const last = rows[rows.length - 1]
    const tens = rows.map((r) => ['pts', 'trb', 'ast', 'stl', 'blk'].filter((k) => r[k] >= 10).length)
    const window = (n) => {
      if (rows.length < n) return null
      const w = rows.slice(-n)
      return Object.fromEntries([['g', n], ['min', sum(w, 'min')], ...FIELDS.map((k) => [k, sum(w, k)])])
    }
    return {
      playerId: last.playerId, name: last.name, pos: last.pos, team: last.team, g: rows.length, min: sum(rows, 'min'), ...Object.fromEntries(FIELDS.map((k) => [k, sum(rows, k)])),
      dd: tens.filter((n) => n >= 2).length, td: tens.filter((n) => n >= 3).length, last5: window(5), last10: window(10), last20: window(20),
    }
  })
}

/** Share of players whose games and points match a trusted snapshot of the same date. */
export function agreement(totals, reference) {
  const by = new Map(totals.map((t) => [t.id, t]))
  const check = reference.filter((r) => r.g >= 5)
  const good = check.filter((r) => { const t = by.get(r.playerId); return t && t.g === r.g && t.pts === r.pts })
  return { checked: check.length, matched: good.length, share: check.length ? good.length / check.length : 0 }
}

const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.'’`-]/g, '').replace(/\s+(jr|sr|ii|iii|iv|v)$/, '').replace(/\s+/g, ' ').trim()
/** Feed player → the site's stable ID, by exact name. Ambiguous or unknown names keep a feed ID. */
export function idMatcher(known) {
  const by = new Map()
  for (const k of known) by.set(plain(k.name), [...(by.get(plain(k.name)) ?? []), k])
  return (p) => {
    const hits = by.get(plain(p.name)) ?? []
    if (hits.length === 1) return hits[0].id
    const team = hits.filter((h) => h.team === p.team)
    return team.length === 1 ? team[0].id : `bdl-${p.playerId}`
  }
}
