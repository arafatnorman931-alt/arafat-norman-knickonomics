// PER, true shooting, defensive win shares and an estimate of box plus/minus and VORP, from box scores.
// PER and win shares follow Basketball-Reference's published formulas. Box plus/minus follows the
// published BPM 2.0 method, simplified: positions come from the listed position and box-score shares.
const K = ['min', 'pts', 'trb', 'orb', 'drb', 'ast', 'stl', 'blk', 'tov', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta', 'pf']
const zero = () => Object.fromEntries(K.map((k) => [k, 0]))
const add = (a, b) => { for (const k of K) a[k] += b[k]; return a }
const clip = (v) => Math.min(5, Math.max(1, v))
const lerp = (a, b, x) => a + ((b - a) * (x - 1)) / 4
const POS = { PG: 1, SG: 2, G: 1.5, SF: 3, F: 3.5, PF: 4, C: 5 }

/** lines: one per player and game { playerId, team, game, pos, …K }. Returns Map(playerId → rates). */
export function advancedStats(lines) {
  const games = new Map()
  for (const l of lines) { const g = games.get(l.game) ?? games.set(l.game, new Map()).get(l.game); add(g.get(l.team) ?? g.set(l.team, zero()).get(l.team), l) }
  const teams = new Map()
  for (const g of games.values()) {
    if (g.size !== 2) continue
    const [[a, x], [b, y]] = [...g]
    for (const [t, me, opp] of [[a, x, y], [b, y, x]]) { const T = teams.get(t) ?? teams.set(t, { g: 0, me: zero(), opp: zero() }).get(t); T.g++; add(T.me, me); add(T.opp, opp) }
  }
  const poss = (a, b) => a.fga + 0.4 * a.fta - (1.07 * a.orb * (a.fga - a.fg)) / (a.orb + b.drb) + a.tov
  for (const T of teams.values()) { T.poss = (poss(T.me, T.opp) + poss(T.opp, T.me)) / 2; T.pace = (48 * T.poss) / (T.me.min / 5); T.o = (100 * T.me.pts) / T.poss; T.d = (100 * T.opp.pts) / T.poss }
  const all = [...teams.values()], L = zero(); for (const T of all) add(L, T.me)
  const lg = { poss: all.reduce((n, T) => n + T.poss, 0), games: all.reduce((n, T) => n + T.g, 0) }
  lg.rate = (100 * L.pts) / lg.poss; lg.pace = all.reduce((n, T) => n + T.pace, 0) / all.length
  const factor = 2 / 3 - (0.5 * (L.ast / L.fg)) / (2 * (L.fg / L.ft)), vop = L.pts / (L.fga - L.orb + L.tov + 0.44 * L.fta), drbp = (L.trb - L.orb) / L.trb

  // One stint per player and team.
  const stints = new Map()
  for (const l of lines) { const k = `${l.playerId}|${l.team}`; const s = stints.get(k) ?? stints.set(k, { id: l.playerId, team: l.team, pos: l.pos, s: zero() }).get(k); add(s.s, l) }
  const list = [...stints.values()].filter((x) => x.s.min > 0 && teams.has(x.team))
  for (const x of list) {
    const T = teams.get(x.team), { s } = x, M = T.me, O = T.opp
    x.share = s.min / (M.min / 5); x.poss = x.share * T.poss
    const of = (k) => s[k] / (M[k] * x.share)
    // PER before the league average is set to 15.
    const ar = M.ast / M.fg
    const u = s.tp + (2 / 3) * s.ast + (2 - factor * ar) * s.fg + s.ft * 0.5 * (1 + (1 - ar) + (2 / 3) * ar) - vop * s.tov - vop * drbp * (s.fga - s.fg) - vop * 0.44 * (0.44 + 0.56 * drbp) * (s.fta - s.ft)
      + vop * (1 - drbp) * (s.trb - s.orb) + vop * drbp * s.orb + vop * s.stl + vop * drbp * s.blk - s.pf * (L.ft / L.pf - 0.44 * (L.fta / L.pf) * vop)
    x.aper = ((lg.pace / T.pace) * u) / s.min
    // Defensive win shares.
    const dor = O.orb / (O.orb + M.drb), dfg = O.fg / O.fga, fm = (dfg * (1 - dor)) / (dfg * (1 - dor) + (1 - dfg) * dor), oft = O.ft / O.fta
    const stops = s.stl + s.blk * fm * (1 - 1.07 * dor) + s.drb * (1 - fm) + (((O.fga - O.fg - M.blk) / M.min) * fm * (1 - 1.07 * dor) + (O.tov - M.stl) / M.min) * s.min + (s.pf / M.pf) * 0.4 * O.fta * (1 - oft) ** 2
    const stop = (stops * O.min) / (T.poss * s.min), per = O.pts / (O.fg + (1 - (1 - oft) ** 2) * O.fta * 0.4)
    const drtg = T.d + 0.2 * (100 * per * (1 - stop) - T.d)
    x.dws = ((s.min / M.min) * T.poss * (1.08 * (lg.rate / 100) - drtg / 100)) / (0.32 * (L.pts / lg.games) * (T.pace / lg.pace))
    // Position (1 guard to 5 center) and offensive role (1 creator to 5 receiver).
    const listed = POS[x.pos] ?? 3
    x.p = clip(((2.13 + 8.668 * of('trb') - 2.486 * of('stl') + 0.992 * of('pf') - 3.536 * of('ast') + 1.667 * of('blk')) * s.min + listed * 50) / (s.min + 50))
    x.tsa = s.fga + 0.44 * s.fta; x.tp = M.pts / (M.fga + 0.44 * M.fta); x.eff = x.tsa ? s.pts / x.tsa : 0
    x.thr = (x.eff - (x.tp - 0.33)) * x.tsa; x.astShare = of('ast')
  }
  const by = new Map(); for (const x of list) by.set(x.team, [...(by.get(x.team) ?? []), x])
  const center = (team, k) => { for (let i = 0; i < 3; i++) { const w = team.reduce((n, x) => n + x.s.min, 0), avg = team.reduce((n, x) => n + x[k] * x.s.min, 0) / w; for (const x of team) x[k] = clip(x[k] - avg + 3) } }
  for (const [t, team] of by) {
    const T = teams.get(t), sum = team.reduce((n, x) => n + x.thr, 0)
    for (const x of team) x.role = clip(((6 - 6.642 * x.astShare - (8.544 * x.thr) / sum / x.share) * x.s.min + 200) / (x.s.min + 50))
    center(team, 'p'); center(team, 'role')
    for (const x of team) {
      const v = (k) => (100 * x.s[k]) / x.poss, pts = (100 * (x.eff - x.tp + 1) * x.tsa) / x.poss, { p, role } = x, guard = p < 3 ? (3 - p) / 2 : 0
      x.raw = 0.86 * pts + 0.389 * v('tp') + lerp(0.58, 1.034, p) * v('ast') - 0.964 * v('tov') + lerp(0.613, 0.181, p) * v('orb') + lerp(0.116, 0.181, p) * v('drb') + lerp(1.369, 1.008, p) * v('stl') + lerp(1.327, 0.703, p) * v('blk') - 0.367 * v('pf') + lerp(-0.56, -0.78, role) * v('fga') + lerp(-0.246, -0.343, role) * v('fta') - 0.818 * guard + 1.387 * (role - 3)
      x.rawO = 0.605 * pts + 0.477 * v('tp') + 0.476 * v('ast') + lerp(-0.579, -0.882, p) * v('tov') + lerp(0.606, 0.422, p) * v('orb') + lerp(-0.112, 0.103, p) * v('drb') + lerp(0.177, 0.294, p) * v('stl') + lerp(0.725, 0.097, p) * v('blk') - 0.439 * v('pf') + lerp(-0.33, -0.472, role) * v('fga') + lerp(-0.145, -0.208, role) * v('fta') - 1.698 * guard + 0.43 * (role - 3)
    }
    // Everyone's rating, weighted by time played, must add up to how good the team has been.
    const fit = (k, target) => (target - team.reduce((n, x) => n + x[k] * x.share, 0)) / 5
    const a = fit('raw', T.o - T.d), b = fit('rawO', T.o - lg.rate)
    for (const x of team) { x.bpm = x.raw + a; x.obpm = x.rawO + b; x.vorp = ((x.bpm + 2) * x.share * T.g) / 82 }
  }
  const scale = 15 / (list.reduce((n, x) => n + x.aper * x.s.min, 0) / list.reduce((n, x) => n + x.s.min, 0))
  const out = new Map()
  const people = new Map(); for (const x of list) people.set(x.id, [...(people.get(x.id) ?? []), x])
  const r = (n, d) => { const v = Math.round(n * 10 ** d) / 10 ** d; return v === 0 ? 0 : v }
  for (const [id, xs] of people) {
    const min = xs.reduce((n, x) => n + x.s.min, 0), mean = (f) => xs.reduce((n, x) => n + f(x) * x.s.min, 0) / min, s = xs.reduce((n, x) => add(n, x.s), zero())
    const shots = 2 * (s.fga + 0.44 * s.fta), bpm = r(mean((x) => x.bpm), 1), obpm = r(mean((x) => x.obpm), 1)
    out.set(id, { per: r(mean((x) => x.aper) * scale, 1), ts: shots ? r(s.pts / shots, 3) : null, dws: r(xs.reduce((n, x) => n + x.dws, 0), 1), obpm, dbpm: r(bpm - obpm, 1), bpm, vorp: r(xs.reduce((n, x) => n + x.vorp, 0), 1) })
  }
  return out
}
