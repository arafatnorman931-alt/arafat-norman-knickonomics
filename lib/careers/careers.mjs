// Career tables from box scores. Every number is a sum of verified lines; a stat the league did not
// record (blocks before 1973–74, threes before 1979–80) stays null through every total.
export const STATS = ['fg', 'fga', 'tp', 'tpa', 'ft', 'fta', 'drb', 'trb', 'ast', 'stl', 'blk', 'tov', 'pts']
export const WINDOW = 30
export const label = (end) => `${end - 1}–${String(end).slice(-2)}`
export const windowSeasons = (currentEnd) => Array.from({ length: WINDOW }, (_, i) => currentEnd - i)

const add = (a, b) => (a === null || b === null || a === undefined || b === undefined ? null : a + b)
/** An official appearance: time on the floor, or any recorded stat when minutes are missing. */
export const appeared = (s) => (s.min !== null ? s.min > 0 : STATS.some((k) => (s[k] ?? 0) > 0))

/** Box-score lines for one season → one row per player, phase and team. */
export function seasonRows(lines, end) {
  const by = new Map()
  for (const s of lines) {
    if (!appeared(s)) continue
    const key = `${s.playerId}|${s.phase}|${s.team}`
    const r = by.get(key)
    if (!r) by.set(key, { playerId: s.playerId, name: s.name, end, phase: s.phase, team: s.team, first: s.date, g: 1, min: s.min, ...Object.fromEntries(STATS.map((k) => [k, s[k] ?? null])) })
    else {
      r.g++
      r.min = add(r.min, s.min)
      if (s.date < r.first) r.first = s.date
      for (const k of STATS) r[k] = add(r[k], s[k] ?? null)
    }
  }
  return [...by.values()].sort((a, b) => a.playerId - b.playerId || a.phase.localeCompare(b.phase) || a.first.localeCompare(b.first))
}

export function sumRows(rows) {
  if (!rows.length) return null
  const out = { g: 0, min: 0, ...Object.fromEntries(STATS.map((k) => [k, 0])) }
  for (const r of rows) for (const k of ['g', 'min', ...STATS]) out[k] = add(out[k], r[k])
  return out
}
/** Shooting percentages always come from summed makes and attempts. */
export const share = (made, tried) => (made === null || tried === null || made === undefined || tried === undefined || tried === 0 ? null : made / tried)
export const perGame = (row, k) => (row[k] === null || row[k] === undefined || !row.g ? null : row[k] / row.g)

/** Who belongs in search: one regular-season or playoff appearance in the last 30 seasons. */
export function eligible(rows, currentEnd) {
  const from = currentEnd - WINDOW + 1
  return new Set(rows.filter((r) => r.g > 0 && r.end >= from && r.end <= currentEnd).map((r) => r.playerId))
}
/** Seasons before the window are needed only while an eligible player was already in the league. */
export const needsEarlier = (rows, ids, end) => rows.some((r) => r.end === end && ids.has(r.playerId))

const CATS = [['pts', 'points'], ['trb', 'rebounds'], ['ast', 'assists'], ['stl', 'steals'], ['blk', 'blocks']]
/** Best league rank a player reached in a regular season, among players with real playing time. */
export function bestRanks(rows) {
  const best = new Map()
  const seasons = new Map()
  for (const r of rows.filter((x) => x.phase === 'regular')) {
    const s = seasons.get(r.end) ?? new Map()
    s.set(r.playerId, [...(s.get(r.playerId) ?? []), r])
    seasons.set(r.end, s)
  }
  for (const [end, players] of seasons) {
    const list = [...players].map(([id, rs]) => ({ id, ...sumRows(rs) }))
    const most = Math.max(...list.map((p) => p.g))
    const minG = Math.ceil(most / 2)
    const group = list.filter((p) => p.g >= minG && p.min !== null && p.min / p.g >= 15)
    if (group.length < 30) continue
    for (const [k, word] of CATS) {
      if (group.some((p) => p[k] === null)) continue
      const sorted = [...group].sort((a, b) => b[k] / b.g - a[k] / a.g)
      sorted.forEach((p, i) => {
        const rank = i > 0 && sorted[i - 1][k] / sorted[i - 1].g === p[k] / p.g ? sorted[i - 1].rank : i + 1
        p.rank = rank
        const top = rank / group.length
        const now = best.get(p.id)
        if (!now || top < now.top) best.set(p.id, { top, rank, of: group.length, stat: word, value: p[k] / p.g, end, minG })
      })
    }
  }
  return best
}
export const ordinal = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
