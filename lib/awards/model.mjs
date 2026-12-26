// ABO's award formulas. Each award is a handful of parts; each part is one number made from related statistics, so
// statistics that say the same thing (BPM, VORP, win shares, PER) share one part instead of being counted several times.
// Weights live in data/awards/model.json, fitted by scripts/build-award-model.mjs. Pure: no files and no network.

/** Minutes of average play mixed into rate statistics, so a hot 200 minutes does not outrank a strong 1,500. */
export const PRIOR = { bpm: 400, swing: 1000, per: 400 }
const clip = (v) => Math.min(4, Math.max(-4, v))
const mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)
/** production: the counting stats in one number, without shooting accuracy, which has its own part. */
export const production = (p) => p.pts + 1.2 * p.trb + 1.5 * p.ast + 2 * p.stl + 2 * p.blk - p.tov

export const PARTS = {
  production: { label: 'Production', about: 'Points, rebounds, assists, steals, blocks and turnovers a game' },
  impact: { label: 'Overall impact', about: 'Box plus-minus, VORP, win shares and PER in one index, plus how the team did with him on and off the court' },
  efficiency: { label: 'Efficiency', about: 'Points added by shooting better than the league on his own attempts' },
  twoway: { label: 'Two-way play', about: 'Offensive and defensive impact together. A weak side costs more than a strong side adds' },
  team: { label: 'Team success', about: 'Winning percentage, and margin adjusted for the schedule' },
  available: { label: 'Availability and consistency', about: 'Share of team games played, and how steady he is from game to game' },
  sentiment: { label: 'Voter sentiment', about: 'Place on the NBA.com ladder, when a recent one is on file' },
  scoring: { label: 'Scoring', about: 'Points a game' },
  defense: { label: 'Defensive impact', about: 'Defensive box plus-minus and defensive win shares' },
  stops: { label: 'Blocks and steals', about: 'Blocks count a little more than steals' },
  glass: { label: 'Defensive rebounding', about: 'Defensive rebounds a game' },
  teamDefense: { label: 'Team defense', about: 'Points his team allows per 100 possessions' },
  leap: { label: 'Leap over last season', about: 'Production gained since last season' },
  best: { label: 'Leap over his best', about: 'Production above his best earlier season' },
  level: { label: 'How good he is now', about: 'Production and impact this season' },
  sophomore: { label: 'Not a second-year player', about: 'Voters expect second-year players to improve' },
  arrival: { label: 'Was not already a star', about: 'Voters pass over players who were already among the best last season' },
  over: { label: 'Beating expectations', about: 'Wins above what last season pointed to' },
  record: { label: 'Record', about: 'Winning percentage' },
  clutch: { label: 'Clutch scoring', about: 'Points in the last five minutes with the score within five, at an 82-game pace' },
  cool: { label: 'Clutch shooting', about: 'Points added by shooting better than the league in those minutes' },
  dishes: { label: 'Clutch playmaking', about: 'Assists minus turnovers in those minutes' },
  margin: { label: 'Point margin', about: 'Net rating adjusted for the schedule' },
}
const FULL = ['production', 'impact', 'team', 'efficiency', 'available']
const DEF = ['defense', 'stops', 'glass', 'teamDefense', 'available']
const ROOK = ['production', 'scoring', 'impact', 'efficiency', 'team', 'available']
/** `start` is the weight each award began with, before any testing. */
export const FORMULAS = {
  apoy: { name: 'ABO Player of the Year', start: { impact: 30, production: 25, efficiency: 20, twoway: 15, available: 10 }, pool: 'stars' },
  mvp: { name: 'Most Valuable Player', start: { production: 25, impact: 25, team: 20, efficiency: 15, available: 10, sentiment: 5 }, pool: 'stars', rule65: true },
  dpoy: { name: 'Defensive Player of the Year', start: { defense: 35, stops: 20, glass: 10, teamDefense: 25, available: 10 }, pool: 'defenders', rule65: true },
  roy: { name: 'Rookie of the Year', start: { production: 30, scoring: 25, impact: 20, efficiency: 10, team: 5, available: 10 }, pool: 'rookies' },
  mip: { name: 'Most Improved Player', start: { leap: 30, best: 25, level: 20, team: 5, sophomore: 10, arrival: 10 }, pool: 'risers', rule65: true },
  smoy: { name: 'Sixth Man of the Year', start: { scoring: 35, production: 20, impact: 15, efficiency: 10, team: 10, available: 10 }, pool: 'bench' },
  clutch: { name: 'Clutch Player of the Year', start: { clutch: 60, cool: 15, dishes: 10, team: 15 }, pool: 'clutch' },
  coy: { name: 'Coach of the Year', start: { over: 50, record: 35, margin: 15 }, pool: 'teams' },
  'all-nba': { name: 'All-NBA Teams', start: { production: 30, impact: 25, team: 20, efficiency: 10, available: 15 }, pool: 'stars', rule65: true, picks: 15 },
  'all-defensive': { name: 'All-Defensive Teams', start: { defense: 35, stops: 20, glass: 5, teamDefense: 25, available: 15 }, pool: 'defenders', rule65: true, picks: 10 },
  'all-rookie': { name: 'All-Rookie Teams', start: { production: 35, scoring: 20, impact: 20, efficiency: 5, team: 5, available: 15 }, pool: 'rookies', picks: 10 },
}
export const PART_SETS = { FULL, DEF, ROOK }

/** Who can be ranked. Shares are of team games, so the same rule works in December and in April. */
export const POOLS = {
  stars: { text: 'at least 60% of team games and 24 minutes a game', test: (p) => p.g >= 0.6 * p.teamG && p.mp >= 24 },
  defenders: { text: 'at least 60% of team games and 22 minutes a game', test: (p) => p.g >= 0.6 * p.teamG && p.mp >= 22 },
  rookies: { text: 'first-year players with at least 35% of team games and 12 minutes a game', test: (p) => p.rookie && p.g >= 0.35 * p.teamG && p.mp >= 12 },
  risers: { text: 'at least 60% of team games, 24 minutes a game and a real season last year', test: (p) => p.g >= 0.6 * p.teamG && p.mp >= 24 && !!p.prior },
  clutch: { text: 'at least 60% of team games and some clutch minutes', test: (p) => p.g >= 0.6 * p.teamG },
  bench: { text: 'more games off the bench than started, at least 55% of team games and 14 minutes a game', test: (p) => p.gs < p.g / 2 && p.g >= 0.55 * p.teamG && p.mp >= 14 },
}

function scaler(values) { const v = values.filter(Number.isFinite), m = mean(v), s = Math.sqrt(mean(v.map((x) => (x - m) ** 2))) || 1; return (x) => (Number.isFinite(x) ? clip((x - m) / s) : 0) }

/** Every player's parts, measured against regular rotation players: 0 is their average, 1 is one standard deviation better. */
export function playerParts(players, teams) {
  const base = players.filter((p) => p.mp >= 18 && p.g >= 0.4 * p.teamG), rate = (p, k, avg) => (Number.isFinite(p[k]) ? (p[k] * p.min + avg * PRIOR[k]) / (p.min + PRIOR[k]) : null)
  const f = {
    bpm: (p) => rate(p, 'bpm', -1), per: (p) => rate(p, 'per', 14), swing: (p) => rate(p, 'swing', 0), vorp: (p) => p.vorp / p.teamG, ws: (p) => p.ws / p.teamG,
    production, pts: (p) => p.pts, shoot: (p) => ((p.ts ?? p.lgTs) - p.lgTs) * 2 * p.tsa, o: (p) => (p.obpm * p.min - 200) / (p.min + 400), d: (p) => (p.dbpm * p.min - 100) / (p.min + 400), dws: (p) => p.dws / p.teamG,
    played: (p) => Math.min(1, p.g / p.teamG), steady: (p) => p.steady, stops: (p) => 1.4 * p.blk + p.stl, drb: (p) => p.drb,
  }
  const z = Object.fromEntries(Object.entries(f).map(([k, fn]) => [k, ((s) => (p) => s(fn(p)))(scaler(base.map(fn)))]))
  const T = [...teams.values()], tz = (fn) => { const s = scaler(T.map(fn)); return (p) => s(fn(p)) }
  const pct = tz((t) => t.pct), net = tz((t) => t.net + t.sos), dr = tz((t) => -t.drtg - 0)
  const raw = players.map((p) => {
    const t = teams.get(p.team), box = mean([z.bpm(p), z.vorp(p), z.ws(p), z.per(p)]), o = z.o(p), d = z.d(p), side = net(t)
    return { p, parts: {
      production: z.production(p), scoring: z.pts(p), impact: 0.85 * box + 0.15 * z.swing(p), efficiency: z.shoot(p), twoway: (o + d) / 2 - 0.25 * Math.abs(o - d),
      team: 0.7 * pct(t) + 0.3 * side, available: 0.75 * z.played(p) + 0.25 * z.steady(p), defense: (z.d(p) + z.dws(p)) / 2, stops: z.stops(p), glass: z.drb(p), teamDefense: dr(t),
      level: (z.production(p) + box) / 2, leap: 0, best: 0, sophomore: 0, arrival: 0,
    } }
  })
  const risers = raw.filter((x) => x.p.prior && x.p.mp >= 18), a = scaler(risers.map((x) => production(x.p) - x.p.prior.last)), b = scaler(risers.map((x) => production(x.p) - x.p.prior.best)), was = scaler(base.map(production))
  for (const x of raw) if (x.p.prior) { x.parts.leap = a(production(x.p) - x.p.prior.last); x.parts.best = b(production(x.p) - x.p.prior.best); x.parts.sophomore = x.p.prior.second ? -1 : 0; x.parts.arrival = -Math.max(0, was(x.p.prior.best) - 1) }
  return raw
}
/** rows: [NBA id, points, FG, FGA, FT, FTA, assists, turnovers, games]. `find` gives the player's own parts for his team. */
export function clutchParts(rows, find) {
  const l = rows.flatMap((r) => { const x = find(String(r[0])); return x ? [{ r, x }] : [] }), sum = (k) => l.reduce((n, { r }) => n + r[k], 0), lg = sum(1) / (2 * (sum(3) + 0.44 * sum(5)))
  const pace = ({ r, x }) => (82 * r[1]) / x.p.teamG, cool = ({ r }) => r[1] - lg * 2 * (r[3] + 0.44 * r[5]), dish = ({ r }) => r[6] - r[7], base = l.filter(({ r, x }) => (82 * r[1]) / x.p.teamG >= 25)
  const a = scaler(base.map(pace)), b = scaler(base.map(cool)), c = scaler(base.map(dish))
  return l.map((o) => ({ p: { ...o.x.p, clutch: o.r }, parts: { clutch: a(pace(o)), cool: b(cool(o)), dishes: c(dish(o)), team: o.x.parts.team } }))
}
/** Teams drift back toward .500: this is the record last season points to. */
export const expected = (last) => 0.5 + 0.64 * (last - 0.5)
export function coachParts(teams, lastPct) {
  const l = [...teams.values()].filter((t) => lastPct[t.team] !== undefined).map((t) => { const n = Math.min(1, t.g / 40); return { t, over: (t.pct - expected(lastPct[t.team])) * n } })
  const a = scaler(l.map((x) => x.over)), b = scaler(l.map((x) => x.t.pct)), c = scaler(l.map((x) => x.t.net + x.t.sos))
  return l.map((x) => ({ p: { id: x.t.team, name: x.t.team, team: x.t.team, ...x.t, last: lastPct[x.t.team], expected: expected(lastPct[x.t.team]) }, parts: { over: a(x.over), record: b(x.t.pct), margin: c(x.t.net + x.t.sos) } }))
}
/** Weighted sum of the parts. Weights are shares of 1; a part with no data is left out and the rest are scaled up. */
export function scoreOf(parts, weights) { let s = 0, w = 0; for (const [k, v] of Object.entries(weights)) if (v && parts[k] !== undefined && parts[k] !== null) { s += v * parts[k]; w += v } return w ? s / w : 0 }
/** The league's 65-game rule: 20-minute games, and up to two of 15 to 19 minutes. */
export const counted = (p) => p.full + Math.min(2, p.near)
export function rule65(p, season = 82) {
  const have = counted(p), left = Math.max(0, season - p.teamG), most = have + left, spare = most - 65
  return { have, most, spare, status: spare < 0 ? 'out' : have >= 65 ? 'met' : spare < 4 ? 'risk' : 'track' }
}
export const softmax = (scores, heat) => { const m = Math.max(...scores), e = scores.map((s) => Math.exp(heat * (s - m))), z = e.reduce((a, b) => a + b, 0); return e.map((v) => v / z) }
/** Chances for one winner: the choice model, mixed with a share `doubt` for what no formula sees coming. */
export function chancesOf(scores, heat, doubt) { const p = softmax(scores, heat), n = scores.length, o = scores.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]), flat = Array(n); o.forEach(([, i], r) => { flat[i] = n <= 10 ? 1 / n : r < 10 ? 0.09 : 0.1 / (n - 10) }); return p.map((v, i) => (1 - doubt) * v + doubt * flat[i]) }
/** 0 to 100, easy to read: 50 is an average regular, and each standard deviation is 15 points. */
export const display = (score) => Math.max(0, Math.min(100, 50 + 15 * score))
