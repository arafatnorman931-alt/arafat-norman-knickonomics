// Finds history in box scores. Pure: same games in, same events out, so running it twice can never announce
// something twice, and a corrected box score corrects the event. No player is named anywhere in this file.
// Used by scripts/build-records.mjs for every season since 2001–02 and again every morning for this one.

/** Career categories that are ranked against every player since 1946–47. weight: how much the ranking matters to fans. */
export const CATS = [
  ['pts', 1], ['ast', 1], ['trb', 1], ['stl', 0.95], ['blk', 0.95], ['tp', 1], ['fg', 0.82], ['ft', 0.82], ['g', 0.9], ['min', 0.8],
]
export const KEYS = CATS.map(([k]) => k)
export const PLAYOFF_KEYS = ['pts', 'ast', 'trb', 'stl', 'blk', 'tp', 'g']
export const FRANCHISE_KEYS = ['pts', 'ast', 'trb', 'stl', 'blk', 'tp', 'g']
const WEIGHT = Object.fromEntries(CATS)
/** Round numbers: [first, step]. */
export const STEPS = { pts: [5000, 1000], trb: [3000, 1000], ast: [3000, 1000], stl: [500, 250], blk: [500, 250], tp: [1000, 500], g: [500, 100], fg: [3000, 1000], ft: [3000, 1000], min: [20000, 5000] }
const PLAYOFF_STEPS = { pts: [1000, 500], trb: [500, 500], ast: [500, 250], stl: [100, 100], blk: [100, 100], tp: [100, 100], g: [100, 50] }
/** Kinds of games that are counted, one by one, since 2001–02. */
export const COUNTS = {
  p20: (l) => l.pts >= 20, p25: (l) => l.pts >= 25, p30: (l) => l.pts >= 30, p35: (l) => l.pts >= 35, p40: (l) => l.pts >= 40, p45: (l) => l.pts >= 45, p50: (l) => l.pts >= 50, p60: (l) => l.pts >= 60, p70: (l) => l.pts >= 70,
  t5: (l) => l.tp >= 5, t10: (l) => l.tp >= 10, a10: (l) => l.ast >= 10, a15: (l) => l.ast >= 15, a20: (l) => l.ast >= 20, r20: (l) => l.trb >= 20, b5: (l) => l.blk >= 5, b10: (l) => l.blk >= 10, s5: (l) => l.stl >= 5,
  dd: (l) => tens(l) >= 2, td: (l) => tens(l) >= 3, qd: (l) => tens(l) >= 4, pa: (l) => l.pts >= 10 && l.ast >= 10, w: (l) => l.w === 1,
}
export const COUNT_KEYS = Object.keys(COUNTS)
const COUNT_STEPS = { td: [25, 25], dd: [100, 100], p30: [100, 50], p40: [25, 25], p50: [5, 5], t5: [100, 50] }
/** Runs of games in a row, regular season. min: the shortest run worth announcing. */
export const STREAKS = { x10: ['pts', 10, 200], x20: ['pts', 20, 40], x25: ['pts', 25, 15], x30: ['pts', 30, 8], xdd: ['dd', 1, 30], xtd: ['td', 1, 4], x3: ['tp', 1, 80] }
const HIGH_KEYS = ['pts', 'trb', 'ast', 'stl', 'blk', 'tp']

export function tens(l) { return (l.pts >= 10) + (l.trb >= 10) + (l.ast >= 10) + (l.stl >= 10) + (l.blk >= 10) }
const fives = (l) => (l.pts >= 5) + (l.trb >= 5) + (l.ast >= 5) + (l.stl >= 5) + (l.blk >= 5)
/** Big enough to keep forever. Every rarity count below is made only from games that must be in this list. */
export const isNotable = (l) => l.pts >= 40 || l.trb >= 20 || l.ast >= 17 || l.stl >= 7 || l.blk >= 8 || l.tp >= 9 || fives(l) === 5 || (tens(l) >= 3 && l.pts >= 25) || tens(l) >= 4
/** Every game the Record Books list one by one. Any list whose minimums are inside this rule is complete since 2001–02. */
export const isListed = (l) => l.pts >= 30 || l.trb >= 20 || l.ast >= 15 || l.stl >= 5 || l.blk >= 5 || l.tp >= 7 || l.ft >= 18 || tens(l) >= 3 || (l.fga >= 10 && l.fg === l.fga)
/** How special one line is, 0 to 100, before counting how often it has happened. */
export function gameScore(l) {
  const t = tens(l)
  return Math.max(
    l.pts >= 70 ? 97 : l.pts >= 60 ? 90 : l.pts >= 50 ? 74 : l.pts >= 45 ? 56 : l.pts >= 40 ? 44 : 0,
    t >= 4 ? 99 : t >= 3 ? (l.pts >= 50 ? 92 : l.pts >= 40 ? 78 : l.pts >= 30 ? 56 : l.pts >= 25 ? 46 : 0) : 0,
    l.trb >= 30 ? 90 : l.trb >= 25 ? 68 : l.trb >= 20 ? (l.pts >= 20 ? 58 : 48) : 0, l.pts >= 20 && l.trb >= 20 && l.ast >= 10 ? 74 : 0,
    l.ast >= 25 ? 94 : l.ast >= 20 ? 72 : l.ast >= 17 ? 50 : 0, l.stl >= 10 ? 92 : l.stl >= 8 ? 66 : l.stl >= 7 ? 50 : 0, l.blk >= 12 ? 92 : l.blk >= 10 ? 78 : l.blk >= 8 ? 54 : 0,
    l.tp >= 14 ? 97 : l.tp >= 12 ? 84 : l.tp >= 10 ? 66 : l.tp >= 9 ? 50 : 0, fives(l) === 5 ? 72 : 0)
}
/** The rounded-down version of a line people would say out loud: 44, 17 and 11 → 40+, 15+ and 10+. */
export function floors(l) {
  const f = {}
  if (l.pts >= 20) f.pts = l.pts - (l.pts % 5); if (l.trb >= 10) f.trb = l.trb - (l.trb % 5); if (l.ast >= 10) f.ast = l.ast - (l.ast % 5)
  if (l.stl >= 5) f.stl = l.stl >= 7 ? l.stl : 5; if (l.blk >= 5) f.blk = l.blk >= 8 ? l.blk : 5; if (l.tp >= 9) f.tp = l.tp
  if (fives(l) === 5) for (const k of ['pts', 'trb', 'ast']) f[k] ??= 5
  return f
}
const meets = (l, f) => { for (const k in f) if (l[k] < f[k]) return false; return true }
/** A floor may be searched for only if every game that meets it is certain to be on the notable list. */
const searchable = (f) => f.pts >= 40 || f.trb >= 20 || f.ast >= 20 || f.stl >= 7 || f.blk >= 8 || f.tp >= 9 || (f.pts >= 25 && f.trb >= 10 && f.ast >= 10) || ['pts', 'trb', 'ast', 'stl', 'blk'].every((k) => f[k] >= 5)

export const rankScore = (r) => (r === 1 ? 100 : r <= 3 ? 93 : r <= 5 ? 89 : r <= 10 ? 83 : r <= 15 ? 73 : r <= 25 ? 66 : r <= 50 ? 52 : 36)
export const milestoneScore = (nth) => (nth === 1 ? 99 : nth <= 5 ? 92 : nth <= 10 ? 87 : nth <= 25 ? 76 : nth <= 50 ? 66 : nth <= 100 ? 56 : nth <= 250 ? 42 : 28)
export const franchiseScore = (r) => (r === 1 ? 86 : r <= 3 ? 64 : r <= 5 ? 54 : 42)
const positionScore = (r) => (r === 1 ? 72 : r <= 3 ? 54 : 34)
const nextStep = (v, [first, step]) => (v < first ? first : first + (Math.floor((v - first) / step) + 1) * step)
const CLUBS = [['pts', 'trb', 'ast'], ['pts', 'ast', 'tp'], ['pts', 'trb', 'blk'], ['pts', 'stl', 'blk']]
const CLUB_STEP = { pts: [10000, 5000], trb: [5000, 2500], ast: [5000, 2500], tp: [1000, 500], stl: [1000, 500], blk: [1000, 500] }
const clubFloor = (v, k) => { const [a, s] = CLUB_STEP[k]; return v < a ? 0 : a + Math.floor((v - a) / s) * s }

const add = (map, id, line, keys) => { let t = map.get(id); if (!t) map.set(id, (t = {})); for (const k of keys) t[k] = (t[k] ?? 0) + (k === 'g' ? 1 : line[k]); return t }
const get = (map, id, k) => map.get(id)?.[k] ?? 0

/**
 * What the engine remembers between seasons.
 * career / playoffs: Map id → totals. teams: Map franchise → Map id → totals. counts: Map id → counts. known: ids whose
 * whole career is inside the box scores, so a count is a career count.
 */
export const newMemory = () => ({ career: new Map(), playoffs: new Map(), teams: new Map(), counts: new Map(), known: new Set(), notable: [], highs: new Map(), teamHighs: new Map(), runs: new Map(), bestRuns: Object.fromEntries(Object.keys(STREAKS).map((k) => [k, new Map()])), seasonTops: {}, ages: new Map() })

const yearsBetween = (born, date) => (Date.parse(date) - Date.parse(born)) / 31_556_952_000

/**
 * Plays one season through memory, day by day.
 * lines: one per player and game, any order. opts: { end, posOf, bornOf, marks, tdList, finals: Set of game ids, minScore }
 */
export function replay(mem, lines, opts) {
  const { end, posOf, bornOf, marks, tdList, minScore = 0 } = opts
  const events = [], push = (e) => { if (e.s >= minScore) events.push({ ...e, s: Math.round(e.s), y: end }) }
  const season = new Map(), days = new Map()
  for (const l of lines) { const d = days.get(l.date); if (d) d.push(l); else days.set(l.date, [l]) }
  // Only players near the top can be passed for a top-100 place; everyone else is skipped quickly.
  const near = (map, k, n, ids = map.keys()) => [...ids].map((id) => [id, get(map, id, k)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map((x) => x[0])
  const boards = []
  for (const k of KEYS) boards.push({ kind: 'rank', phase: 0, k, map: mem.career, ids: near(mem.career, k, 420), max: 100, score: (r) => rankScore(r) * WEIGHT[k] })
  for (const k of PLAYOFF_KEYS) boards.push({ kind: 'rank', phase: 1, k, map: mem.playoffs, ids: near(mem.playoffs, k, 260), max: 50, score: (r) => rankScore(r) * 0.94 * (WEIGHT[k] ?? 1) })
  for (const pos of ['G', 'F', 'C']) for (const k of ['pts', 'ast', 'trb', 'stl', 'blk', 'tp']) { const all = [...mem.career.keys()].filter((id) => posOf(id) === pos); boards.push({ kind: 'pos', pos, phase: 0, k, map: mem.career, ids: near(mem.career, k, 60, all), max: 10, score: positionScore }) }
  const teamBoards = new Map()
  const teamBoard = (team) => { let b = teamBoards.get(team); if (!b) { const map = mem.teams.get(team) ?? new Map(); mem.teams.set(team, map); b = FRANCHISE_KEYS.map((k) => ({ kind: 'fran', team, phase: 0, k, map, ids: near(map, k, 60), max: 10, score: (r) => franchiseScore(r) * (WEIGHT[k] ?? 1) })); teamBoards.set(team, b) } return b }

  for (const [date, list] of [...days].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const before = new Map() // `${map}|id` totals as the day began
    const today = { 0: [], 1: [] }
    for (const l of list) today[l.phase].push(l)
    const snap = (tag, map, id) => { const key = tag + id; if (!before.has(key)) before.set(key, { ...(map.get(id) ?? {}) }) }
    for (const l of today[0]) { snap('c', mem.career, l.id); teamBoard(l.team); snap(l.team, mem.teams.get(l.team), l.id) }
    for (const l of today[1]) snap('p', mem.playoffs, l.id)
    // Single games are judged against everything before today.
    for (const l of list) judgeGame(l)
    for (const l of today[0]) { add(mem.career, l.id, l, KEYS); add(mem.teams.get(l.team), l.id, l, FRANCHISE_KEYS); add(season, l.id, l, KEYS) }
    for (const l of today[1]) add(mem.playoffs, l.id, l, PLAYOFF_KEYS)
    for (const l of list) if (isNotable(l)) mem.notable.push(l)

    const passes = (b, tag, l) => {
      const a = get(b.map, l.id, b.k), was = before.get(tag + l.id)?.[b.k] ?? 0
      if (a <= was) return
      let above = 0; const over = [], tied = []
      for (const id of b.ids) {
        if (id === l.id) continue
        const q = get(b.map, id, b.k), q0 = before.get(tag + id)?.[b.k] ?? q
        if (q > a) above++
        else if (q === a) { if (q0 > was) tied.push([id, q]) }
        else if (q0 >= was) over.push([id, q])
      }
      const r = above + 1
      if (!b.ids.includes(l.id)) b.ids.push(l.id)
      if (r > b.max) return
      const base = { d: date, id: l.id, t: l.team, o: l.opp, c: b.k, p: b.phase, v: a, r }
      const extra = b.kind === 'pos' ? { pos: b.pos } : {}
      if (over.length) push({ k: b.kind, ...base, ...extra, n: over.length, q: over.sort((x, y) => y[1] - x[1]).slice(0, 4), s: b.score(r) })
      else if (tied.length && r <= 25 && b.kind === 'rank') push({ k: 'tie', ...base, n: tied.length, q: tied.slice(0, 4), s: b.score(r) - 10 })
      else if (r === 1 && b.kind === 'rank' && b.k !== 'g' && b.k !== 'min' && Math.floor(a / LEAD[b.k]) > Math.floor(was / LEAD[b.k])) push({ k: 'lead', ...base, m: Math.floor(a / LEAD[b.k]) * LEAD[b.k], s: 70 })
    }
    for (const b of boards) for (const l of today[b.phase]) if (b.kind !== 'pos' || posOf(l.id) === b.pos) passes(b, b.phase ? 'p' : 'c', l)
    for (const l of today[0]) for (const b of teamBoards.get(l.team)) passes(b, l.team, l)

    // Round numbers.
    for (const [phase, map, tag, steps, f] of [[0, mem.career, 'c', STEPS, 1], [1, mem.playoffs, 'p', PLAYOFF_STEPS, 0.85]]) for (const l of today[phase]) for (const k in steps) {
      const a = get(map, l.id, k), was = before.get(tag + l.id)?.[k] ?? 0, m = nextStep(was, steps[k])
      if (a < m) continue
      let nth = 0; for (const t of map.values()) if ((t[k] ?? 0) >= m) nth++
      const e = { k: 'mile', d: date, id: l.id, t: l.team, o: l.opp, c: k, p: phase, v: a, m, n: nth, s: milestoneScore(nth) * f * (WEIGHT[k] ?? 1) }
      if (phase === 0 && k === 'pts' && m % 5000 === 0) {
        const born = bornOf(l.id), club = mem.ages.get(m) ?? new Map(), age = born ? yearsBetween(born, date) : null
        if (age !== null) { e.age = Math.round(age * 100) / 100; if (club.size >= 5 && [...club.values()].every((x) => x > age)) { e.young = 1; e.s = Math.max(e.s, 88) } club.set(l.id, age); mem.ages.set(m, club) }
      }
      push(e)
    }
    // Clubs: how many players have ever had all of these totals together.
    for (const l of today[0]) for (const ks of CLUBS) {
      const f = ks.map((k) => clubFloor(get(mem.career, l.id, k), k)), was = ks.map((k) => clubFloor(before.get('c' + l.id)?.[k] ?? 0, k))
      if (f.some((x) => !x) || f.every((x, i) => x === was[i])) continue
      const peers = []; for (const [id, t] of mem.career) if (id !== l.id && ks.every((k, i) => (t[k] ?? 0) >= f[i])) peers.push(id)
      if (peers.length < 10) push({ k: 'club', d: date, id: l.id, t: l.team, o: l.opp, c: ks.find((k, i) => f[i] !== was[i]), p: 0, f: Object.fromEntries(ks.map((k, i) => [k, f[i]])), n: peers.length + 1, q: peers.slice(0, 9).map((id) => [id, 0]), s: peers.length === 0 ? 85 : peers.length < 3 ? 76 : 62 })
    }
    // This season's totals against every season ever.
    for (const l of today[0]) for (const k of ['pts', 'ast', 'trb', 'stl', 'blk', 'tp']) {
      const top = mem.seasonTops[k] ?? [], a = get(season, l.id, k), was = a - l[k]
      if (a === was || !top.length || a <= top[Math.min(9, top.length - 1)][1]) continue
      const over = top.filter((x) => x[1] >= was && x[1] < a), r = 1 + top.filter((x) => x[1] > a).length
      if (over.length && r <= 10) push({ k: 'season', d: date, id: l.id, t: l.team, o: l.opp, c: k, p: 0, v: a, r, n: over.length, q: over.slice(0, 3).map((x) => [x[0], x[1], x[2]]), s: r === 1 ? 95 : r <= 3 ? 80 : 64 })
    }
  }
  // Season totals join the all-time single-season lists.
  for (const k of ['pts', 'ast', 'trb', 'stl', 'blk', 'tp']) mem.seasonTops[k] = [...(mem.seasonTops[k] ?? []), ...[...season].map(([id, t]) => [id, t[k], end])].sort((a, b) => b[1] - a[1]).slice(0, 30)
  return { events, season }

  function judgeGame(l) {
    const c = mem.counts.get(l.id) ?? mem.counts.set(l.id, [{}, {}, {}]).get(l.id), was = { ...c[0] }
    for (const p of l.final ? [1, 2] : [l.phase]) { c[p].g = (c[p].g ?? 0) + 1; for (const k in COUNTS) if (COUNTS[k](l)) c[p][k] = (c[p][k] ?? 0) + 1; if (p === 2) { const t = (c[2].sum ??= {}); for (const k of ['min', 'pts', 'trb', 'ast', 'stl', 'blk', 'tov', 'fg', 'fga', 'tp', 'tpa', 'ft', 'fta']) t[k] = (t[k] ?? 0) + l[k] } }
    const base = { d: l.date, id: l.id, t: l.team, o: l.opp, p: l.final ? 2 : l.phase }
    const box = [l.pts, l.trb, l.ast, l.stl, l.blk, l.tp, l.min, l.fg, l.fga]
    // Official all-time single-game records.
    if (l.phase === 0) for (const m of marks) if (l[m.k] >= m.v) push({ k: l[m.k] > m.v ? 'record' : 'tierecord', ...base, c: m.k, v: l[m.k], b: box, s: l[m.k] > m.v ? 100 : 96 })
    if (isNotable(l)) {
      const f = floors(l), e = { k: 'game', ...base, b: box, f, s: gameScore(l) * (l.phase ? 1.05 : 1) }
      if (searchable(f)) {
        const like = mem.notable.filter((x) => meets(x, f)); e.n = like.length; e.u = new Set(like.map((x) => x.id)).size
        if (like.length) { const x = like[like.length - 1]; e.q = [[x.id, 0, x.date]] }
        e.mine = like.filter((x) => x.id === l.id).length
        e.s += like.length === 0 ? 8 : like.length <= 5 ? 5 : 0
      }
      e.s = Math.min(99, e.s); push(e)
    }
    // Personal and franchise bests. A personal best needs his whole career on file.
    const mine = mem.highs.get(l.id) ?? {}, th = mem.teamHighs.get(l.team) ?? {}
    for (const k of HIGH_KEYS) {
      if (l.phase === 0 && l[k] > (th[k]?.[0] ?? 0)) { if (th[k] && end > 2004) push({ k: 'fgame', ...base, c: k, v: l[k], b: box, q: [[th[k][1], th[k][0], th[k][2]]], s: 66 }); th[k] = [l[k], l.id, l.date] }
      if (l[k] > (mine[k] ?? 0)) { if (k === 'pts' && l.pts >= 35 && mem.known.has(l.id) && mine.pts) push({ k: 'high', ...base, c: k, v: l.pts, b: box, q: [[l.id, mine.pts]], s: 30 + Math.min(12, l.pts - 35) }); mine[k] = l[k] }
    }
    mem.highs.set(l.id, mine); mem.teamHighs.set(l.team, th)
    if (l.phase !== 0) return
    if (mem.known.has(l.id)) {
      for (const k of ['td', 'p40', 'p50', 'p60']) if (!was[k] && COUNTS[k](l)) push({ k: 'first', ...base, c: k, b: box, s: { td: 33, p40: 34, p50: 52, p60: 70 }[k] })
      for (const k in COUNT_STEPS) { const m = nextStep(was[k] ?? 0, COUNT_STEPS[k]); if ((c[0][k] ?? 0) >= m) push({ k: 'count', ...base, c: k, v: m, m, s: k === 'td' ? 58 : k === 'p50' ? 60 : 44 }) }
      // Triple-doubles are the one count with a published list that reaches back before 2001–02.
      const v = c[0].td ?? 0
      if (v > (was.td ?? 0) && v >= TD_FLOOR) {
        const list = tdBoard(mem, tdList), r = 1 + list.filter((x) => x[0] !== l.id && x[1] > v).length, over = list.filter((x) => x[0] !== l.id && x[1] === v - 1)
        if (over.length && r <= 25) push({ k: 'rank', ...base, c: 'td', v, r, n: over.length, q: over.slice(0, 4), s: rankScore(r) * 0.95 })
      }
    }
    // Streaks.
    const run = mem.runs.get(l.id) ?? mem.runs.set(l.id, {}).get(l.id)
    for (const s in STREAKS) {
      const [k, n, min] = STREAKS[s], hit = k === 'dd' || k === 'td' ? COUNTS[k](l) : l[k] >= n
      if (!hit) { delete run[s]; continue }
      const x = (run[s] ??= { n: 0, from: l.date, r: 99 }); x.n++; x.to = l.date
      const best = mem.bestRuns[s], old = best.get(l.id); if (x.n === 1) x.old = old?.[0] ?? 0; if (!old || x.n > old[0]) best.set(l.id, [x.n, x.from, x.to])
      if (x.n < min) continue
      if (x.n <= (x.old ?? 0)) continue // he has already had a longer run
      let r = 1; for (const [id, b] of best) if (id !== l.id && b[0] >= x.n) r++
      const band = r === 1 ? 1 : r <= 3 ? 3 : r <= 5 ? 5 : r <= 10 ? 10 : 99
      if (band < x.r) { x.r = band; push({ k: 'streak', ...base, c: s, v: x.n, r, from: x.from, s: band === 1 ? 84 : band === 3 ? 68 : band === 5 ? 60 : 50 }) }
    }
  }
}
const LEAD = { pts: 1000, ast: 500, trb: 1000, stl: 100, blk: 100, tp: 100, fg: 1000, ft: 500 }
export const TD_FLOOR = 32
/** Published totals for careers that began before the box scores, plus ABO's own count for everyone else. */
export function tdBoard(mem, tdList) {
  const out = new Map(tdList)
  for (const [id, c] of mem.counts) if (mem.known.has(id) && c[0].td) out.set(id, c[0].td)
  return [...out].sort((a, b) => b[1] - a[1])
}

/**
 * What is close. players: ids still playing. recent(id): { g, last10 per game, season per game }.
 * Keeps, for each player and category, the most meaningful thing he can reach soon.
 */
export function upcoming(mem, { players, recent, posOf, teamOf, tdList }) {
  const out = []
  const reach = (need, rate) => (rate > 0 ? need / rate : Infinity)
  // Bigger moments may be shown from further away.
  const window = (s) => (s >= 90 ? 40 : s >= 80 ? 25 : s >= 65 ? 14 : s >= 50 ? 8 : 4)
  const consider = (id, item, rate) => {
    const games = reach(item.need, rate); if (games > window(item.s)) return
    out.push({ id, team: teamOf(id), ...item, rate: Math.round(rate * 100) / 100, games: Math.round(games * 10) / 10, s: Math.round(item.s) })
  }
  const boards = [
    ...KEYS.map((k) => ({ kind: 'rank', phase: 0, k, map: mem.career, pool: () => mem.career.keys(), max: 100, score: (r) => rankScore(r) * WEIGHT[k] })),
    ...['G', 'F', 'C'].flatMap((pos) => ['pts', 'ast', 'trb', 'stl', 'blk', 'tp'].map((k) => ({ kind: 'pos', pos, phase: 0, k, map: mem.career, pool: () => [...mem.career.keys()].filter((id) => posOf(id) === pos), max: 10, score: positionScore }))),
  ]
  const scan = (b, ids) => {
    const list = [...b.pool()].map((id) => [id, get(b.map, id, b.k)]).filter((x) => x[1] > 0).sort((x, y) => y[1] - x[1]).slice(0, b.max + 60)
    for (const id of ids) {
      const have = get(b.map, id, b.k), rate = recent(id)?.[b.k]; if (!have || !rate) continue
      const above = list.filter((x) => x[0] !== id && x[1] >= have), now = 1 + above.filter((x) => x[1] > have).length
      // Walk up the list: every place within reach, keep the best score, nearest first when equal.
      let best = null
      for (let i = above.length - 1; i >= 0; i--) {
        const need = above[i][1] - have + 1, r = i + 1 - above.slice(0, i).filter((x) => x[1] === above[i][1]).length
        if (r > b.max) continue
        const s = b.score(r); if (reach(need, rate) > window(s)) break
        if (!best || s > best.s) best = { kind: b.kind, c: b.k, p: b.phase, have, target: above[i][1] + 1, need, now, r, q: [above[i][0], above[i][1]], s, ...(b.pos ? { pos: b.pos } : {}), ...(b.team ? { fran: b.team } : {}) }
      }
      if (best) consider(id, best, rate)
    }
  }
  for (const b of boards) scan(b, b.pos ? players.filter((id) => posOf(id) === b.pos) : players)
  const byTeam = new Map(); for (const id of players) { const t = teamOf(id); byTeam.set(t, [...(byTeam.get(t) ?? []), id]) }
  for (const [team, ids] of byTeam) { const map = mem.teams.get(team); if (map) for (const k of FRANCHISE_KEYS) scan({ kind: 'fran', team, phase: 0, k, map, pool: () => map.keys(), max: 10, score: (r) => franchiseScore(r) * (WEIGHT[k] ?? 1) }, ids) }
  for (const id of players) {
    const rate = recent(id); if (!rate) continue
    for (const k in STEPS) {
      const have = get(mem.career, id, k), m = nextStep(have, STEPS[k]); let nth = 1; for (const [x, t] of mem.career) if (x !== id && (t[k] ?? 0) >= m) nth++
      consider(id, { kind: 'mile', c: k, p: 0, have, target: m, need: m - have, n: nth, s: milestoneScore(nth) * (WEIGHT[k] ?? 1) }, rate[k])
    }
    if (mem.known.has(id)) {
      const c = mem.counts.get(id)?.[0] ?? {}
      const td = c.td ?? 0, list = tdBoard(mem, tdList), up = list.filter((x) => x[0] !== id && x[1] >= td)
      if (td >= TD_FLOOR - 5 && up.length) { const q = up[up.length - 1], r = 1 + list.filter((x) => x[0] !== id && x[1] > q[1]).length; if (r <= 25 && q[1] + 1 >= TD_FLOOR) consider(id, { kind: 'rank', c: 'td', p: 0, have: td, target: q[1] + 1, need: q[1] + 1 - td, now: 1 + list.filter((x) => x[1] > td).length, r, q, s: rankScore(r) * 0.95 }, rate.td) }
      for (const k in COUNT_STEPS) { const have = c[k] ?? 0, m = nextStep(have, COUNT_STEPS[k]); consider(id, { kind: 'count', c: k, p: 0, have, target: m, need: m - have, s: k === 'td' ? 58 : k === 'p50' ? 60 : 44 }, rate[k]) }
    }
  }
  return out.sort((a, b) => b.s - a.s || a.games - b.games)
}
