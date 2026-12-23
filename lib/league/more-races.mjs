// Most Improved Player and Coach of the Year projections. Tested on every past winner by
// scripts/build-award-context.mjs, which stores the results in data/awards/context.json.
// Pure functions only: the page and the test run exactly the same formulas.

/** Box-score production a game. Totals in, one number out. */
export const production = (r) => (r.pts + 1.2 * r.trb + 1.5 * r.ast + 2 * (r.stl ?? 0) + 2 * (r.blk ?? 0) - (r.tov ?? 0) - 0.7 * (r.fga - r.fg) - 0.4 * (r.fta - r.ft)) / r.g

export const MIP = { share: 0.6, minutes: 24, priorShare: 0.4, priorMinutes: 10, level: 0.1, best: 0.5, second: 2 }
/** Half the rise over last season, half the rise over his best season before, plus a little for how good he is now. Second-year players are expected to rise. */
export const mipScore = (now, last, best, secondYear) => (now - last) * (1 - MIP.best) + (now - best) * MIP.best + MIP.level * now - (secondYear ? MIP.second : 0)

/** The winning percentage a team’s last season points to: teams drift back toward .500. */
export const COY = { keep: 0.64, record: 0.3 }
export const expectedPct = (last) => 0.5 + COY.keep * (last - 0.5)
export const coyScore = (pct, last) => pct - expectedPct(last) + COY.record * pct

/** Points in the last five minutes of games within five, at an 82-game pace. */
export const clutchScore = (pts, teamGames) => (pts * 82) / Math.max(1, teamGames)

/** Shares of 100% from scores, in hundredths of a percent that add up to exactly 10,000. */
export function weights(scores, steepness) { const m = Math.max(...scores); return scores.map((s) => Math.exp(steepness * (s - m))) }
