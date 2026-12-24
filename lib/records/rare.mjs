// Finds rare feats that a career list cannot show: rookie and age records, perfect shooting nights and team records.
// Pure: same games in, same events out. Everything is counted since 2001–02, except rookie season totals (all NBA seasons).
const CATS = ['pts', 'trb', 'ast', 'stl', 'blk', 'tp']
const FLOOR = { pts: 40, trb: 20, ast: 15, stl: 7, blk: 8, tp: 8 }
const SEASON_FLOOR = { pts: 1200, trb: 600, ast: 400, stl: 110, blk: 130, tp: 130 }
const tens = (l) => ['pts', 'trb', 'ast', 'stl', 'blk'].filter((k) => l[k] >= 10).length
/** Kinds of game whose youngest and oldest makers are kept. */
export const AGE_GAMES = {
  pts30: (l) => l.pts >= 30, pts40: (l) => l.pts >= 40, pts50: (l) => l.pts >= 50, pts60: (l) => l.pts >= 60, td: (l) => tens(l) >= 3, td30: (l) => tens(l) >= 3 && l.pts >= 30, td40: (l) => tens(l) >= 3 && l.pts >= 40,
  trb20: (l) => l.trb >= 20, ast15: (l) => l.ast >= 15, ast20: (l) => l.ast >= 20, tp8: (l) => l.tp >= 8, tp10: (l) => l.tp >= 10, blk8: (l) => l.blk >= 8,
}
const AGE_SCORE = { pts30: 62, pts40: 76, pts50: 88, pts60: 94, td: 78, td30: 80, td40: 88, trb20: 66, ast15: 64, ast20: 84, tp8: 64, tp10: 80, blk8: 62 }
export const TEAM_CATS = ['pts', 'tp', 'ast', 'margin', 'streak']
const DAY = 86_400_000, YEAR = 365.2425 * DAY
export const newRare = () => ({ rookie: Object.fromEntries(CATS.map((k) => [k, []])), young: {}, old: {}, perfect: [], team: Object.fromEntries(TEAM_CATS.map((k) => [k, []])), fran: {} })

/**
 * lines: one row per player per game, one season. first(id): the season (end year) he began. born(id): ISO date or null.
 * rookieTops: { pts: [[id, total, end], …] } best rookie seasons before this one.
 */
export function rare(mem, lines, { end, first, born, rookieTops, quiet = false }) {
  const events = [], list = [...lines].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : String(a.game_id ?? a.game) < String(b.game_id ?? b.game) ? -1 : 1))
  const say = (e) => { if (!quiet) events.push(e) }
  const totals = new Map(), had = new Map()
  for (const l of list) {
    const base = { d: l.date, id: l.id, t: l.team, o: l.opp, y: end, p: l.phase ? 1 : 0 }, box = [l.pts, l.trb, l.ast, l.stl, l.blk, l.tp, Math.round(l.min), l.fg, l.fga]
    if (first(l.id) === end) {
      for (const k of CATS) {
        const v = l[k], top = mem.rookie[k]
        if (v >= FLOOR[k]) { const r = 1 + top.filter((x) => x[1] > v).length, ties = top.filter((x) => x[1] === v).length; if (r <= 5 && r + ties <= 8) say({ k: 'rook', ...base, c: k, v, r, n: ties, q: top.filter((x) => x[1] >= v).slice(0, 4), b: box, s: Math.round((r === 1 ? 86 : 72 - r * 2) - (ties ? 6 : 0)) }) }
        if (v >= FLOOR[k] * 0.6) { top.push([l.id, v, l.date]); top.sort((a, b) => b[1] - a[1] || (a[2] < b[2] ? -1 : 1)); if (top.length > 40) top.length = 40 }
        if (!l.phase) {
          const t = totals.get(l.id) ?? totals.set(l.id, {}).get(l.id), was = t[k] ?? 0; t[k] = was + v
          if (v && t[k] >= SEASON_FLOOR[k]) { const above = rookieTops[k].filter((x) => x[1] > t[k]).length, before = had.get(l.id + k) ?? 99; if (above + 1 <= 10 && above + 1 < before) { had.set(l.id + k, above + 1); say({ k: 'rseason', ...base, c: k, v: t[k], r: above + 1, q: rookieTops[k].filter((x) => x[1] <= t[k]).slice(0, 3), s: above === 0 ? 94 : above < 3 ? 78 : above < 5 ? 68 : 58 }) } }
        }
      }
    }
    const b = born(l.id)
    if (b && Number.isFinite(Date.parse(b))) {
      const age = (Date.parse(l.date) - Date.parse(b)) / YEAR
      for (const g in AGE_GAMES) if (AGE_GAMES[g](l)) {
        const y = mem.young[g], o = mem.old[g]
        if (!y || age < y[1]) { if (y && y[0] !== l.id) say({ k: 'age', ...base, m: 0, g, v: +age.toFixed(3), q: [[y[0], y[1], y[2]]], b: box, s: AGE_SCORE[g] }); mem.young[g] = [l.id, +age.toFixed(3), l.date] }
        if (!o || age > o[1]) { if (o && (o[0] !== l.id || age - (mem.oldSaid?.[g] ?? 0) > 0.5)) { say({ k: 'age', ...base, m: 1, g, v: +age.toFixed(3), q: [[o[0], o[1], o[2]]], b: box, s: AGE_SCORE[g] }); (mem.oldSaid ??= {})[g] = age } mem.old[g] = [l.id, +age.toFixed(3), l.date] }
      }
    }
    if (l.fga >= 10 && l.fg === l.fga) {
      const r = 1 + mem.perfect.filter((x) => x[1] > l.fg).length, ties = mem.perfect.filter((x) => x[1] === l.fg).length
      if (l.fg >= 12 || l.pts >= 28) say({ k: 'perf', ...base, v: l.fg, r, n: mem.perfect.length + 1, q: mem.perfect.filter((x) => x[1] >= l.fg).slice(0, 3), b: box, s: r === 1 ? (ties ? 84 : 92) : r <= 5 ? 72 : 58 })
      mem.perfect.push([l.id, l.fg, l.date]); mem.perfect.sort((a, b) => b[1] - a[1] || (a[2] < b[2] ? -1 : 1))
    }
  }
  // Teams: one row per team per game, from the player lines.
  const games = new Map()
  for (const l of list) { const g = l.date + (l.game_id ?? l.game), m = games.get(g) ?? games.set(g, new Map()).get(g), t = m.get(l.team) ?? m.set(l.team, { team: l.team, opp: l.opp, date: l.date, phase: l.phase, pts: 0, tp: 0, ast: 0 }).get(l.team); for (const k of ['pts', 'tp', 'ast']) t[k] += l[k] }
  const runs = new Map(), teamEvents = [], tell = (e) => { if (!quiet) teamEvents.push(e) }
  for (const m of games.values()) {
    const two = [...m.values()]; if (two.length !== 2 || two[0].pts === two[1].pts) continue
    for (const [t, u] of [two, [two[1], two[0]]]) {
      t.margin = t.pts - u.pts; const won = t.margin > 0
      if (!t.phase) { const r = runs.get(t.team) ?? { n: 0 }; runs.set(t.team, won ? { n: r.n + 1, from: r.n ? r.from : t.date } : { n: 0 }) }
      const fr = (mem.fran[t.team] ??= {})
      for (const k of TEAM_CATS) {
        const v = k === 'streak' ? (t.phase ? 0 : runs.get(t.team).n) : t[k]; if (v <= 0) continue
        const top = mem.team[k], r = 1 + top.filter((x) => x[1] > v && !(k === 'streak' && x[0] === t.team && x[3] === end)).length, old = fr[k]
        const e = { k: 'team', d: t.date, id: '', t: t.team, o: u.team, y: end, p: t.phase ? 1 : 0, c: k, v, r, score: [t.pts, u.pts], ...(k === 'streak' ? { from: runs.get(t.team).from } : {}) }
        const big = k === 'streak' ? v >= 12 : true
        const last = top.find((x) => k !== 'streak' || x[0] !== t.team || x[3] !== end)
        if (r <= 3 && big) tell({ ...e, q: top.filter((x) => !(k === 'streak' && x[0] === t.team && x[3] === end)).slice(0, 3), s: r === 1 ? (last && v > last[1] ? 92 : 84) : 68 })
        else if (old && v > old[0] && big && k !== 'margin') tell({ ...e, fr: 1, q: [[t.team, old[0], old[1]]], s: k === 'ast' ? 52 : 62 })
        if (!old || v > old[0]) fr[k] = [v, t.date]
        const same = k === 'streak' ? top.findIndex((x) => x[0] === t.team && x[3] === end) : -1
        if (same >= 0) { if (v > top[same][1]) top.splice(same, 1, [t.team, v, t.date, end]) } else top.push([t.team, v, t.date, end])
        top.sort((a, b) => b[1] - a[1] || (a[2] < b[2] ? -1 : 1)); if (top.length > 25) top.length = 25
      }
    }
  }
  // A run of wins or a rookie climbing says it once: keep the last word of the same feat.
  const keep = new Map(); for (const e of teamEvents) keep.set(e.c === 'streak' ? `${e.t}streak${e.from}` : `${e.d}${e.t}${e.c}`, e)
  return { events, teamEvents: [...keep.values()] }
}
/** Best rookie seasons in every statistic, from season rows of players' first NBA season. */
export function rookieTops(rows, first, before) {
  return Object.fromEntries(CATS.map((k) => [k, rows.filter((r) => !r.phase && r.end < before && first(r.id) === r.end && r[k]).map((r) => [r.id, r[k], r.end]).sort((a, b) => b[1] - a[1]).slice(0, 25)]))
}
