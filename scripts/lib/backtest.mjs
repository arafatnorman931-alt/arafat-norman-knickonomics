// Runs the award-race formulas on past seasons and compares the result with the real winners.
// The archive has no BPM, VORP or defensive win shares, so PER above 15 stands in for overall
// and offensive BPM, and the two defensive inputs are missing. That makes this a rough test.
const h = await import('../../lib/history/store.ts')
const { RACE_RULES, scorePlayers, raceWeights } = await import('../../lib/league/player-model.mjs')
const { AWARD_WINNERS } = await import('../../lib/awards/winners.ts')

const debut = new Map()
for (const r of h.ROWS) if (r.phase === 0 && !(debut.get(r.id) <= r.end)) debut.set(r.id, r.end)

export function seasonRows(end) {
  return h.ROWS.filter((r) => r.phase === 0 && r.end === end && r.min && r.g).map((r) => {
    const a = h.advancedOf(r)
    const per = (k) => (r[k] ?? 0) / r.g
    const v = a.per === null ? NaN : a.per - 15
    return {
      id: r.id, g: r.g, mp: r.min / r.g, pts: per('pts'), trb: per('trb'), ast: per('ast'), stl: per('stl'), blk: per('blk'), tov: per('tov'),
      fga: per('fga'), fta: per('fta'), drb: per('drb'), ts: a.ts, obpm: v, dbpm: NaN, bpm: v, vorp: v * r.min, dws: NaN, rookie: debut.get(r.id) === end,
    }
  })
}
const FROM = { mvp: 1980, dpoy: 1983, roy: 1980 } // threes, steals, blocks and turnovers are all recorded from 1979–80

export function backtest(award) {
  const rule = RACE_RULES[award]
  const seasons = []
  for (let end = FROM[award]; end <= h.LAST; end++) {
    const scored = scorePlayers(seasonRows(end))
    const pool = raceWeights(scored, award, 0).map((x) => x.id)
    const score = new Map(scored.players.map((p) => [p.id, p.mix[rule.score]]))
    const winners = AWARD_WINNERS[award].filter((w) => w.end === end)
    seasons.push({ end, pool, x: pool.map((id) => score.get(id)), winners, ranks: winners.map((w) => pool.indexOf(w.id) + 1) })
  }
  const share = (s, k) => { const m = Math.max(...s.x); const e = s.x.map((v) => Math.exp(k * (v - m))); const z = e.reduce((a, b) => a + b, 0); return e.map((v) => v / z) }
  const fit = (k) => seasons.reduce((t, s) => { const p = share(s, k); return t + Math.log(Math.max(1e-6, s.ranks.filter(Boolean).reduce((a, r) => a + p[r - 1], 0))) }, 0)
  let steepness = 0
  for (let i = 1; i <= 300; i++) if (fit(i / 100) > fit(steepness)) steepness = i / 100
  const best = (s) => Math.min(...s.ranks.map((r) => r || 9999))
  return {
    steepness, from: FROM[award], to: h.LAST, seasons: seasons.length,
    favoriteWon: seasons.filter((s) => best(s) === 1).length, topFive: seasons.filter((s) => best(s) <= 5).length,
    averageFavorite: Math.round(seasons.reduce((t, s) => t + Math.max(...share(s, steepness)), 0) / seasons.length * 1000) / 10,
    results: seasons.map((s) => [s.end, h.nameOf(s.pool[0]), s.winners.map((w) => w.name).join(' and '), best(s) === 9999 ? null : best(s)]),
  }
}
export function calibration() {
  const races = { mvp: backtest('mvp'), dpoy: backtest('dpoy'), roy: backtest('roy') }
  // The archive does not say who started, so this race cannot be tested. It borrows Rookie of the Year's steepness because both sort by the same score.
  races.smoy = { steepness: races.roy.steepness, seasons: 0 }
  return { races }
}
