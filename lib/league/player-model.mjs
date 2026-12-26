// The NBA Player Model, in one place. A direct port of the formulas on /nba-model
// (public/nba-model/index.html, function run()) so /awards, /stats and the Analytics Lab rank
// players exactly as that page does. scripts/test.mjs and the browser tests check that they agree.
// Pure functions only: no data is fetched or invented here.

export const MODEL_DEFAULTS = { off: 0.6, imp: 0.55, g: 0.4, mp: 15 }

function pctFn(values) {
  const s = values.filter(Number.isFinite).sort((a, b) => a - b)
  const n = s.length
  return (v) => {
    if (!Number.isFinite(v) || !n) return 0
    let lo = 0, hi = n
    while (lo < hi) { const m = (lo + hi) >> 1; if (s[m] < v) lo = m + 1; else hi = m }
    let e = lo
    while (e < n && s[e] === v) e++
    return Math.round(((lo + (e - lo) / 2) / n) * 1000) / 10
  }
}

const CATS = ['scoring', 'eff', 'play', 'sec', 'oimp', 'dimp', 'stl', 'blk', 'dreb', 'reb', 'val', 'load']
const n = (v) => (v === null || v === undefined ? NaN : v)

/** rows: per-game stats + published advanced stats. Returns scored copies; input is untouched. */
export function scorePlayers(rows, w = MODEL_DEFAULTS) {
  const maxG = Math.max(1, ...rows.map((r) => r.g))
  const ps = rows.map((r) => {
    const p = { ...r }
    const ts = Number.isFinite(n(r.ts)) ? r.ts : r.pts / (2 * (r.fga + 0.44 * r.fta))
    p.q = r.g >= Math.max(1, w.g * maxG) && r.mp >= w.mp
    const k = 36 / Math.max(r.mp, 8)
    const use = Math.min(1, (r.fga + 0.44 * r.fta) / 8)
    p.raw = {
      scoring: r.pts * 0.6 + r.pts * k * 0.4,
      eff: ts * use + 0.5 * (1 - use),
      play: r.ast * 0.6 + r.ast * k * 0.4,
      sec: r.ast / Math.max(r.tov, 0.3) - r.tov * k * 0.15,
      oimp: n(r.obpm), dimp: n(r.dbpm),
      stl: r.stl * k, blk: r.blk * k, dreb: r.drb * k,
      reb: r.trb * 0.5 + r.trb * k * 0.5,
      val: n(r.vorp), load: r.mp * Math.min(1, r.g / maxG),
    }
    return p
  })
  const qualified = ps.filter((p) => p.q)
  const Q = qualified.length >= 10 ? qualified : ps
  for (const p of ps) { p.pc = {}; p.mix = {} }
  for (const c of CATS) {
    const f = pctFn(Q.map((p) => p.raw[c]))
    for (const p of ps) p.pc[c] = f(p.raw[c])
  }
  const bpmF = pctFn(Q.map((p) => n(p.bpm)))
  const mpF = pctFn(Q.map((p) => p.mp))
  const rescale = (key, fn) => {
    const raw = new Map(ps.map((p) => [p, fn(p)]))
    const f = pctFn(Q.map((p) => raw.get(p)))
    for (const p of ps) { p[key] = f(raw.get(p)); p.mix[key] = raw.get(p) } // mix: the weighted score before it becomes a percentile
  }
  const dwsRate = (p) => n(p.dws) / Math.max(p.g * p.mp, 1)
  const dwsF = pctFn(Q.map(dwsRate))
  rescale('off', (p) => 0.3 * p.pc.scoring + 0.2 * p.pc.eff + 0.15 * p.pc.play + 0.05 * p.pc.sec + 0.3 * p.pc.oimp)
  rescale('def', (p) => 0.5 * p.pc.dimp + 0.15 * p.pc.stl + 0.1 * p.pc.blk + 0.1 * p.pc.dreb + 0.15 * dwsF(dwsRate(p)))
  rescale('two', (p) => w.off * p.off + (1 - w.off) * p.def)
  rescale('best', (p) => (0.9 - w.imp) * p.two + w.imp * bpmF(n(p.bpm)) + 0.1 * mpF(p.mp))
  rescale('mv', (p) => 0.5 * p.best + 0.3 * p.pc.val + 0.2 * Math.min(1, p.g / maxG) * 100)
  return { players: ps, maxG }
}

/** Candidate pools and the score each race sorts by (same rules as /nba-model). */
export const RACE_RULES = {
  mvp: { score: 'mv', scoreLabel: 'Most Valuable score', pool: 'at least 65% of games, 20+ minutes a game', test: (p, G) => p.g >= 0.65 * G && p.mp >= 20 },
  dpoy: { score: 'def', scoreLabel: 'Defense score', pool: 'at least 60% of games, 20+ minutes a game', test: (p, G) => p.g >= 0.6 * G && p.mp >= 20 },
  roy: { score: 'best', scoreLabel: 'Best Player score', pool: 'rookies with at least 30% of games', test: (p, G) => p.rookie === true && p.g >= 0.3 * G },
  smoy: { score: 'best', scoreLabel: 'Best Player score', pool: 'started under half their games, at least 50% of games', test: (p, G) => p.g >= 0.5 * G && Number.isFinite(p.startShare) && p.startShare < 0.5 },
}
export const TEAM_RACES = {
  'all-nba': { from: 'mvp', teams: ['First Team', 'Second Team', 'Third Team'] },
  'all-defensive': { from: 'dpoy', teams: ['First Team', 'Second Team'] },
  'all-rookie': { from: 'roy', teams: ['First Team', 'Second Team'] },
}

export function runRace(scored, id, limit = 10) {
  const team = TEAM_RACES[id]
  const rule = RACE_RULES[team ? team.from : id]
  if (!rule) return []
  const size = team ? team.teams.length * 5 : limit
  return scored.players.filter((p) => rule.test(p, scored.maxG)).sort((a, b) => b[rule.score] - a[rule.score]).slice(0, size)
    .map((p, i) => ({ rank: i + 1, id: p.id, score: p[rule.score], player: p, team: team ? team.teams[Math.floor(i / 5)] : undefined }))
}

/**
 * Splits 100% across every eligible player: weight = e^(steepness × weighted score).
 * Used by the NBA Model page only. The award races use lib/awards/model.mjs. Order always matches runRace.
 */
export function raceWeights(scored, id, steepness) {
  const rule = RACE_RULES[id]
  if (!rule) return []
  const pool = scored.players.filter((p) => rule.test(p, scored.maxG)).sort((a, b) => b[rule.score] - a[rule.score])
  const top = Math.max(...pool.map((p) => p.mix[rule.score]))
  return pool.map((p) => ({ id: p.id, weight: Math.exp(steepness * (p.mix[rule.score] - top)) }))
}

/** 65-game rule check. teamGames = most games any current teammate has played (approximate). */
export function gamesEligibility(g, teamGames, required = 65, season = 82) {
  const missed = Math.max(0, teamGames - g)
  const allowed = season - required
  return { missed, allowed, status: missed > allowed ? 'out' : missed > allowed - 5 ? 'risk' : 'ok' }
}
