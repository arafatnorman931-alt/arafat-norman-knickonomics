// Team feats: one line for each team and game, and winning runs. Pure. Counted since 2001–02, like everything else from box scores.
export const TEAM_LISTS = ['pts', 'tp', 'ast', 'margin']
const TOP = 200, OWN = 40, RUN = 8, OWN_RUNS = 5
/** Player lines of one season → [team, end, phase, date, opponent, points, their points, threes, assists]. */
export function teamGames(lines) {
  const games = new Map(), out = []
  for (const l of lines) {
    const g = l.date + '|' + (l.game_id ?? l.game), m = games.get(g) ?? games.set(g, new Map()).get(g)
    const t = m.get(l.team) ?? m.set(l.team, [l.team, l.end, l.phase ? 1 : 0, l.date, l.opp, 0, 0, 0, 0]).get(l.team)
    t[5] += l.pts; t[7] += l.tp; t[8] += l.ast
  }
  for (const m of games.values()) { const two = [...m.values()]; if (two.length !== 2 || two[0][5] === two[1][5]) continue; two[0][6] = two[1][5]; two[1][6] = two[0][5]; out.push(...two) }
  return out.sort((a, b) => (a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : a[0] < b[0] ? -1 : 1))
}
export const teamValue = (r, k) => (k === 'pts' ? r[5] : k === 'tp' ? r[7] : k === 'ast' ? r[8] : r[5] - r[6])
/** Regular-season wins in a row inside one season: [team, end, length, from, to]. */
export function winRuns(rows) {
  const now = new Map(), out = []
  for (const r of rows) { if (r[2]) continue; const k = r[0] + r[1], x = now.get(k); if (r[5] > r[6]) { if (x) { x[2]++; x[4] = r[3] } else { const n = [r[0], r[1], 1, r[3], r[3]]; now.set(k, n); out.push(n) } } else now.delete(k) }
  return out
}
/** The smallest value a list still holds in full: for the league, and for each franchise. */
export function cutsOf(rows, runs) {
  const nth = (l, n) => { const s = [...l].sort((a, b) => b - a); return s[Math.min(n, s.length) - 1] ?? 0 }, by = Map.groupBy(rows, (r) => r[0]), cuts = {}
  for (const k of TEAM_LISTS) cuts[k] = { all: nth(rows.map((r) => teamValue(r, k)), TOP), ...Object.fromEntries([...by].map(([t, l]) => [t, nth(l.map((r) => teamValue(r, k)), OWN)])) }
  cuts.streak = { all: RUN, ...Object.fromEntries([...Map.groupBy(runs, (r) => r[0])].map(([t, l]) => [t, Math.min(RUN, nth(l.map((r) => r[2]), OWN_RUNS))])) }
  return cuts
}
export const keepGames = (rows, cuts) => rows.filter((r) => TEAM_LISTS.some((k) => { const v = teamValue(r, k); return v > 0 && (v >= cuts[k].all || v >= (cuts[k][r[0]] ?? Infinity)) }))
export const keepRuns = (runs, cuts) => runs.filter((r) => r[2] >= cuts.streak.all || r[2] >= (cuts.streak[r[0]] ?? Infinity))
