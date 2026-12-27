// Server-only: opens a list link. Reads the address, finds the row it is about, and says what stands around it.
import { THROUGH, nameOf } from '@/lib/history/store'
import { boardOf, franchise, table, type Board, type BoardRow, type Phase } from '@/lib/records/books'
import { gamesWith, thenCode } from '@/lib/records/feats'
import { featId, listHref, parseFeat, type Feat } from '@/lib/records/links'
import { EVENTS, n0, rankOf, reigns, type Ev } from '@/lib/records/store'
import { CAT, longDay } from '@/lib/records/words'
import { TEAM_NOW } from '@/lib/salary/team-names'

export const PHASE_KEYS = ['', 'playoffs', 'finals', 'all']
export type Asked = { b: Board; phase: Phase; team: string; pos: string; focus: string; on: string; y: number | null; part: string }
const DAY = /^\d{4}-\d{2}-\d{2}$/
export function read(q: (k: string) => string | undefined): Asked {
  const b = boardOf(q('board') ?? ''), raw = q('games'), at = raw === 'regular' ? 0 : raw === undefined ? b.first ?? 0 : PHASE_KEYS.indexOf(raw), team = franchise(q('team') ?? ''), y = Number(q('y')), f = q('focus') ?? ''
  return { b, phase: (b.phases.includes(at as Phase) ? at : b.phases[0]) as Phase, team: TEAM_NOW[team] ? team : '', pos: ['G', 'F', 'C'].includes(q('pos') ?? '') ? q('pos')! : '', focus: /^[\w-]{1,12}$/.test(f) ? f : '', on: DAY.test(q('on') ?? '') ? q('on')! : '', y: y > 1946 && y <= THROUGH ? y : null, part: q('part') === 'above' ? 'above' : q('part') === 'led' ? 'led' : '' }
}
/** Where the link points: the game or season it names, else his best place on the list. */
export function locate(rows: BoardRow[], a: Pick<Asked, 'focus' | 'on' | 'y'>): number {
  if (!a.focus) return -1
  if (a.on) { const i = rows.findIndex((r) => r.id === a.focus && r.date === a.on); if (i >= 0) return i }
  if (a.y) { const i = rows.findIndex((r) => r.id === a.focus && r.end === a.y); if (i >= 0) return i }
  return rows.findIndex((r) => r.id === a.focus)
}

const CAREER = new Set(['pts', 'ast', 'trb', 'stl', 'blk', 'tp', 'fg', 'ft', 'g', 'min', 'td'])
export type Around = {
  row: BoardRow | null; ahead: number; next: { row: BoardRow; need: number } | null; behind: { row: BoardRow; gap: number } | null
  /** The last time he climbed this list, from the box scores. */ passed: { ids: string[]; more: number; date: string; /** The place it took him to. */ to: number } | null
  /** For lists of games: how many are his. */ own: number; /** For a mark he has not reached. */ short: { have: number; need: number } | null
}
export function around(a: Asked, rows: BoardRow[]): Around | null {
  if (!a.focus) return null
  const i = locate(rows, a), row = rows[i] ?? null, own = rows.filter((r) => r.id === a.focus).length, repeat = !!a.b.season
  if (!row) { const o = a.b.over, x = o && a.phase === 0 ? rankOf(a.focus, o.field) : null; return x ? { row, ahead: rows.length, next: null, behind: null, passed: null, own, short: { have: x.value, need: o!.mark - x.value } } : null }
  // The next place is held by the lowest row that is strictly better; rows level with him do not count.
  let up = i - 1; while (up >= 0 && rows[up].value === row.value) up--
  let down = i + 1; while (down < rows.length && (rows[down].value === row.value || rows[down].id === row.id)) down++
  const whole = Number.isInteger(row.value) && !a.b.low, dist = (x: BoardRow) => Math.abs(x.value - row.value), top = up >= 0 ? rows[up] : null, low = rows[down] ?? null
  const kind = a.team ? 'fran' : a.pos ? 'pos' : 'rank'
  const climb: Ev | undefined = !repeat && CAREER.has(a.b.id) && a.phase < 2 ? EVENTS.filter((e) => e.id === a.focus && e.k === kind && e.c === a.b.id && e.p === a.phase && (!a.team || e.t === a.team) && (!a.pos || e.pos === a.pos)).reduce<Ev | undefined>((m, e) => (!m || e.d > m.d ? e : m), undefined) : undefined
  return { row, ahead: row.rank - 1, next: top && !repeat ? { row: top, need: whole ? dist(top) + 1 : dist(top) } : null, behind: low && !repeat ? { row: low, gap: dist(low) } : null, passed: climb?.q?.length ? { ids: climb.q.map((x) => x[0]), more: Math.max(0, (climb.n ?? 0) - climb.q.length), date: climb.d, to: climb.r! } : null, own, short: null }
}

// ——— How often, who first, who last, who most ———
/** Counted boards whose games are listed one by one. */
const COUNTED: Record<string, Feat> = Object.fromEntries([...[30, 35, 40, 45, 50, 60, 70].map((n) => [`p${n}`, { min: { pts: n } }]), ['t10', { min: { tp: 10 } }], ['a15', { min: { ast: 15 } }], ['a20', { min: { ast: 20 } }], ['r20', { min: { trb: 20 } }], ['b5', { min: { blk: 5 } }], ['b10', { min: { blk: 10 } }], ['s5', { min: { stl: 5 } }]].map(([k, f]) => [k, { kind: '', rookie: false, ...(f as object) }])) as Record<string, Feat>
COUNTED.td = { min: {}, kind: 'td', rookie: false }
export type Context = { facts: { label: string; value: string; note: string; href: string }[]; led: { id: string; when: string }[]; since: string; games: string | null; players: string | null }
const short = (d: string) => longDay(d, { month: 'short', day: 'numeric', year: 'numeric' })
export function contextOf(a: Asked, rows: BoardRow[]): Context {
  const b = a.b, out: Context = { facts: [], led: [], since: b.since, games: null, players: null }, games = a.phase
  const parsed = parseFeat(b.id), feat: Feat | null = b.feat ?? (parsed ? parsed : COUNTED[b.id] ?? null)
  if (feat) {
    const l = gamesWith(feat, a.phase).filter((g) => !a.team || g.team === a.team), id = featId(feat.min as Record<string, number>, { kind: feat.kind, rookie: feat.rookie }), who = featId(feat.min as Record<string, number>, { kind: feat.kind, rookie: feat.rookie, who: true }), base = { games, team: a.team || undefined }
    out.games = listHref({ board: id, ...base }); out.players = listHref({ board: who, ...base })
    if (l.length) {
      const n = new Map<string, number>(); for (const g of l) n.set(g.id, (n.get(g.id) ?? 0) + 1)
      const most = Math.max(...n.values()), top = [...n].filter((x) => x[1] === most), one = (label: string, g: (typeof l)[number]) => ({ label, value: nameOf(g.id), note: `${short(g.date)} against ${thenCode(g.opp, g.end)}`, href: listHref({ board: id, ...base, focus: g.id, on: g.date }) })
      out.facts = [{ label: 'Times it has happened', value: n0(l.length), note: 'since 2001–02', href: listHref({ board: id, ...base, sort: 'old' }) }, { label: 'Players who have done it', value: n0(n.size), note: 'since 2001–02', href: out.players }, one('First on file', l[0]), one('Most recent', l.at(-1)!), { label: 'Most often', value: top.length > 2 ? `${top.length} players` : top.map((x) => nameOf(x[0])).join(' and '), note: `${n0(most)} ${most === 1 ? 'time' : 'times'}`, href: listHref({ board: who, ...base, ...(top.length === 1 ? { focus: top[0][0] } : {}) }) }]
    }
  } else if (b.over && rows.length) {
    const l = rows.filter((r) => r.date).sort((x, y) => (x.date! < y.date! ? -1 : x.date! > y.date! ? 1 : 0)), one = (label: string, r: BoardRow, sort: string) => ({ label, value: nameOf(r.id), note: r.sub.replace('Got there ', ''), href: listHref({ board: b.id, games, focus: r.id, sort }) })
    out.facts = [{ label: 'Players who have done it', value: n0(rows.length), note: `in NBA history${a.phase ? ' (playoffs)' : ''}`, href: listHref({ board: b.id, games }) }, ...(l.length ? [one('First', l[0], 'old'), one('Most recent', l.at(-1)!, 'new')] : []), { label: 'Most', value: nameOf(rows[0].id), note: `${rows[0].show} ${CAT[b.over.field]}`, href: listHref({ board: b.id, games, focus: rows[0].id }) }]
  } else if (b.season && !b.low && rows.length) {
    const n = new Map<string, number>(); for (const r of rows) n.set(r.id, (n.get(r.id) ?? 0) + 1); const most = Math.max(...n.values()), top = [...n].filter((x) => x[1] === most), name = (id: string) => (b.team ? TEAM_NOW[id] : nameOf(id)), dated = rows.filter((r) => r.date || r.end).sort((x, y) => ((x.date ?? `${x.end}`) < (y.date ?? `${y.end}`) ? -1 : 1))
    if (b.id.startsWith('combo-') || b.id.startsWith('one-') || b.team) { const one = (label: string, r: BoardRow) => ({ label, value: name(r.id), note: r.sub, href: listHref({ board: b.id, games: b.first !== undefined ? games : undefined, focus: r.id, on: r.date, y: r.date ? undefined : r.end }) }); out.facts = [{ label: b.team ? 'On this list' : 'Times it has happened', value: n0(rows.length), note: '', href: listHref({ board: b.id, sort: 'old' }) }, { label: b.team ? 'Teams' : 'Players who have done it', value: n0(n.size), note: '', href: listHref({ board: b.id }) }, one(b.team ? 'Earliest on the list' : 'First', dated[0]), one('Most recent', dated.at(-1)!), { label: b.team ? 'Most on the list' : 'Most often', value: top.length > 2 ? `${top.length} ${b.team ? 'teams' : 'players'}` : top.map((x) => name(x[0])).join(' and '), note: `${n0(most)} ${most === 1 ? 'time' : 'times'}`, href: listHref({ board: b.id, focus: top[0][0] }) }] }
  }
  if (CAREER.has(b.id) && a.phase < 2 && !a.team && !a.pos) out.led = reigns(b.id, a.phase)
  return out
}

/** Everything the page needs from one address, except search and paging. */
export const rowsFor = (a: Asked, o: { from?: number; to?: number; status?: string; age?: string } = {}) => table(a.b, { phase: a.phase, from: o.from ?? 1947, to: o.to ?? THROUGH, team: a.team }, { pos: a.pos, status: o.status ?? '', age: o.age ?? '' })
/** The rows a list link opens, with its season or decade applied. */
export function opened(href: string): { a: Asked; rows: BoardRow[] } {
  const u = new URL(href, 'https://x'), a = read((k) => u.searchParams.get(k) ?? undefined), year = Number(u.searchParams.get('season')) || null, ten = Number(u.searchParams.get('decade')?.slice(0, 4)) || null
  return { a, rows: rowsFor(a, year ? { from: year, to: year } : ten ? { from: ten === 1950 ? 1947 : ten + 1, to: ten + 10 } : {}) }
}
/** Follows a link the way a visitor would. Used by the tests: null when it works, else what is wrong. */
export function broken(href: string): string | null {
  const u = new URL(href, 'https://x'); if (u.pathname !== '/record-books') return null
  const a = read((k) => u.searchParams.get(k) ?? undefined); if (a.b.id !== u.searchParams.get('board')) return `no list ${u.searchParams.get('board')}`
  if (u.searchParams.get('games') && PHASE_KEYS[a.phase] !== u.searchParams.get('games')) return `${a.b.id} has no ${u.searchParams.get('games')}`
  const { rows } = opened(href); if (!rows.length) return `${href} is empty`
  if (!a.focus) return null
  const i = locate(rows, a); if (i < 0) return around(a, rows)?.short ? null : `${a.focus} is not on ${href}`
  return a.on && rows[i].date !== a.on ? `the game is not on ${href}` : a.y && rows[i].end !== a.y ? `the season is not on ${href}` : null
}
