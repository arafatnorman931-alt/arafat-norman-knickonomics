// Finds nights that combine statistics in a way few players, or no one so young, so old or on that team, has done:
// "youngest with 40 points and 15 assists", "second Maverick to do it". Pure, and no player or team is named.
// Every game is compared with every earlier listed game since 2001–02, playoffs included.
import { isListed } from './engine.mjs'

/** The round numbers people say. Two or three of them together make a feat. */
export const LEVELS = { pts: [20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80], trb: [10, 15, 20, 25, 30], ast: [10, 15, 20, 25], stl: [5, 8, 10], blk: [5, 8, 10], tp: [5, 8, 10, 12, 14] }
const KEYS = Object.keys(LEVELS), YEAR = 365.2425 * 86_400_000
/** The smallest game that meets a feat must itself be on the list, or an older one could be missing. */
export const complete = (f) => isListed({ pts: 0, trb: 0, ast: 0, stl: 0, blk: 0, tp: 0, ft: 0, fg: 0, fga: 0, ...f })
export const mixId = (f) => KEYS.filter((k) => f[k]).map((k) => k + f[k]).join('-')
/** Every feat of two or three statistics that a line meets. */
export function feats(l) {
  let out = [{}]
  for (const k of KEYS) { const at = LEVELS[k].filter((n) => l[k] >= n); out = out.flatMap((f) => (Object.keys(f).length < 3 ? [f, ...at.map((n) => ({ ...f, [k]: n }))] : [f])) }
  return out.filter((f) => Object.keys(f).length > 1 && complete(f))
}
export const newMix = () => new Map()
/** What is known about a feat: games, times by player, the youngest and oldest, and who did it for each team. */
function add(mem, key, l, age) {
  const m = mem.get(key) ?? mem.set(key, { n: 0, who: new Map(), team: new Map(), young: null, old: null, unsure: false }).get(key), t = m.team.get(l.team) ?? m.team.set(l.team, new Map()).get(l.team)
  m.n++; m.who.set(l.id, (m.who.get(l.id) ?? 0) + 1); t.set(l.id, (t.get(l.id) ?? 0) + 1)
  if (age === null) m.unsure = true
  else { if (!m.young || age < m.young[1]) m.young = [l.id, age, l.date]; if (!m.old || age > m.old[1]) m.old = [l.id, age, l.date] }
}
/** Equally rare: the bigger numbers are the ones people say. */
const weight = (f) => KEYS.reduce((t, k) => t + (f[k] ? LEVELS[k].indexOf(f[k]) + 1 : 0), 0)
const rare = (n) => (n <= 10 ? 8 : n <= 30 ? 4 : n <= 60 ? 0 : -6)

/**
 * Plays games through memory, day by day. born(id): ISO date or null. quiet: remember, but say nothing.
 * One event for a player and night: his rarest age mark and his rarest team first.
 */
export function mix(mem, lines, { end, born, quiet = false }) {
  const events = [], list = lines.filter(isListed).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : Number(a.id) - Number(b.id)))
  for (const l of list) {
    const b = born(l.id), age = b && Number.isFinite(Date.parse(b)) ? +((Date.parse(l.date) - Date.parse(b)) / YEAR).toFixed(3) : null, all = feats(l)
    if (!quiet) {
      const ages = [], teams = []
      for (const f of all) {
        const m = mem.get(mixId(f)); if (!m || m.who.size < 5) continue // a mark needs company to mean something
        const size = Object.keys(f).length, had = m.team.get(l.team), other = had ? [...had].filter((x) => x[0] !== l.id) : []
        if (age !== null && !m.unsure && m.n <= 150) for (const [old, top] of [[0, m.young], [1, m.old]]) if (top[0] !== l.id && (old ? age > top[1] : age < top[1])) ages.push({ f, size, n: m.n, u: m.who.size + (m.who.has(l.id) ? 0 : 1), old, top })
        if (!had?.has(l.id) && other.length <= 2 && m.n <= 60) teams.push({ f, size, n: m.n, u: m.who.size + (m.who.has(l.id) ? 0 : 1), r: other.length + 1, q: other })
      }
      // The youngest matters more than the oldest; then the rarest feat, in the fewest words.
      const best = (x, y) => (x.old ?? 0) - (y.old ?? 0) || x.size - y.size || x.n - y.n || weight(y.f) - weight(x.f)
      const a = ages.sort(best)[0], own = a && teams.find((t) => mixId(t.f) === mixId(a.f)), t = own ?? teams.sort((x, y) => x.size - y.size || x.r - y.r || x.n - y.n || weight(y.f) - weight(x.f))[0], x = a ?? t
      if (x) {
        const base = { k: 'mix', d: l.date, id: l.id, t: l.team, o: l.opp, y: end, p: l.final ? 2 : l.phase ? 1 : 0, f: x.f, n: x.n, u: x.u, b: [l.pts, l.trb, l.ast, l.stl, l.blk, l.tp, Math.round(l.min), l.fg, l.fga] }
        const team = a ? own : t
        const s = Math.max(a ? (a.old ? 70 : 82) : 0, team ? [0, 72, 64, 58][team.r] : 0) + rare(x.n) - (x.size > 2 ? 10 : 0)
        events.push({ ...base, ...(a ? { m: a.old, v: age, q: [a.top] } : {}), ...(team ? { tr: team.r, tq: team.q } : {}), s })
      }
    }
    for (const f of all) add(mem, mixId(f), l, age)
  }
  return events
}
