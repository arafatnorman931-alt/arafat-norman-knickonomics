// Pure rules and projections for Build Your Own Roster. Runs in the browser and in tests.
export type Pick = { id: string; name: string; team: string; pos: string; age: number | null; salary: number; /** Points per 100 possessions above average. */ bpm: number | null; mpg: number; games: number; line: string; injury: string | null; nba: string }
export type Lines = { cap: number; tax: number; apron1: number; apron2: number; floor: number }
/** Signing exceptions for 2026–27. */
export const EXCEPTIONS = { full: 15_044_000, taxpayer: 6_064_000, room: 9_366_000, minimum: 3_876_529 }
export const MAX_ROSTER = 15
export const MIN_ROSTER = 14
export const BACKUP = -2 // level of a freely available player
const STEADY = 300 // minutes of average-backup play mixed in, so a hot start in few games counts for less
const TOP_MINUTES = 38
const WINS_PER_POINT = 2.7
// Fitted on 23 Dec 2026 to all 30 teams' real point difference per game (correlation 0.97, typical miss 1.5 points).
const FIT = { base: 4.65, slope: 1.378, spread: 3 }

/** Impact after pulling small samples toward a typical backup. */
export const impact = (p: Pick) => { const m = p.games * p.mpg; return p.bpm === null || !m ? BACKUP : (p.bpm * m + BACKUP * STEADY) / (m + STEADY) }
/** Shares 240 team minutes: everyone keeps his usual load, starters a little more, nobody above 38. Gaps go to replacement players. */
export function minutes(roster: Pick[], starters: string[]): number[] {
  const want = roster.map((p) => Math.max(p.games ? p.mpg : 0, 1) * (starters.includes(p.id) ? 1.15 : 1))
  const out = want.map((w) => Math.min(TOP_MINUTES, w))
  for (let k = 0; k < 8; k++) {
    const total = out.reduce((a, b) => a + b, 0), f = 240 / total
    if (Math.abs(f - 1) < 1e-6) break
    // Scaling up is limited to 35%: five players cannot cover every minute, and a deep reserve does not become a starter.
    for (let i = 0; i < out.length; i++) out[i] = Math.min(TOP_MINUTES, want[i] * 1.35, out[i] * f)
  }
  return out
}
export type Projection = { net: number; wins: number; low: number; high: number; mins: number[]; filled: number }
export function project(roster: Pick[], starters: string[] = []): Projection {
  const mins = roster.length ? minutes(roster, starters) : [], filled = Math.max(0, 240 - mins.reduce((a, b) => a + b, 0))
  const raw = roster.reduce((t, p, i) => t + (impact(p) * mins[i]) / 48, 0) + (BACKUP * filled) / 48, net = FIT.base + FIT.slope * raw
  const wins = (n: number) => Math.min(78, Math.max(4, 41 + WINS_PER_POINT * n))
  return { net, wins: wins(net), low: wins(net - FIT.spread), high: wins(net + FIT.spread), mins, filled }
}

// ——— Realistic GM mode ———
export type Way = 'room' | 'full' | 'taxpayer' | 'minimum'
export type Move = { kind: 'trade'; out: string[]; in: string[] } | { kind: 'sign'; id: string; way: Way } | { kind: 'waive'; id: string }
export type GM = { payroll: number; ids: string[]; /** Waived players still being paid. */ dead: string[]; /** Payroll may not pass this for the rest of the season. */ hardCap: number | null; usedException: boolean }
export type Verdict = { ok: boolean; text: string; next: GM }
const M = (n: number) => `$${(n / 1e6).toFixed(1)}M`
const lower = (a: number | null, b: number) => (a === null ? b : Math.min(a, b))

/** Can every incoming salary be matched by one outgoing player at a time? Needed above the second apron. */
export function matchesOneByOne(out: number[], incoming: number[]): boolean {
  const order = [...incoming].sort((a, b) => b - a), room = [...out]
  const place = (i: number): boolean => i === order.length || room.some((r, k) => { if (r < order[i]) return false; room[k] -= order[i]; const ok = place(i + 1); room[k] += order[i]; return ok })
  return place(0)
}
export function trade(gm: GM, L: Lines, pay: (id: string) => number, out: string[], incoming: string[]): Verdict {
  const no = (text: string): Verdict => ({ ok: false, text, next: gm })
  if (!out.length || !incoming.length) return no('Pick at least one player from each side.')
  const o = out.reduce((t, id) => t + pay(id), 0), i = incoming.reduce((t, id) => t + pay(id), 0), after = gm.payroll - o + i
  const size = gm.ids.length - out.length + incoming.length
  if (size > Math.max(MAX_ROSTER, gm.ids.length)) return no(`That makes ${size} players. The limit is ${MAX_ROSTER}, so waive or send someone first.`)
  const next: GM = { ...gm, payroll: after, ids: [...gm.ids.filter((id) => !out.includes(id)), ...incoming] }
  if (gm.hardCap !== null && after > gm.hardCap) return no(`An earlier move hard-capped you at ${M(gm.hardCap)}. This would put you at ${M(after)}.`)
  if (after <= L.cap) return { ok: true, text: `Allowed. You stay under the cap at ${M(after)}, so salaries do not have to match.`, next }
  if (i > o && after > L.apron1) return no(`Above the first apron you cannot take back more than you send. You are ${M(i - o)} over.`)
  if (after > L.apron2 && !matchesOneByOne(out.map(pay), incoming.map(pay))) return no('Teams above the second apron cannot combine salaries. Each player coming in must fit inside one player going out.')
  if (i <= o) return { ok: true, text: `Allowed. You take back ${o - i ? `${M(o - i)} less` : 'the same salary'}.`, next }
  const max = o * 1.25 + 250_000
  if (i > max) return no(`You can take back up to ${M(max)} for ${M(o)}. This is ${M(i)}.`)
  return { ok: true, text: `Allowed. Taking back more than you send hard-caps you at the first apron, ${M(L.apron1)}.`, next: { ...next, hardCap: lower(gm.hardCap, L.apron1) } }
}
/** Best way to sign a player at his listed salary, or why none works. */
export function sign(gm: GM, L: Lines, pay: (id: string) => number, id: string): Verdict & { way: Way | null } {
  const s = pay(id), after = gm.payroll + s, no = (text: string) => ({ ok: false, text, next: gm, way: null })
  if (gm.ids.length >= MAX_ROSTER) return no(`Your roster is full at ${gm.ids.length}. Waive or trade someone first.`)
  if (gm.hardCap !== null && after > gm.hardCap) return no(`You are hard-capped at ${M(gm.hardCap)}. He would put you at ${M(after)}.`)
  const next: GM = { ...gm, payroll: after, ids: [...gm.ids, id] }
  if (after <= L.cap) return { ok: true, text: 'Fits in your cap room.', next, way: 'room' }
  if (s <= EXCEPTIONS.minimum) return { ok: true, text: 'Minimum-salary signing, open to every team.', next, way: 'minimum' }
  if (gm.usedException) return no('You already used your mid-level exception.')
  if (s <= EXCEPTIONS.taxpayer && after <= L.apron2 && after > L.apron1) return { ok: true, text: `Uses the taxpayer mid-level exception and hard-caps you at the second apron, ${M(L.apron2)}.`, next: { ...next, usedException: true, hardCap: lower(gm.hardCap, L.apron2) }, way: 'taxpayer' }
  if (s <= EXCEPTIONS.full && after <= L.apron1) return { ok: true, text: `Uses the mid-level exception and hard-caps you at the first apron, ${M(L.apron1)}.`, next: { ...next, usedException: true, hardCap: lower(gm.hardCap, L.apron1) }, way: 'full' }
  if (s > EXCEPTIONS.full) return no(`He costs ${M(s)}. Over the cap, the most you can offer is the ${M(EXCEPTIONS.full)} mid-level exception.`)
  return no(after > L.apron2 ? 'Teams above the second apron can only sign players to minimum salaries.' : `He would put you above the first apron, where the most you can offer is ${M(EXCEPTIONS.taxpayer)}.`)
}
/** His pay stays on the books. */
export const waive = (gm: GM, id: string): GM => ({ ...gm, ids: gm.ids.filter((x) => x !== id), dead: [...gm.dead, id] })
/** Replays saved moves; stops at the first that no longer works. */
export function replay(start: GM, moves: Move[], L: Lines, pay: (id: string) => number): { gm: GM; done: Move[] } {
  let gm = start; const done: Move[] = []
  for (const m of moves) {
    const ids = m.kind === 'trade' ? m.out : m.kind === 'waive' ? [m.id] : []
    const fresh = m.kind === 'trade' ? m.in : m.kind === 'sign' ? [m.id] : []
    if (!ids.every((id) => gm.ids.includes(id)) || fresh.some((id) => gm.ids.includes(id) || !pay(id))) break
    if (m.kind === 'waive') gm = waive(gm, m.id)
    else { const v = m.kind === 'trade' ? trade(gm, L, pay, m.out, m.in) : sign(gm, L, pay, m.id); if (!v.ok) break; gm = v.next }
    done.push(m)
  }
  return { gm, done }
}
