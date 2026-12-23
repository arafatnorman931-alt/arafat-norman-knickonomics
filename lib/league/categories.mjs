// Leaderboard definitions shared by the pages and the ranking-history job.
// Minimums follow the league's published ones (58 of 82 games, or a season total; 300 FG / 82 3P /
// 125 FT made), prorated to games played so far. A value that is not in the data is null, never 0.
const div = (a, b) => (Number.isFinite(a) && Number.isFinite(b) && b > 0 ? a / b : null)
const num = (v) => (Number.isFinite(v) ? v : null)

const counting = (key, label, total, exact, seasonTotal) => ({ key, label, type: 'counting', pg: (r) => num(r[key]), total: (r) => num(r[total]), exact, seasonTotal })
const rate = (key, label, value, qualifies, rule, opts = {}) => ({ key, label, type: 'rate', value, qualifies, rule, ...opts })
const scaled = (nPer82, G) => Math.ceil((nPer82 * G) / 82)
const minutes = (r, G) => r.g * r.mp >= scaled(1500, G)
const MIN_RULE = '1,500 minutes per 82 games, prorated (ABO minimum)'

export const CATEGORIES = [
  counting('pts', 'Points', 'ptsT', true, 1400),
  counting('trb', 'Rebounds', 'trbT', false, 800),
  counting('ast', 'Assists', 'astT', false, 400),
  counting('stl', 'Steals', 'stlT', false, 125),
  counting('blk', 'Blocks', 'blkT', false, 100),
  counting('tov', 'Turnovers', 'tovT', false),
  counting('mp', 'Minutes', 'mpT', false),
  counting('tp', '3-pointers made', 'tpT', true),
  rate('fgPct', 'FG%', (r) => div(r.fgT, r.fgaT), (r, G) => r.fgT >= scaled(300, G), '300 field goals per 82 games, prorated', { pct: true }),
  rate('tpPct', '3P%', (r) => div(r.tpT, r.tpaT), (r, G) => r.tpT >= scaled(82, G), '82 threes per 82 games, prorated', { pct: true }),
  rate('ftPct', 'FT%', (r) => div(r.ftT, r.ftaT), (r, G) => r.ftT >= scaled(125, G), '125 free throws per 82 games, prorated', { pct: true }),
  rate('ts', 'True shooting', (r) => div(r.ptsT, 2 * (r.fgaT + 0.44 * r.ftaT)), (r, G) => r.fgT >= scaled(300, G), '300 field goals per 82 games, prorated', { pct: true }),
  rate('efg', 'Effective FG%', (r) => div(r.fgT + 0.5 * r.tpT, r.fgaT), (r, G) => r.fgT >= scaled(300, G), '300 field goals per 82 games, prorated', { pct: true }),
  rate('astTov', 'Assist-to-turnover', (r) => div(r.ast, r.tov), (r, G) => r.g >= scaled(58, G) && r.ast >= 3, '58 games per 82, prorated, and 3+ assists a game', { digits: 2 }),
  rate('per', 'PER', (r) => num(r.per), minutes, MIN_RULE, { advanced: true }),
  rate('bpm', 'Box plus/minus', (r) => num(r.bpm), minutes, MIN_RULE, { advanced: true }),
  rate('obpm', 'Offensive BPM', (r) => num(r.obpm), minutes, MIN_RULE, { advanced: true }),
  rate('dbpm', 'Defensive BPM', (r) => num(r.dbpm), minutes, MIN_RULE, { advanced: true }),
  rate('vorp', 'VORP', (r) => num(r.vorp), minutes, MIN_RULE, { advanced: true }),
  rate('usg', 'Usage rate', (r) => (num(r.usg) === null ? null : r.usg / 100), minutes, MIN_RULE, { pct: true, rated: true }),
  rate('ortg', 'Offensive rating (individual)', (r) => num(r.ortg), minutes, MIN_RULE, { rated: true }),
  rate('drtg', 'Defensive rating (individual, lower is better)', (r) => num(r.drtg), minutes, MIN_RULE, { rated: true, low: true }),
  rate('net', 'Net rating (individual)', (r) => num(r.net), minutes, MIN_RULE, { rated: true }),
  rate('onNet', 'Net rating with him on court', (r) => num(r.onNet), minutes, MIN_RULE, { rated: true }),
  rate('onOff', 'On/off difference', (r) => num(r.onOff), minutes, MIN_RULE, { rated: true }),
  rate('dws', 'Defensive win shares', (r) => num(r.dws), minutes, MIN_RULE, { advanced: true }),
]
export const categoryOf = (key) => CATEGORIES.find((c) => c.key === key)

/** Not derivable from the data held today; listed so the gap is visible instead of silent. */
export const MISSING_CATEGORIES = [
  { label: 'Double-doubles and triple-doubles', needs: 'game logs (ALL-STAR tier)' },
]

export function valueFor(cat, row, mode) {
  if (cat.type === 'rate') return cat.value(row)
  if (mode === 'totals') return cat.total(row)
  const v = cat.pg(row)
  if (v === null) return null
  if (mode === 'per100') return cat.key === 'mp' || !row.poss ? null : ((cat.total(row) ?? v * row.g) * 100) / row.poss
  if (mode === 'per36') return cat.key === 'mp' ? null : row.mp > 0 ? (v * 36) / row.mp : null
  return v
}
export function isQualified(cat, row, G) {
  if (cat.type === 'rate') return cat.qualifies(row, G)
  if (row.g >= scaled(58, G)) return true
  return cat.seasonTotal ? (cat.total(row) ?? cat.pg(row) * row.g) >= scaled(cat.seasonTotal, G) : false
}
export function leaderboard(cat, rows, { mode = 'perGame', qualifiedOnly = true } = {}) {
  const G = Math.max(1, ...rows.map((r) => r.g))
  return rows.filter((r) => mode === 'totals' && cat.type === 'counting' ? true : !qualifiedOnly || isQualified(cat, r, G))
    .map((row) => ({ row, value: valueFor(cat, row, mode) })).filter((x) => x.value !== null)
    .sort((a, b) => (cat.low ? a.value - b.value : b.value - a.value) || a.row.name.localeCompare(b.row.name))
    .map((x, i) => ({ ...x, rank: i + 1 }))
}
