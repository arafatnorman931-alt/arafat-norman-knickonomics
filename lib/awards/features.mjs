// Award features, worked out from box scores. Past seasons and this season go through exactly the same code,
// so a formula that was tested on the past means the same thing today. Pure: no files and no network.
import { advancedStats } from '../league/advanced.mjs'

const S = ['min', 'pts', 'trb', 'orb', 'drb', 'ast', 'stl', 'blk', 'tov', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta', 'pf']
const mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)
const sd = (l) => { const m = mean(l); return Math.sqrt(mean(l.map((x) => (x - m) ** 2))) }
/** John Hollinger's game score, one number for a box score line. */
export const gameScore = (l) => l.pts + 0.4 * l.fg - 0.7 * l.fga - 0.4 * (l.fta - l.ft) + 0.7 * l.orb + 0.3 * l.drb + l.stl + 0.7 * l.ast + 0.7 * l.blk - 0.4 * l.pf - l.tov

/** Team record, margin and defense from the same box scores. */
export function teamTable(lines) {
  const games = new Map()
  for (const l of lines) { const g = games.get(l.game) ?? games.set(l.game, { date: l.date, t: new Map() }).get(l.game); const t = g.t.get(l.team) ?? g.t.set(l.team, Object.fromEntries(S.map((k) => [k, 0]))).get(l.team); for (const k of S) t[k] += l[k] }
  const out = new Map(), at = (t) => out.get(t) ?? out.set(t, { team: t, g: 0, w: 0, pf: 0, pa: 0, poss: 0, opps: [], dates: [] }).get(t)
  const poss = (a, b) => a.fga + 0.4 * a.fta - (1.07 * a.orb * (a.fga - a.fg)) / Math.max(1, a.orb + b.drb) + a.tov
  for (const { date, t } of [...games.values()].sort((a, b) => (a.date < b.date ? -1 : 1))) {
    if (t.size !== 2) continue
    const [[x, a], [y, b]] = [...t], p = (poss(a, b) + poss(b, a)) / 2
    for (const [me, op, m, o] of [[x, y, a, b], [y, x, b, a]]) { const r = at(me); r.g++; r.w += m.pts > o.pts ? 1 : 0; r.pf += m.pts; r.pa += o.pts; r.poss += p; r.opps.push(op); r.use = (r.use ?? 0) + m.fga + 0.44 * m.fta + m.tov; r.min = (r.min ?? 0) + m.min; r.dates.push(date) }
  }
  for (const r of out.values()) { r.pct = r.w / r.g; r.net = (100 * (r.pf - r.pa)) / r.poss; r.ortg = (100 * r.pf) / r.poss; r.drtg = (100 * r.pa) / r.poss }
  // Strength of schedule: the average margin of the teams faced.
  for (const r of out.values()) r.sos = mean(r.opps.map((o) => out.get(o).net))
  return out
}

/** Offensive win shares by Basketball-Reference's published method (Dean Oliver's points produced), one stint at a time. */
export function offensiveShares(lines) {
  const zero = () => Object.fromEntries(S.map((k) => [k, 0])), add = (a, b) => { for (const k of S) a[k] += b[k]; return a }
  const T = new Map(), O = new Map(), P = new Map(), G = new Map(), byGame = new Map()
  for (const l of lines) { const g = byGame.get(l.game) ?? byGame.set(l.game, new Map()).get(l.game); add(g.get(l.team) ?? g.set(l.team, zero()).get(l.team), l); const k = l.playerId + '|' + l.team; add(P.get(k) ?? P.set(k, zero()).get(k), l) }
  for (const g of byGame.values()) { if (g.size !== 2) continue; const [[a, x], [b, y]] = [...g]; for (const [t, m, o] of [[a, x, y], [b, y, x]]) { add(T.get(t) ?? T.set(t, zero()).get(t), m); add(O.get(t) ?? O.set(t, zero()).get(t), o); G.set(t, (G.get(t) ?? 0) + 1) } }
  const poss = (a, b) => a.fga + 0.4 * a.fta - (1.07 * a.orb * (a.fga - a.fg)) / (a.orb + b.drb) + a.tov
  const lg = zero(); let lp = 0, lgG = 0, pace = 0; const tp = new Map()
  for (const [t, m] of T) { const p = (poss(m, O.get(t)) + poss(O.get(t), m)) / 2; tp.set(t, { p, pace: (48 * p) / (m.min / 5) }); add(lg, m); lp += p; lgG += G.get(t) }
  for (const v of tp.values()) pace += v.pace / tp.size
  const out = new Map()
  for (const [k, s] of P) {
    const [id, t] = k.split('|'), m = T.get(t), o = O.get(t); if (!m || !s.min) continue
    const q = (s.min / (m.min / 5)), qA = q * 1.14 * ((m.ast - s.ast) / m.fg) + (((m.ast / m.min) * s.min * 5 - s.ast) / ((m.fg / m.min) * s.min * 5 - s.fg || 1)) * (1 - q), qa = Number.isFinite(qA) ? Math.min(1, Math.max(0, qA)) : 0
    const fgp = s.fga ? 1 - 0.5 * ((s.pts - s.ft) / (2 * s.fga)) * qa : 0, fgPart = s.fg * fgp, astPart = 0.5 * ((m.pts - m.ft - (s.pts - s.ft)) / (2 * (m.fga - s.fga) || 1)) * s.ast, ftp = s.fta ? s.ft / s.fta : 0, ftPart = (1 - (1 - ftp) ** 2) * 0.4 * s.fta
    const score = m.fg + (1 - (1 - m.ft / m.fta) ** 2) * m.fta * 0.4, orbPct = m.orb / (m.orb + o.drb), play = score / (m.fga + m.fta * 0.4 + m.tov), ow = ((1 - orbPct) * play) / ((1 - orbPct) * play + orbPct * (1 - play)), orbPart = s.orb * ow * play
    const sc = (fgPart + astPart + ftPart) * (1 - (m.orb / score) * ow * play) + orbPart, used = sc + (s.fga - s.fg) * (1 - 1.07 * orbPct) + (1 - ftp) ** 2 * 0.4 * s.fta + s.tov
    const pfg = 2 * (s.fg + 0.5 * s.tp) * fgp, past = 2 * ((m.fg - s.fg + 0.5 * (m.tp - s.tp)) / (m.fg - s.fg || 1)) * 0.5 * ((m.pts - m.ft - (s.pts - s.ft)) / (2 * (m.fga - s.fga) || 1)) * s.ast, por = s.orb * ow * play * (m.pts / score)
    const prod = (pfg + past + s.ft) * (1 - (m.orb / score) * ow * play) + por
    const marginal = prod - 0.92 * (lg.pts / lp) * used, per = 0.32 * (lg.pts / lgG) * (tp.get(t).pace / pace)
    out.set(id, (out.get(id) ?? 0) + marginal / per)
  }
  return out
}

/** One row per player. `lines` must hold one season's regular games up to the day being ranked. */
export function features(lines, { onOff = null } = {}) {
  const teams = teamTable(lines), adv = advancedStats(lines.filter((l) => l.min > 0)), ows = offensiveShares(lines.filter((l) => l.min > 0)), by = new Map()
  for (const l of lines) if (l.min > 0) by.set(l.playerId, [...(by.get(l.playerId) ?? []), l])
  let tsN = 0, tsD = 0; for (const l of lines) { tsN += l.pts; tsD += 2 * (l.fga + 0.44 * l.fta) }
  const lgTs = tsN / tsD, out = []
  for (const [id, all] of by) {
    const ls = all.sort((a, b) => (a.date < b.date ? -1 : 1)), last = ls.at(-1), team = teams.get(last.team), a = adv.get(id); if (!team || !a) continue
    const g = ls.length, t = Object.fromEntries(S.map((k) => [k, ls.reduce((n, l) => n + l[k], 0)])), tsa = t.fga + 0.44 * t.fta, gs = ls.map(gameScore), M = [...new Set(ls.map((l) => l.team))]
    // Games his teams played while he was there: a traded player is measured against the club he is on now.
    const teamG = M.length === 1 ? team.g : Math.max(team.g, g)
    const plus = ls.every((l) => Number.isFinite(l.pm)) ? ls.reduce((n, l) => n + l.pm, 0) : null
    let on = null, off = null
    if (plus !== null && M.length === 1) { const share = t.min / (team.g * 48), p = team.poss * share, rest = team.poss - p; if (p > 100 && rest > 100) { on = (100 * plus) / p; off = (100 * (team.pf - team.pa - plus)) / rest } }
    const swing = on !== null ? on - off : onOff?.get(id) ?? null
    out.push({
      id, name: last.name, team: last.team, pos: last.pos, g, teamG, gs: ls.reduce((n, l) => n + l.gs, 0), mp: t.min / g, min: t.min,
      full: ls.filter((l) => l.min >= 20).length, near: ls.filter((l) => l.min >= 15 && l.min < 20).length,
      pts: t.pts / g, trb: t.trb / g, ast: t.ast / g, stl: t.stl / g, blk: t.blk / g, tov: t.tov / g, drb: t.drb / g, ts: tsa ? t.pts / (2 * tsa) : null, lgTs, tsa: tsa / g,
      fg3: t.tpa ? t.tp / t.tpa : null, usg: (100 * (t.fga + 0.44 * t.fta + t.tov) * (team.min / 5)) / (t.min * team.use),
      per: a.per, bpm: a.bpm, obpm: a.obpm, dbpm: a.dbpm, vorp: a.vorp, dws: a.dws, ws: a.dws + (ows.get(id) ?? 0), on, swing,
      gmsc: mean(gs), steady: mean(gs) > 0 ? 1 - Math.min(1, sd(gs) / mean(gs)) : 0,
      winPct: team.pct, teamNet: team.net, teamDrtg: team.drtg, sos: team.sos,
    })
  }
  return { players: out, teams }
}
